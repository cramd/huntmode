import type {
  Application,
  ApplicationMilestone,
  FitScore,
  InterviewPrepData,
  MasterResume,
} from "@/lib/types";
import type { MomentListItem } from "@/lib/milestones";
import {
  MCP_MAX_DOCUMENT_CHARS,
  MCP_MAX_JOB_DESCRIPTION_CHARS,
} from "@/lib/mcp/constants";
import {
  findMatchingApplication,
  normalizeJobUrl,
} from "@/lib/application-dedupe";

function truncateText(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}…`;
}

export function applicationSummary(app: Application, duplicateOfId?: string) {
  return {
    id: app.id,
    company: app.company,
    role: app.role,
    status: app.status,
    jobUrl: app.jobUrl || null,
    normalizedJobUrl: app.jobUrl ? normalizeJobUrl(app.jobUrl) : null,
    appliedAt: app.appliedAt,
    createdAt: app.createdAt,
    updatedAt: app.updatedAt,
    duplicateOfApplicationId: duplicateOfId ?? null,
  };
}

export function applicationDetail(app: Application) {
  const milestones = (app.milestones ?? []).map((m: ApplicationMilestone) => ({
    stage: m.stage,
    at: m.at,
  }));
  const fit = fitScorePublic(app.fitScore);
  return {
    id: app.id,
    company: app.company,
    role: app.role,
    status: app.status,
    jobUrl: app.jobUrl || null,
    jobDescription: truncateText(app.jobDescription || "", MCP_MAX_JOB_DESCRIPTION_CHARS),
    appliedAt: app.appliedAt,
    createdAt: app.createdAt,
    updatedAt: app.updatedAt,
    location: app.location ?? null,
    remote: app.remote ?? null,
    salaryRange: app.salaryRange ?? null,
    resumeUsedId: app.resumeUsed,
    fit,
    documents: {
      hasTailoredResume: Boolean(app.generatedCV?.trim()),
      hasCoverLetter: Boolean(app.generatedCoverLetter?.trim()),
    },
    interviewPrep: {
      hasPrep: Boolean(
        (app.interviewPrep?.sections?.length ?? 0) > 0 ||
          (app.interviewPrep?.likelyQuestions?.length ?? 0) > 0
      ),
      sectionCount: app.interviewPrep?.sections?.length ?? 0,
    },
    milestones,
  };
}

function fitScorePublic(fit: FitScore | undefined) {
  if (!fit) return null;
  return {
    overall: fit.overall,
    breakdown: fit.breakdown,
    strengths: fit.strengths,
    gaps: fit.gaps,
    generatedAt: fit.generatedAt,
  };
}

export function resumeMetadata(resume: MasterResume) {
  return {
    id: resume.id,
    name: resume.name,
    category: resume.category ?? "general",
    updatedAt: resume.updatedAt,
    createdAt: resume.createdAt,
  };
}

export function resumeDetail(resume: MasterResume) {
  return {
    id: resume.id,
    name: resume.name,
    category: resume.category ?? "general",
    sections: resume.sections,
    updatedAt: resume.updatedAt,
  };
}

export function applicationDocuments(app: Application) {
  return {
    applicationId: app.id,
    tailoredResume: truncateText(app.generatedCV || "", MCP_MAX_DOCUMENT_CHARS),
    coverLetter: truncateText(
      app.generatedCoverLetter || "",
      MCP_MAX_DOCUMENT_CHARS
    ),
    resumeUsedId: app.resumeUsed,
  };
}

export function interviewPrepPublic(prep: InterviewPrepData | undefined) {
  if (!prep) return { sections: [], likelyQuestions: [] as string[] };
  return {
    sections: (prep.sections ?? []).map((s) => ({
      id: s.id,
      title: s.title,
      keywords: s.keywords,
      script: truncateText(s.script || "", MCP_MAX_DOCUMENT_CHARS),
      completed: s.completed,
      order: s.order,
    })),
    likelyQuestions: prep.likelyQuestions ?? [],
    likelyQuestionsGeneratedAt: prep.likelyQuestionsGeneratedAt ?? null,
  };
}

export function momentForMcp(moment: MomentListItem) {
  return {
    applicationId: moment.applicationId,
    company: moment.company,
    role: moment.role,
    stage: moment.stage,
    at: moment.at,
    legacy: moment.legacy ?? false,
  };
}

export function findDuplicateForApplications(
  apps: Application[],
  candidate: { company?: string; role?: string; url?: string }
): Application | undefined {
  return findMatchingApplication(apps, candidate);
}