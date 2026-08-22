"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  CircleDot,
  FileCheck2,
  FileText,
  FlaskConical,
  Inbox,
  Info,
  LayoutDashboard,
  LogOut,
  Mail,
  Moon,
  MoreHorizontal,
  Plus,
  Search,
  Sun,
  UploadCloud,
  X,
} from "lucide-react";
import { FbBadge, FbButton, FbCard, FbDialog, FbInput, FbProgress, FbSelect, FbSwitch } from "@/components/fiber";
import { getDashboardMetrics, getResumePerformance, groupApplications } from "@/lib/analytics";
import { demoApplications, demoIngestions, demoResumeVersions } from "@/lib/demo-data";
import { createClient } from "@/lib/supabase/client";
import {
  activeStatuses,
  applicationStatuses,
  statusLabels,
  type ApplicationStatus,
  type IngestionItem,
  type JobApplication,
  type ResumeVersion,
  type RoleLevel,
} from "@/types/apply-pulse";

type View = "overview" | "applications" | "resumes" | "inbox" | "analytics";
type StatusFilter = "all" | "active" | "rejected" | "interview" | "offer";

const navItems: Array<{ id: View; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "applications", label: "Applications", icon: BriefcaseBusiness },
  { id: "resumes", label: "Resume tests", icon: FlaskConical },
  { id: "inbox", label: "Evidence inbox", icon: Inbox },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
];

const roleLevelLabels: Record<RoleLevel, string> = {
  junior: "Junior",
  mid: "Mid-level",
  senior: "Senior",
  lead: "Lead",
  principal: "Principal",
  unknown: "Unknown",
};

function newId(prefix: string) {
  return `${prefix}-${typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Date.now()}`;
}

function newUuid() {
  return typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : "00000000-0000-4000-8000-000000000000";
}

function initials(company: string) {
  return company.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
}

function statusTone(status: ApplicationStatus): "neutral" | "solid" | "positive" | "warning" | "critical" {
  if (status === "offer") return "positive";
  if (status === "interview" || status === "recruiter_screen" || status === "assessment") return "solid";
  if (status === "rejected") return "critical";
  if (status === "position_closed" || status === "withdrawn") return "warning";
  return "neutral";
}

function formatDate(value: string | null) {
  if (!value) return "Not captured";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(value));
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

function StatusBadge({ status }: { status: ApplicationStatus }) {
  return <FbBadge tone={statusTone(status)}>{statusLabels[status]}</FbBadge>;
}

