export const applicationStatuses = [
  "application_received",
  "under_review",
  "assessment",
  "recruiter_screen",
  "interview",
  "rejected",
  "position_closed",
  "withdrawn",
  "offer",
] as const;

export type ApplicationStatus = (typeof applicationStatuses)[number];

export type ResumeKind = "dark" | "light" | "tailored" | "other";
export type RoleLevel = "junior" | "mid" | "senior" | "lead" | "principal" | "unknown";
export type ReviewState = "pending" | "confirmed" | "corrected" | "ignored";
export type IngestionKind = "screenshot" | "email";

export interface ResumeVersion {
  id: string;
  name: string;
  kind: ResumeKind;
  createdAt: string;
  notes?: string;
}

export interface ApplicationEvent {
  id: string;
  applicationId: string;
  status: ApplicationStatus;
  occurredAt: string;
  source: "manual" | "screenshot" | "email" | "system";
  note?: string;
  confidence?: number;
}

export interface JobApplication {
  id: string;
  company: string;
  role: string;
  status: ApplicationStatus;
  resumeVersionId: string;
  source: string;
  ats: string;
  roleLevel: RoleLevel;
  appliedAt: string | null;
  postingAgeDays: number | null;
  recruiterOutreach: boolean;
  portfolioViewed: boolean | null;
  humanReviewConfirmed: boolean | null;
  location?: string;
  jobUrl?: string;
  notes?: string;
  events: ApplicationEvent[];
}

export interface IngestionItem {
  id: string;
  fileName: string;
  kind: IngestionKind;
  predictedStatus: ApplicationStatus;
  company: string | null;
  role: string | null;
  confidence: number;
  reviewState: ReviewState;
  createdAt: string;
}

export interface NewApplicationInput {
  company: string;
  role: string;
  status: ApplicationStatus;
  resumeVersionId: string;
  source: string;
  ats: string;
  roleLevel: RoleLevel;
  appliedAt: string;
  postingAgeDays: string;
  recruiterOutreach: boolean;
  portfolioViewed: boolean;
}

export const statusLabels: Record<ApplicationStatus, string> = {
  application_received: "Application received",
  under_review: "Under review",
  assessment: "Assessment",
  recruiter_screen: "Recruiter screen",
  interview: "Interview",
  rejected: "Rejected",
  position_closed: "Position filled / closed",
  withdrawn: "Withdrawn",
  offer: "Offer",
};

export const activeStatuses: ApplicationStatus[] = [
  "application_received",
  "under_review",
  "assessment",
  "recruiter_screen",
  "interview",
];
