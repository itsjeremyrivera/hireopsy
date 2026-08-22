import { applicationStatuses, type ApplicationStatus } from "@/types/apply-pulse";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function classifyFromFilename(fileName: string): ApplicationStatus {
  const value = fileName.toLowerCase();
  if (/reject|declin|not.?moving|other candidates/.test(value)) return "rejected";
  if (/offer|congrat/.test(value)) return "offer";
  if (/interview|schedule|availability/.test(value)) return "interview";
  if (/assessment|challenge|test/.test(value)) return "assessment";
  if (/closed|filled|cancel/.test(value)) return "position_closed";
  if (/received|confirm|application/.test(value)) return "application_received";
  return "under_review";
}

export async function POST(request: Request) {
  const data = await request.formData();
  const evidence = data.get("evidence");
  if (!(evidence instanceof File)) return Response.json({ error: "An evidence file is required." }, { status: 400 });
  const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp", "application/pdf", "message/rfc822", "text/plain"]);
  if (evidence.type && !allowedTypes.has(evidence.type)) return Response.json({ error: "Unsupported evidence type." }, { status: 415 });
  if (evidence.size > 10 * 1024 * 1024) return Response.json({ error: "Evidence files must be 10 MB or smaller." }, { status: 413 });

  const predictedStatus = classifyFromFilename(evidence.name);
  const confidence = predictedStatus === "under_review" ? 0.5 : 0.82;
  const supabase = await createClient();
  let persisted = false;
  let ingestionId: string | null = null;
  let persistenceWarning: string | null = null;

  if (supabase) {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) return Response.json({ error: "Authentication required." }, { status: 401 });

    const safeName = evidence.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-120);
    const storagePath = `${authData.user.id}/${crypto.randomUUID()}-${safeName}`;
    const { error: storageError } = await supabase.storage
      .from("application-evidence")
      .upload(storagePath, evidence, { contentType: evidence.type || "application/octet-stream", upsert: false });

    if (storageError) {
      persistenceWarning = "Classification completed, but evidence storage is not configured. Create the private application-evidence bucket.";
    } else {
      const { data: ingestionRecord, error: ingestionError } = await supabase.from("ingestions").insert({
        user_id: authData.user.id,
        kind: evidence.type.startsWith("image/") ? "screenshot" : "email",
        file_name: evidence.name,
        storage_path: storagePath,
        predicted_status: predictedStatus,
        confidence,
        review_state: "pending",
        classifier_provider: "filename-scaffold",
        classifier_schema_version: "1.0",
      }).select("id").single();
      persisted = !ingestionError;
      ingestionId = ingestionRecord?.id ?? null;
      if (ingestionError) persistenceWarning = "Evidence uploaded, but the ingestion record could not be created.";
    }
  }

  return Response.json({
    schemaVersion: "1.0",
    predictedStatus,
    confidence,
    company: null,
    role: null,
    allowedStatuses: applicationStatuses,
    requiresReview: true,
    provider: "filename-scaffold",
    persisted,
    ingestionId,
    persistenceWarning,
    note: "Replace the classifier adapter with a multimodal model after adding a server-side AI provider key.",
  });
}