function ApplicationTable({
  applications,
  resumes,
  onOpen,
  compact = false,
}: {
  applications: JobApplication[];
  resumes: ResumeVersion[];
  onOpen: (application: JobApplication) => void;
  compact?: boolean;
}) {
  const [query, setQuery] = useState("");
  const filtered = applications.filter((item) => `${item.company} ${item.role} ${item.ats}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <FbCard className="table-card">
      <div className="table-toolbar">
        <div className="search-box">
          <Search size={14} aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search company, role, or ATS" aria-label="Search applications" />
        </div>
        <FbBadge>{filtered.length} records</FbBadge>
      </div>
      {filtered.length ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Company & role</th><th>Status</th><th>Resume</th><th>ATS</th><th>Applied</th><th aria-label="Actions" /></tr>
            </thead>
            <tbody>
              {filtered.slice(0, compact ? 5 : undefined).map((application) => (
                <tr key={application.id}>
                  <td>
                    <div className="company-cell">
                      <span className="company-logo">{initials(application.company)}</span>
                      <span className="company-copy"><strong>{application.company}</strong><span>{application.role}</span></span>
                    </div>
                  </td>
                  <td><StatusBadge status={application.status} /></td>
                  <td>{resumes.find((resume) => resume.id === application.resumeVersionId)?.name ?? "Unknown"}</td>
                  <td>{application.ats}</td>
                  <td className="mono">{formatDate(application.appliedAt)}</td>
                  <td><FbButton variant="ghost" size="sm" onClick={() => onOpen(application)} aria-label={`View ${application.company} application`}><ChevronRight size={14} /></FbButton></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state"><Search size={22} /><strong>No matching applications</strong><span>Try another company, role, or ATS name.</span></div>
      )}
    </FbCard>
  );
}

export function ApplyPulseApp() {
  const supabase = useMemo(() => createClient(), []);
  const [view, setView] = useState<View>("overview");
  const [applications, setApplications] = useState<JobApplication[]>(demoApplications);
  const [resumes, setResumes] = useState<ResumeVersion[]>(demoResumeVersions);
  const [ingestions, setIngestions] = useState<IngestionItem[]>(demoIngestions);
  const [hydrated, setHydrated] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [addOpen, setAddOpen] = useState(false);
  const [detail, setDetail] = useState<JobApplication | null>(null);
  const [correction, setCorrection] = useState<IngestionItem | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [recruiterOutreach, setRecruiterOutreach] = useState(false);
  const [portfolioViewed, setPortfolioViewed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (supabase) {
        setHydrated(true);
        return;
      }
      try {
        const stored = localStorage.getItem("apply-pulse-demo-state:v1") ?? localStorage.getItem("hireopsy-demo-state:v1");
        if (stored) {
          const parsed = JSON.parse(stored) as { applications?: JobApplication[]; resumes?: ResumeVersion[]; ingestions?: IngestionItem[]; theme?: "dark" | "light" };
          if (parsed.applications) setApplications(parsed.applications);
          if (parsed.resumes) setResumes(parsed.resumes);
          if (parsed.ingestions) setIngestions(parsed.ingestions);
          if (parsed.theme) setTheme(parsed.theme);
        }
      } catch {
        // Keep the safe seeded state when a previous local draft is malformed.
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [supabase]);

  useEffect(() => {
    document.documentElement.dataset.fbTheme = theme;
    if (!hydrated || supabase) return;
    try {
      localStorage.setItem("apply-pulse-demo-state:v1", JSON.stringify({ applications, resumes, ingestions, theme }));
    } catch {
      // Demo mode remains usable when browser storage is disabled or full.
    }
  }, [applications, hydrated, ingestions, resumes, supabase, theme]);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let active = true;
    async function loadRemoteWorkspace() {
      const [resumeResult, applicationResult, eventResult, ingestionResult] = await Promise.all([
        client.from("resume_versions").select("*"),
        client.from("applications").select("*").order("created_at", { ascending: false }),
        client.from("application_events").select("*").order("occurred_at", { ascending: false }),
        client.from("ingestions").select("*").order("created_at", { ascending: false }),
      ]);
      if (!active) return;

      const resumeRows = resumeResult.data ?? [];
      if (resumeRows.length) setResumes(resumeRows.map((row) => ({ id: row.id, name: row.name, kind: row.kind, createdAt: row.created_at, notes: row.notes ?? undefined })));
      const eventRows = eventResult.data ?? [];
      const applicationRows = applicationResult.data ?? [];
      if (applicationRows.length) setApplications(applicationRows.map((row) => ({
        id: row.id,
        company: row.company,
        role: row.role_title,
        status: row.status,
        resumeVersionId: row.resume_version_id ?? "",
        source: row.source,
        ats: row.ats,
        roleLevel: row.role_level,
        appliedAt: row.applied_at,
        postingAgeDays: row.posting_age_days,
        recruiterOutreach: row.recruiter_outreach,
        portfolioViewed: row.portfolio_viewed,
        humanReviewConfirmed: row.human_review_confirmed,
        location: row.location ?? undefined,
        jobUrl: row.job_url ?? undefined,
        notes: row.notes ?? undefined,
        events: eventRows.filter((event) => event.application_id === row.id).map((event) => ({ id: event.id, applicationId: event.application_id, status: event.status, occurredAt: event.occurred_at, source: event.source, note: event.note ?? undefined, confidence: event.confidence ?? undefined })),
      })));
      const ingestionRows = ingestionResult.data ?? [];
      if (ingestionRows.length) setIngestions(ingestionRows.map((row) => ({ id: row.id, fileName: row.file_name, kind: row.kind, predictedStatus: row.predicted_status ?? "under_review", company: row.extracted_company, role: row.extracted_role, confidence: Number(row.confidence ?? 0.5), reviewState: row.review_state, createdAt: row.created_at })));
    }
    void loadRemoteWorkspace();
    return () => { active = false; };
  }, [supabase]);

  const metrics = useMemo(() => getDashboardMetrics(applications), [applications]);
  const resumePerformance = useMemo(() => getResumePerformance(applications, resumes), [applications, resumes]);
  const pendingIngestions = ingestions.filter((item) => item.reviewState === "pending").length;
  const filteredApplications = applications.filter((item) => {
    if (statusFilter === "active") return activeStatuses.includes(item.status);
    if (statusFilter === "rejected") return item.status === "rejected";
    if (statusFilter === "interview") return ["recruiter_screen", "interview"].includes(item.status);
    if (statusFilter === "offer") return item.status === "offer";
    return true;
  });

  async function addApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const id = newUuid();
    const status = data.get("status") as ApplicationStatus;
    const appliedAt = String(data.get("appliedAt") ?? "");
    const postingAge = String(data.get("postingAgeDays") ?? "");
    const application: JobApplication = {
      id,
      company: String(data.get("company") ?? "").trim(),
      role: String(data.get("role") ?? "").trim(),
      status,
      resumeVersionId: String(data.get("resumeVersionId") ?? resumes[0]?.id),
      source: String(data.get("source") ?? "Manual"),
      ats: String(data.get("ats") ?? "Unknown"),
      roleLevel: data.get("roleLevel") as RoleLevel,
      appliedAt: appliedAt || null,
      postingAgeDays: postingAge ? Number(postingAge) : null,
      recruiterOutreach,
      portfolioViewed,
      humanReviewConfirmed: null,
      notes: String(data.get("notes") ?? "").trim(),
      events: [{ id: newUuid(), applicationId: id, status, occurredAt: appliedAt || new Date().toISOString(), source: "manual", note: "Application added manually." }],
    };
    setApplications((current) => [application, ...current]);
    setRecruiterOutreach(false);
    setPortfolioViewed(false);
    setAddOpen(false);
    event.currentTarget.reset();

    if (supabase) {
      const { data: authData } = await supabase.auth.getUser();
      if (authData.user) {
        const resumeId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(application.resumeVersionId) ? application.resumeVersionId : null;
        const { error } = await supabase.from("applications").insert({
          id: application.id,
          user_id: authData.user.id,
          company: application.company,
          role_title: application.role,
          status: application.status,
          resume_version_id: resumeId,
          source: application.source,
          ats: application.ats,
          role_level: application.roleLevel,
          applied_at: application.appliedAt,
          posting_age_days: application.postingAgeDays,
          recruiter_outreach: application.recruiterOutreach,
          portfolio_viewed: application.portfolioViewed,
          notes: application.notes,
        });
        if (!error) {
          const eventRecord = application.events[0];
          await supabase.from("application_events").insert({
            id: eventRecord.id,
            user_id: authData.user.id,
            application_id: application.id,
            status: eventRecord.status,
            occurred_at: eventRecord.occurredAt,
            source: eventRecord.source,
            note: eventRecord.note,
          });
        }
      }
    }
  }

  async function ingestFiles(files: FileList | File[]) {
    const file = Array.from(files)[0];
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append("evidence", file);
      const response = await fetch("/api/ingest", { method: "POST", body });
      const result = response.ok ? await response.json() as { predictedStatus: ApplicationStatus; confidence: number; company: string | null; role: string | null; ingestionId?: string | null } : null;
      const item: IngestionItem = {
        id: result?.ingestionId ?? newId("ingestion"),
        fileName: file.name,
        kind: file.type.startsWith("image/") ? "screenshot" : "email",
        predictedStatus: result?.predictedStatus ?? "under_review",
        company: result?.company ?? null,
        role: result?.role ?? null,
        confidence: result?.confidence ?? 0.5,
        reviewState: "pending",
        createdAt: new Date().toISOString(),
      };
      setIngestions((current) => [item, ...current]);
      setView("inbox");
    } finally {
      setUploading(false);
    }
  }

  async function updateIngestion(id: string, reviewState: IngestionItem["reviewState"], status?: ApplicationStatus) {
    setIngestions((current) => current.map((item) => item.id === id ? { ...item, reviewState, predictedStatus: status ?? item.predictedStatus } : item));
    if (supabase && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      await supabase.from("ingestions").update({ review_state: reviewState, predicted_status: status }).eq("id", id);
    }
  }

  function resetDemo() {
    setApplications(demoApplications);
    setResumes(demoResumeVersions);
    setIngestions(demoIngestions);
    setView("overview");
  }

  return (
    <div className="apply-pulse-shell">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand"><span className="brand-mark">A.</span><span className="brand-copy"><strong>ApplyPulse</strong><span>Outcome intelligence</span></span></div>
        <p className="nav-section-label">Workspace</p>
        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            const count = item.id === "applications" ? applications.length : item.id === "inbox" ? pendingIngestions : undefined;
            return (
              <button key={item.id} className={`nav-item ${view === item.id ? "active" : ""}`} onClick={() => setView(item.id)}>
                <Icon aria-hidden="true" /><span>{item.label}</span>{count !== undefined ? <span className="nav-count">{count}</span> : null}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-footer"><div className="fiber-credit"><strong>Built with Fiber UI</strong>React reference · compact density<br />Semantic tokens · dark first</div></div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar-title"><h1>{navItems.find((item) => item.id === view)?.label}</h1><span>/ Personal workspace</span></div>
          <div className="topbar-actions">
            <FbButton variant="ghost" size="sm" onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>{theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}</FbButton>
            {supabase ? <FbButton variant="ghost" size="sm" onClick={async () => { await supabase.auth.signOut(); location.reload(); }} aria-label="Sign out"><LogOut size={15} /></FbButton> : null}
            <FbButton variant="secondary" size="sm" onClick={() => { setView("inbox"); setTimeout(() => fileInputRef.current?.click(), 0); }}><UploadCloud size={14} /><span>Upload</span></FbButton>
            <FbButton size="sm" onClick={() => setAddOpen(true)}><Plus size={14} /><span>Add application</span></FbButton>
          </div>
        </header>

        <div className="content">
          {view === "overview" ? <Overview applications={applications} resumes={resumes} metrics={metrics} onOpen={setDetail} onAdd={() => setAddOpen(true)} /> : null}
          {view === "applications" ? (
            <>
              <PageHeading eyebrow="Evidence ledger" title="Every application, one timeline." description="Track the resume, source, ATS, posting age, outreach, portfolio signals, and every status change behind each outcome." action={<FbButton onClick={() => setAddOpen(true)}><Plus size={15} />Add application</FbButton>} />
              <div className="filter-row" style={{ marginBottom: 12 }}>
                {(["all", "active", "rejected", "interview", "offer"] as StatusFilter[]).map((filter) => <button key={filter} className={`filter-pill ${statusFilter === filter ? "active" : ""}`} onClick={() => setStatusFilter(filter)}>{filter[0].toUpperCase() + filter.slice(1)}</button>)}
              </div>
              <ApplicationTable applications={filteredApplications} resumes={resumes} onOpen={setDetail} />
            </>
          ) : null}
          {view === "resumes" ? <ResumeTests applications={applications} performance={resumePerformance} /> : null}
          {view === "inbox" ? <EvidenceInbox ingestions={ingestions} dragging={dragging} uploading={uploading} fileInputRef={fileInputRef} onFiles={ingestFiles} onDragging={setDragging} onUpdate={updateIngestion} onCorrect={setCorrection} /> : null}
          {view === "analytics" ? <Analytics applications={applications} resumes={resumes} onReset={resetDemo} /> : null}
        </div>
      </main>

      <FbDialog open={addOpen} onClose={() => setAddOpen(false)} title="Add an application" description="Capture the variables that help explain why one application converts and another does not." footer={<><FbButton variant="secondary" onClick={() => setAddOpen(false)}>Cancel</FbButton><FbButton type="submit" form="add-application-form">Save application</FbButton></>}>
        <form id="add-application-form" className="form-grid" onSubmit={addApplication}>
          <FbInput label="Company" name="company" placeholder="Acme" required />
          <FbInput label="Role" name="role" placeholder="Senior Product Designer" required />
          <FbSelect label="Current status" name="status" required defaultValue="application_received">{applicationStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</FbSelect>
          <FbSelect label="Resume version" name="resumeVersionId" required defaultValue={resumes[0]?.id}>{resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.name}</option>)}</FbSelect>
          <FbSelect label="Role level" name="roleLevel" defaultValue="unknown">{Object.entries(roleLevelLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</FbSelect>
          <FbInput label="Applied date" name="appliedAt" type="date" />
          <FbSelect label="Source" name="source" defaultValue="Company site"><option>Company site</option><option>LinkedIn</option><option>Recruiter</option><option>Referral</option><option>Indeed</option><option>Other</option></FbSelect>
          <FbSelect label="ATS" name="ats" defaultValue="Unknown"><option>Unknown</option><option>Workday</option><option>Greenhouse</option><option>Ashby</option><option>Lever</option><option>Rippling</option><option>Custom</option></FbSelect>
          <FbInput label="Posting age when applied" helper="Days since the job was posted." name="postingAgeDays" type="number" min="0" placeholder="4" />
          <div />
          <div className="form-switches form-span-2"><FbSwitch name="recruiterOutreach" checked={recruiterOutreach} onChange={setRecruiterOutreach} label="Recruiter outreach" description="You contacted a recruiter or hiring manager." /><FbSwitch name="portfolioViewed" checked={portfolioViewed} onChange={setPortfolioViewed} label="Portfolio viewed" description="A tracked portfolio link registered a visit." /></div>
          <label className="fb-field form-span-2"><span className="fb-field__label">Notes</span><span className="fb-field__control fb-field__control--textarea"><textarea name="notes" placeholder="Anything important about the role or application…" /></span></label>
        </form>
      </FbDialog>

      <FbDialog open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `${detail.company} · ${detail.role}` : "Application"} description="A complete, evidence-backed application timeline.">
        {detail ? <ApplicationDetail application={detail} resume={resumes.find((item) => item.id === detail.resumeVersionId)} /> : null}
      </FbDialog>

      <FbDialog open={Boolean(correction)} onClose={() => setCorrection(null)} title="Correct classification" description="Your correction becomes the canonical status and can train a future classifier adapter." footer={<><FbButton variant="secondary" onClick={() => setCorrection(null)}>Cancel</FbButton><FbButton type="submit" form="correction-form">Save correction</FbButton></>}>
        {correction ? <form id="correction-form" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); updateIngestion(correction.id, "corrected", data.get("status") as ApplicationStatus); setCorrection(null); }}><FbSelect label="Correct status" name="status" defaultValue={correction.predictedStatus}>{applicationStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</FbSelect></form> : null}
      </FbDialog>
    </div>
  );
}

function Overview({ applications, resumes, metrics, onOpen, onAdd }: { applications: JobApplication[]; resumes: ResumeVersion[]; metrics: ReturnType<typeof getDashboardMetrics>; onOpen: (application: JobApplication) => void; onAdd: () => void }) {
  const metricCards = [
    ["Total applications", metrics.total, "All recorded"], ["Active", metrics.active, "Still in motion"], ["Recruiter screens", metrics.screens, "First human calls"], ["Interviews", metrics.interviews, "Interview stage"], ["Offers", metrics.offers, "Confirmed"], ["Rejected", metrics.rejected, "Final declines"], ["No response", metrics.noResponse, "21+ days quiet"],
  ] as const;
  const funnel = [
    ["Applied", metrics.total], ["Reviewed", applications.filter((item) => item.status !== "application_received").length], ["Screened", applications.filter((item) => ["recruiter_screen", "interview", "offer"].includes(item.status)).length], ["Interviewed", applications.filter((item) => ["interview", "offer"].includes(item.status)).length], ["Offered", metrics.offers],
  ] as const;
  const max = Math.max(metrics.total, 1);
  return (
    <>
      <PageHeading eyebrow="Outcome intelligence" title="Know what is actually getting you interviews." description="ApplyPulse turns applications, rejections, screenshots, and resume variants into evidence you can act on—not another list of jobs you forgot about." action={<FbButton onClick={onAdd}><Plus size={15} />Track application</FbButton>} />
      <div className="metrics-grid">{metricCards.map(([label, value, foot]) => <FbCard key={label} className="metric-card"><div className="metric-top"><span>{label}</span><Activity size={13} /></div><div className="metric-value">{value}</div><div className="metric-foot">{foot}</div></FbCard>)}</div>
      <div className="section-heading"><div><h3>Application funnel</h3><p>Conversion from submitted application to offer</p></div><FbBadge>Seeded data</FbBadge></div>
      <div className="overview-grid">
        <FbCard>
          <div className="panel-header"><div><p className="panel-title">Stage conversion</p><p className="panel-subtitle">Counts are conservative when human review is unknown.</p></div><MoreHorizontal size={16} /></div>
          <div className="funnel">{funnel.map(([label, value]) => <div className="funnel-row" key={label}><span className="funnel-label">{label}</span><div className="funnel-bar"><span className="funnel-fill" style={{ width: `${Math.max(1.5, (value / max) * 100)}%` }}>{value > 0 ? `${Math.round((value / max) * 100)}%` : ""}</span></div><span className="funnel-value">{value}</span></div>)}</div>
        </FbCard>
        <FbCard className="signal-card"><span className="signal-label">Current signal</span><h3>Test the role strategy before blaming the resume.</h3><p>All three known outcomes are specialized design-systems rejections with no interview. Add a light resume cohort and broader product-design roles to isolate the variable.</p><div className="signal-stat"><span>Dark resume sample</span><strong>3 apps · 0 screens</strong></div><div className="signal-stat"><span>Confidence</span><strong>Too early</strong></div></FbCard>
      </div>
      <div className="section-heading"><div><h3>Recent applications</h3><p>The latest recorded outcomes and evidence</p></div><FbButton variant="link" size="sm">View all <ArrowUpRight size={13} /></FbButton></div>
      <ApplicationTable applications={applications} resumes={resumes} onOpen={onOpen} compact />
    </>
  );
}

function ResumeTests({ applications, performance }: { applications: JobApplication[]; performance: ReturnType<typeof getResumePerformance> }) {
  return (
    <>
      <PageHeading eyebrow="Resume experiments" title="Compare versions, not hunches." description="ApplyPulse measures screens and interviews per resume while keeping role level, ATS, source, and posting age visible as confounding variables." action={<FbButton variant="secondary"><Plus size={15} />New version</FbButton>} />
      <div className="resume-grid">{performance.map((resume) => <FbCard key={resume.id} className="resume-card" variant="interactive"><div className={`resume-preview ${resume.kind}`}><div className="fake-resume-name">Product Designer</div><div className="fake-resume-line"/><div className="fake-resume-line short"/><div className="fake-resume-columns"><div className="fake-resume-block"/><div className="fake-resume-block"/></div></div><div className="resume-body"><div className="resume-title-row"><h3>{resume.name}</h3><FbBadge tone={resume.applications ? "solid" : "neutral"}>{resume.kind}</FbBadge></div><div className="resume-metrics"><div className="resume-metric"><span>Applications</span><strong>{resume.applications}</strong></div><div className="resume-metric"><span>Screen rate</span><strong>{resume.responseRate === null ? "—" : `${resume.responseRate}%`}</strong></div><div className="resume-metric"><span>Interview rate</span><strong>{resume.interviewRate === null ? "—" : `${resume.interviewRate}%`}</strong></div></div></div></FbCard>)}</div>
      <div className="insight-strip"><Info size={16} /><p><strong>No winner yet.</strong> A/B claims need comparable cohorts. The current data has {applications.length} dark applications and no light or tailored applications.</p></div>
      <div className="section-heading"><div><h3>Experiment quality</h3><p>Guardrails for interpreting resume performance</p></div></div>
      <div className="analytics-grid"><FbCard><p className="panel-title">Minimum useful sample</p><p className="panel-subtitle">Aim for at least 15 comparable applications per version before treating a difference as directional.</p><div style={{ marginTop: 18 }}><FbProgress value={applications.length} max={15} /></div><div className="signal-stat"><span>Current cohort</span><strong>{applications.length} / 15</strong></div></FbCard><FbCard><p className="panel-title">Control the variables</p><p className="panel-subtitle">Compare similar role levels, posting ages, sources, and job families. Resume color alone cannot explain a mismatched target role.</p><div className="signal-stat"><span>Tracked factors</span><strong>6 dimensions</strong></div></FbCard></div>
    </>
  );
}

function EvidenceInbox({ ingestions, dragging, uploading, fileInputRef, onFiles, onDragging, onUpdate, onCorrect }: { ingestions: IngestionItem[]; dragging: boolean; uploading: boolean; fileInputRef: React.RefObject<HTMLInputElement | null>; onFiles: (files: FileList | File[]) => void; onDragging: (value: boolean) => void; onUpdate: (id: string, state: IngestionItem["reviewState"]) => void; onCorrect: (item: IngestionItem) => void }) {
  function onDrop(event: DragEvent<HTMLDivElement>) { event.preventDefault(); onDragging(false); onFiles(event.dataTransfer.files); }
  return (
    <>
      <PageHeading eyebrow="Evidence inbox" title="Drop the email. Keep the signal." description="Upload screenshots or exported emails. The pipeline proposes a status, confidence, company, and role—then waits for you to confirm or correct it." />
      <FbCard><div className={`drop-zone ${dragging ? "dragging" : ""}`} onDragEnter={() => onDragging(true)} onDragLeave={() => onDragging(false)} onDragOver={(event) => event.preventDefault()} onDrop={onDrop}><span className="drop-icon"><UploadCloud size={20} /></span><strong>{uploading ? "Reading evidence…" : "Drop a screenshot or email here"}</strong><p>PNG, JPG, PDF, EML, or plain text. Private files are designed for a user-scoped Supabase Storage bucket when configured.</p><input ref={fileInputRef} type="file" hidden accept="image/*,.pdf,.eml,.txt" onChange={(event: ChangeEvent<HTMLInputElement>) => event.target.files && onFiles(event.target.files)} /><FbButton variant="secondary" loading={uploading} onClick={() => fileInputRef.current?.click()}>Choose file</FbButton></div></FbCard>
      <div className="section-heading"><div><h3>Classification queue</h3><p>Human confirmation keeps uncertain automation out of your analytics</p></div><FbBadge>{ingestions.filter((item) => item.reviewState === "pending").length} need review</FbBadge></div>
      <FbCard><div className="queue-list">{ingestions.map((item) => <div className="queue-item" key={item.id}><span className="queue-icon">{item.kind === "email" ? <Mail size={15} /> : <FileText size={15} />}</span><div className="queue-copy"><strong>{item.fileName}</strong><span>{item.company ?? "Company unknown"} · {item.role ?? "Role unknown"} · <StatusBadge status={item.predictedStatus} /> · <span className="confidence">{Math.round(item.confidence * 100)}%</span></span></div><div className="queue-actions">{item.reviewState === "pending" ? <><FbButton size="sm" onClick={() => onUpdate(item.id, "confirmed")}><Check size={13} />Confirm</FbButton><FbButton variant="secondary" size="sm" onClick={() => onCorrect(item)}>Correct</FbButton><FbButton variant="ghost" size="sm" onClick={() => onUpdate(item.id, "ignored")} aria-label="Ignore classification"><X size={13} /></FbButton></> : <FbBadge tone={item.reviewState === "ignored" ? "warning" : "positive"}>{item.reviewState}</FbBadge>}</div></div>)}</div></FbCard>
    </>
  );
}

function Analytics({ applications, resumes, onReset }: { applications: JobApplication[]; resumes: ResumeVersion[]; onReset: () => void }) {
  const sections = [
    ["Resume version", groupApplications(applications, (item) => resumes.find((resume) => resume.id === item.resumeVersionId)?.name ?? "Unknown")],
    ["Role level", groupApplications(applications, (item) => roleLevelLabels[item.roleLevel])],
    ["ATS", groupApplications(applications, (item) => item.ats)],
    ["Source", groupApplications(applications, (item) => item.source)],
    ["Posting age", groupApplications(applications, (item) => item.postingAgeDays === null ? "Unknown" : item.postingAgeDays <= 3 ? "0–3 days" : item.postingAgeDays <= 7 ? "4–7 days" : item.postingAgeDays <= 14 ? "8–14 days" : "15+ days")],
  ] as const;
  return (
    <>
      <PageHeading eyebrow="Pattern finder" title="See what moves the funnel." description="Break down positive outcomes by the variables that often hide behind a simple resume conversion rate." action={<FbButton variant="ghost" onClick={onReset}>Reset demo data</FbButton>} />
      <div className="analytics-grid">{sections.map(([title, rows]) => <FbCard key={title}><div className="panel-header"><div><p className="panel-title">{title}</p><p className="panel-subtitle">Positive response rate · screen or better</p></div><BarChart3 size={15} /></div><div className="analysis-list">{rows.length ? rows.map((row) => <div className="analysis-row" key={row.label}><div className="analysis-row-top"><span>{row.label}</span><span>{row.positive}/{row.total} · {row.rate}%</span></div><div className="bar-track"><span style={{ width: `${Math.max(1, row.rate)}%` }} /></div></div>) : <div className="empty-state"><CircleDot size={20} /><span>No data yet</span></div>}</div></FbCard>)}</div>
    </>
  );
}

function ApplicationDetail({ application, resume }: { application: JobApplication; resume?: ResumeVersion }) {
  const facts = [
    ["Status", statusLabels[application.status]], ["Resume", resume?.name ?? "Unknown"], ["Role level", roleLevelLabels[application.roleLevel]], ["ATS", application.ats], ["Source", application.source], ["Posting age", application.postingAgeDays === null ? "Unknown" : `${application.postingAgeDays} days`], ["Recruiter outreach", application.recruiterOutreach ? "Yes" : "No"], ["Portfolio viewed", application.portfolioViewed === null ? "Unknown" : application.portfolioViewed ? "Yes" : "No"],
  ];
  return <div><div className="analytics-grid" style={{ marginBottom: 24 }}>{facts.map(([label, value]) => <div key={label} className="signal-stat" style={{ marginTop: 0 }}><span>{label}</span><strong>{value}</strong></div>)}</div><p className="panel-title" style={{ marginBottom: 14 }}>Event timeline</p><div className="timeline">{application.events.slice().sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)).map((event) => <div className="timeline-item" key={event.id}><strong>{statusLabels[event.status]}</strong><p>{event.note ?? "Status updated."}{event.confidence ? ` Classifier confidence: ${Math.round(event.confidence * 100)}%.` : ""}</p><time>{formatDate(event.occurredAt)} · {event.source}</time></div>)}</div>{application.notes ? <div className="insight-strip" style={{ marginTop: 22 }}><FileCheck2 size={16} /><p>{application.notes}</p></div> : null}</div>;
}
