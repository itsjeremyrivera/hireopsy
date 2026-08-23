import { activeStatuses, type JobApplication, type ResumeVersion } from "@/types/apply-pulse";

export function getDashboardMetrics(applications: JobApplication[]) {
  return {
    total: applications.length,
    active: applications.filter((item) => activeStatuses.includes(item.status)).length,
    screens: applications.filter((item) => item.status === "recruiter_screen").length,
    interviews: applications.filter((item) => item.status === "interview").length,
    offers: applications.filter((item) => item.status === "offer").length,
    rejected: applications.filter((item) => item.status === "rejected").length,
    noResponse: applications.filter((item) => {
      if (!item.appliedAt || !activeStatuses.includes(item.status)) return false;
      const elapsed = Date.now() - new Date(item.appliedAt).getTime();
      return elapsed > 1000 * 60 * 60 * 24 * 21;
    }).length,
  };
}

export function getResumePerformance(
  applications: JobApplication[],
  resumes: ResumeVersion[],
) {
  return resumes.map((resume) => {
    const cohort = applications.filter((item) => item.resumeVersionId === resume.id);
    const positive = cohort.filter((item) =>
      ["recruiter_screen", "interview", "offer"].includes(item.status),
    ).length;
    const interviews = cohort.filter((item) => ["interview", "offer"].includes(item.status)).length;

    return {
      ...resume,
      applications: cohort.length,
      positive,
      interviews,
      responseRate: cohort.length ? Math.round((positive / cohort.length) * 100) : null,
      interviewRate: cohort.length ? Math.round((interviews / cohort.length) * 100) : null,
    };
  });
}

export function groupApplications(
  applications: JobApplication[],
  selector: (item: JobApplication) => string,
) {
  const groups = new Map<string, { total: number; positive: number }>();

  applications.forEach((item) => {
    const key = selector(item) || "Unknown";
    const current = groups.get(key) ?? { total: 0, positive: 0 };
    current.total += 1;
    if (["recruiter_screen", "interview", "offer"].includes(item.status)) current.positive += 1;
    groups.set(key, current);
  });

  return Array.from(groups, ([label, values]) => ({
    label,
    ...values,
    rate: values.total ? Math.round((values.positive / values.total) * 100) : 0,
  })).sort((a, b) => b.total - a.total);
}
