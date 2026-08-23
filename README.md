# ApplyPulse

> **Know what is actually getting you interviews.**

ApplyPulse is an open-source application-outcome and resume-testing dashboard. It turns job applications, status emails, rejection screenshots, resume variants, and hiring signals into evidence you can use.

This is not another “save a job and forget it” tracker. The core question is: **which resume, role strategy, source, ATS, and timing variables are moving you toward a human conversation?**

## Live demo

Try ApplyPulse at [apply-pulse-khaki.vercel.app](https://apply-pulse-khaki.vercel.app). The public deployment starts in private browser-based demo mode, so you can explore the complete workflow without an account or shared personal data.

## Name change

The early working names **Jobopsy** and **Hireopsy** were retired because the autopsy metaphor could make a helpful career product feel unnecessarily morbid. The project became **ApplyPulse** on August 22, 2026: a more positive name centered on measuring application momentum and response signals. A search at the time of the change found no comparable job-tracking product using the name.

## MVP

- Outcome dashboard: total applications, active, recruiter screens, interviews, offers, rejected, and no response
- Application funnel from submitted to offered
- Searchable applications table and event timeline per application
- Manual application entry with resume, role level, ATS, source, posting age, outreach, and portfolio signals
- Resume versions such as Dark, Light, and Tailored with A/B comparison metrics
- Analytics by resume version, role level, ATS, source, and posting age
- Screenshot/email evidence inbox with drag-and-drop ingestion
- AI classification contract for:
  - Application received
  - Under review
  - Assessment
  - Recruiter screen
  - Interview
  - Rejected
  - Position filled / closed
  - Withdrawn
  - Offer
- Confidence score plus **Confirm · Correct · Ignore** review flow
- Supabase Postgres schema, Auth gate, private Storage policies, and row-level security
- Seeded applications from the original tracking conversation: Rippling, Capital One, and Gusto (outcomes only; no unnecessary personal data)
- Local demo mode when Supabase environment variables are absent

The ingestion endpoint currently ships with a deterministic filename classifier so the entire review flow can be tested without an AI bill. Its response is versioned and provider-agnostic; swap in a multimodal provider server-side when ready.

## Stack

- Next.js 16 App Router
- React 19 + TypeScript
- Tailwind CSS 4
- **Fiber UI** semantic tokens and app-local React primitives
- Supabase Postgres, Auth, and Storage
- Vercel-ready runtime and metadata

### Why Fiber instead of shadcn/ui?

Fiber is the project owner’s design system. The canonical Fiber package is currently Angular-first, so ApplyPulse includes an app-local React adaptation of its actual semantic token, density, motion, focus, button, card, badge, field, switch, and dialog contracts. It is intentionally a reference implementation—not a claim that the Angular package runs in React and not a standalone Fiber distribution.

See the [Fiber Angular → React handoff](./FIBER_REACT_HANDOFF.md) for the component parity plan, API translation rules, accessibility and testing requirements, documentation checklist, and a ready-to-send brief for the agent building the official React package. Local primitive usage is documented in [`src/components/fiber`](./src/components/fiber/README.md).

## Run locally

Requirements: Node.js 20+ and npm.

```bash
git clone https://github.com/itsjeremyrivera/apply-pulse.git
cd apply-pulse
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

With empty Supabase values, ApplyPulse starts in local demo mode and stores edits in the browser. That makes the public demo useful immediately without exposing credentials or personal inbox data.

## Connect Supabase

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and add the project URL and **publishable** key. Never expose a secret/service-role key in `NEXT_PUBLIC_*` variables.
3. Link the project and apply the migration:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

4. Create a **private** Storage bucket named `application-evidence`. The migration’s Storage policies restrict objects to `<auth-user-id>/<file>`.
5. Enable Email/Password Auth (and configure confirmation URLs if email confirmation is on).

The initial migration lives in `supabase/migrations/`. Every public table has RLS enabled, ownership policies use `auth.uid()`, and foreign-key/analysis columns are indexed.

## Data model

```text
auth.users
  ├── profiles
  ├── resume_versions
  ├── applications
  │     └── application_events
  └── ingestions
        ├── application_events (optional evidence link)
        └── classification_reviews
```

An application stores the current state. The event table stores how it got there. Ingestions preserve the classifier output, confidence, schema version, review state, and optional link to an application.

## Ingestion contract

`POST /api/ingest` accepts one `evidence` file (image, PDF, EML, or text; 10 MB max) and returns:

```json
{
  "schemaVersion": "1.0",
  "predictedStatus": "rejected",
  "confidence": 0.82,
  "company": null,
  "role": null,
  "requiresReview": true,
  "provider": "filename-scaffold"
}
```

When Supabase is configured, the route requires an authenticated user, uploads to the private evidence bucket, and creates a pending ingestion record.

## Product principles

1. **Evidence before advice.** Three rejections are a signal to investigate, not proof that one resume variable is broken.
2. **Human confirmation before analytics.** Low-confidence classification never silently changes the funnel.
3. **Compare like with like.** Resume A/B results keep role level, source, ATS, and posting age visible.
4. **Private by default.** Inbox evidence is user-scoped and buckets are private.
5. **Free value, inspectable logic.** The core tracker and schema stay open source.

## Roadmap

- Unique forwarding address for application emails
- Gmail OAuth ingestion
- Yahoo Mail / IMAP ingestion
- Real multimodal email and screenshot classification adapters
- ATS parse testing for PDF/DOCX resumes
- Portfolio tracking links and verified view events
- Browser extension for one-click application capture
- Job matching and role-fit scoring
- Duplicate detection and company/role normalization
- Funnel cohort confidence intervals and minimum-sample warnings
- Import/export and privacy controls

## Contributing

Issues and pull requests are welcome. Keep new automation reviewable: classifier output should include a confidence score, a schema version, and an explicit human-review state.

## License

MIT. See [LICENSE](./LICENSE).

## Launch copy

A concise LinkedIn launch draft is in [LAUNCH_POST.md](./LAUNCH_POST.md).

