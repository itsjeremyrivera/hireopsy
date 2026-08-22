-- Hireopsy MVP schema (working name changed from Jobopsy after a conflict check)
-- Every public table is user-owned, RLS-protected, and indexed on ownership/FK columns.

create type public.application_status as enum (
  'application_received',
  'under_review',
  'assessment',
  'recruiter_screen',
  'interview',
  'rejected',
  'position_closed',
  'withdrawn',
  'offer'
);

create type public.role_level as enum ('junior', 'mid', 'senior', 'lead', 'principal', 'unknown');
create type public.resume_kind as enum ('dark', 'light', 'tailored', 'other');
create type public.ingestion_kind as enum ('screenshot', 'email');
create type public.review_state as enum ('pending', 'confirmed', 'corrected', 'ignored');
create type public.event_source as enum ('manual', 'screenshot', 'email', 'system');

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  no_response_after_days integer not null default 21 check (no_response_after_days between 1 and 365),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.resume_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  kind public.resume_kind not null default 'other',
  file_path text,
  notes text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  company text not null check (char_length(company) between 1 and 160),
  role_title text not null check (char_length(role_title) between 1 and 240),
  status public.application_status not null default 'application_received',
  resume_version_id uuid references public.resume_versions(id) on delete set null,
  source text not null default 'Unknown',
  ats text not null default 'Unknown',
  role_level public.role_level not null default 'unknown',
  applied_at date,
  posting_age_days integer check (posting_age_days is null or posting_age_days >= 0),
  recruiter_outreach boolean not null default false,
  portfolio_viewed boolean,
  human_review_confirmed boolean,
  portfolio_tracking_id text,
  location text,
  job_url text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ingestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  application_id uuid references public.applications(id) on delete set null,
  kind public.ingestion_kind not null,
  file_name text not null,
  storage_path text not null,
  predicted_status public.application_status,
  confidence numeric(4,3) check (confidence is null or confidence between 0 and 1),
  extracted_company text,
  extracted_role text,
  extracted_payload jsonb not null default '{}'::jsonb,
  review_state public.review_state not null default 'pending',
  classifier_provider text,
  classifier_model text,
  classifier_schema_version text not null default '1.0',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.application_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  application_id uuid not null references public.applications(id) on delete cascade,
  ingestion_id uuid references public.ingestions(id) on delete set null,
  status public.application_status not null,
  occurred_at timestamptz not null default now(),
  source public.event_source not null default 'manual',
  confidence numeric(4,3) check (confidence is null or confidence between 0 and 1),
  note text,
  created_at timestamptz not null default now()
);

create table public.classification_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ingestion_id uuid not null references public.ingestions(id) on delete cascade,
  predicted_status public.application_status not null,
  corrected_status public.application_status,
  confidence numeric(4,3) not null check (confidence between 0 and 1),
  review_state public.review_state not null,
  reviewed_at timestamptz not null default now()
);

create index resume_versions_user_id_idx on public.resume_versions (user_id);
create index applications_user_id_idx on public.applications (user_id);
create index applications_user_status_idx on public.applications (user_id, status);
create index applications_user_applied_at_idx on public.applications (user_id, applied_at desc);
create index applications_resume_version_id_idx on public.applications (resume_version_id);
create index applications_analysis_idx on public.applications (user_id, role_level, ats, source);
create index ingestions_user_id_idx on public.ingestions (user_id);
create index ingestions_application_id_idx on public.ingestions (application_id);
create index ingestions_review_queue_idx on public.ingestions (user_id, review_state, created_at desc);
create index application_events_user_id_idx on public.application_events (user_id);
create index application_events_application_id_idx on public.application_events (application_id, occurred_at desc);
create index application_events_ingestion_id_idx on public.application_events (ingestion_id);
create index classification_reviews_user_id_idx on public.classification_reviews (user_id);
create index classification_reviews_ingestion_id_idx on public.classification_reviews (ingestion_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger resume_versions_set_updated_at before update on public.resume_versions for each row execute function public.set_updated_at();
create trigger applications_set_updated_at before update on public.applications for each row execute function public.set_updated_at();
create trigger ingestions_set_updated_at before update on public.ingestions for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.resume_versions enable row level security;
alter table public.applications enable row level security;
alter table public.ingestions enable row level security;
alter table public.application_events enable row level security;
alter table public.classification_reviews enable row level security;

create policy "profiles_select_own" on public.profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "profiles_delete_own" on public.profiles for delete to authenticated using ((select auth.uid()) = user_id);

create policy "resume_versions_select_own" on public.resume_versions for select to authenticated using ((select auth.uid()) = user_id);
create policy "resume_versions_insert_own" on public.resume_versions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "resume_versions_update_own" on public.resume_versions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "resume_versions_delete_own" on public.resume_versions for delete to authenticated using ((select auth.uid()) = user_id);

create policy "applications_select_own" on public.applications for select to authenticated using ((select auth.uid()) = user_id);
create policy "applications_insert_own" on public.applications for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "applications_update_own" on public.applications for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "applications_delete_own" on public.applications for delete to authenticated using ((select auth.uid()) = user_id);

create policy "ingestions_select_own" on public.ingestions for select to authenticated using ((select auth.uid()) = user_id);
create policy "ingestions_insert_own" on public.ingestions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "ingestions_update_own" on public.ingestions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "ingestions_delete_own" on public.ingestions for delete to authenticated using ((select auth.uid()) = user_id);

create policy "application_events_select_own" on public.application_events for select to authenticated using ((select auth.uid()) = user_id);
create policy "application_events_insert_own" on public.application_events for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "application_events_update_own" on public.application_events for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "application_events_delete_own" on public.application_events for delete to authenticated using ((select auth.uid()) = user_id);

create policy "classification_reviews_select_own" on public.classification_reviews for select to authenticated using ((select auth.uid()) = user_id);
create policy "classification_reviews_insert_own" on public.classification_reviews for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "classification_reviews_update_own" on public.classification_reviews for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "classification_reviews_delete_own" on public.classification_reviews for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.profiles, public.resume_versions, public.applications, public.ingestions, public.application_events, public.classification_reviews from anon;
grant select, insert, update, delete on public.profiles, public.resume_versions, public.applications, public.ingestions, public.application_events, public.classification_reviews to authenticated;

-- Create a private Storage bucket named `application-evidence` in the Supabase
-- dashboard or with the Storage API. These policies scope every object to the
-- authenticated user's top-level folder: <user_id>/<generated-file-name>.
create policy "evidence_select_own" on storage.objects for select to authenticated
using (bucket_id = 'application-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "evidence_insert_own" on storage.objects for insert to authenticated
with check (bucket_id = 'application-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "evidence_update_own" on storage.objects for update to authenticated
using (bucket_id = 'application-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'application-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "evidence_delete_own" on storage.objects for delete to authenticated
using (bucket_id = 'application-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
