import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { MCP_INTEGRATION_VERSION } from "@/lib/mcp/config";
import {
  MCP_DEFAULT_PAGE_SIZE,
  MCP_MAX_PAGE_SIZE,
  MCP_SCOPES,
  MCP_SUPPORTED_SCOPES,
  MCP_TOOL_NAMES,
} from "@/lib/mcp/constants";
import {
  adminGetActivityLogs,
  adminGetApplication,
  adminGetApplications,
  adminGetGoals,
  adminGetMasterResume,
  adminGetMasterResumes,
} from "@/lib/mcp/data";
import {
  applicationDetail,
  applicationDocuments,
  applicationSummary,
  findDuplicateForApplications,
  interviewPrepPublic,
  momentForMcp,
  resumeDetail,
  resumeMetadata,
} from "@/lib/mcp/serialize";
import {
  buildProgressFacts,
  computeJourneyStats,
  listMoments,
} from "@/lib/milestones";
import { normalizeCompanyRole, normalizeJobUrl } from "@/lib/application-dedupe";
import {
  clampPageSize,
  enforceMaxBytes,
  getFirebaseUidFromAuth,
  requireReadScope,
  requireResumeScope,
  toolTextJson,
} from "@/lib/mcp/tools/helpers";
import { parseScopeList } from "@/lib/mcp/auth/scopes";

const readOnly = { readOnlyHint: true } as const;

function matchesKeywords(app: { company: string; role: string; jobDescription: string }, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const hay = `${app.company} ${app.role} ${app.jobDescription}`.toLowerCase();
  return hay.includes(needle);
}

export function registerHuntModeMcpTools(server: McpServer): void {
  server.registerTool(
    "getCapabilities",
    {
      description:
        "Integration version, available read-only tools, supported scopes, and pagination limits.",
      inputSchema: z.object({}),
      annotations: readOnly,
    },
    async (_args, ctx) => {
      requireReadScope(ctx.http?.authInfo);
      const scopes = parseScopeList(
        ctx.http?.authInfo?.scopes as string | string[] | undefined
      );
      const extra = ctx.http?.authInfo?.extra as { scopes?: string[] } | undefined;
      const granted = [...new Set([...scopes, ...(extra?.scopes ?? [])])];
      return toolTextJson(
        enforceMaxBytes({
          integrationVersion: MCP_INTEGRATION_VERSION,
          readOnly: true,
          tools: [...MCP_TOOL_NAMES],
          scopesGranted: granted,
          scopesSupported: MCP_SUPPORTED_SCOPES,
          pagination: {
            defaultLimit: MCP_DEFAULT_PAGE_SIZE,
            maxLimit: MCP_MAX_PAGE_SIZE,
          },
        })
      );
    }
  );

  server.registerTool(
    "searchApplications",
    {
      description:
        "Search and filter applications by company, title, URL, status, dates, or keywords. Returns concise summaries.",
      inputSchema: z.object({
        company: z.string().optional(),
        jobTitle: z.string().optional(),
        jobUrl: z.string().optional(),
        status: z.string().optional(),
        keywords: z.string().optional(),
        appliedAfter: z.string().optional(),
        appliedBefore: z.string().optional(),
        limit: z.number().int().min(1).max(50).optional(),
        offset: z.number().int().min(0).optional(),
      }),
      annotations: readOnly,
    },
    async (args, ctx) => {
      requireReadScope(ctx.http?.authInfo);
      const uid = getFirebaseUidFromAuth(ctx.http?.authInfo);
      const apps = await adminGetApplications(uid);
      const normalizedUrl = args.jobUrl ? normalizeJobUrl(args.jobUrl) : "";
      const companyNorm = args.company ? normalizeCompanyRole(args.company) : "";
      const titleNorm = args.jobTitle ? normalizeCompanyRole(args.jobTitle) : "";
      let filtered = apps.filter((app) => {
        if (companyNorm && normalizeCompanyRole(app.company) !== companyNorm) {
          if (!normalizeCompanyRole(app.company).includes(companyNorm)) return false;
        }
        if (titleNorm && normalizeCompanyRole(app.role) !== titleNorm) {
          if (!normalizeCompanyRole(app.role).includes(titleNorm)) return false;
        }
        if (normalizedUrl && normalizeJobUrl(app.jobUrl || "") !== normalizedUrl) {
          return false;
        }
        if (args.status && app.status !== args.status) return false;
        if (args.keywords && !matchesKeywords(app, args.keywords)) return false;
        if (args.appliedAfter && app.appliedAt && app.appliedAt < args.appliedAfter) {
          return false;
        }
        if (args.appliedBefore && app.appliedAt && app.appliedAt > args.appliedBefore) {
          return false;
        }
        return true;
      });
      const total = filtered.length;
      const limit = clampPageSize(args.limit);
      const offset = args.offset ?? 0;
      filtered = filtered.slice(offset, offset + limit);
      const summaries = filtered.map((app) => {
        const dup = findDuplicateForApplications(apps, {
          company: app.company,
          role: app.role,
          url: app.jobUrl,
        });
        const duplicateOfId =
          dup && dup.id !== app.id ? dup.id : undefined;
        return applicationSummary(app, duplicateOfId);
      });
      return toolTextJson(
        enforceMaxBytes({ total, offset, limit, applications: summaries })
      );
    }
  );

  server.registerTool(
    "getApplication",
    {
      description: "Retrieve one application by id with approved fields only.",
      inputSchema: z.object({
        applicationId: z.string().min(1),
      }),
      annotations: readOnly,
    },
    async ({ applicationId }, ctx) => {
      requireReadScope(ctx.http?.authInfo);
      const uid = getFirebaseUidFromAuth(ctx.http?.authInfo);
      const app = await adminGetApplication(uid, applicationId);
      if (!app) {
        return toolTextJson({ error: "not_found" });
      }
      return toolTextJson(enforceMaxBytes(applicationDetail(app)));
    }
  );

  server.registerTool(
    "getDashboard",
    {
      description:
        "Job search statistics, recent progress, pipeline counts, and follow-up suggestions.",
      inputSchema: z.object({}),
      annotations: readOnly,
    },
    async (_args, ctx) => {
      requireReadScope(ctx.http?.authInfo);
      const uid = getFirebaseUidFromAuth(ctx.http?.authInfo);
      const apps = await adminGetApplications(uid);
      const stats = computeJourneyStats(apps);
      const facts = buildProgressFacts(apps);
      const statusCounts: Record<string, number> = {};
      for (const app of apps) {
        statusCounts[app.status] = (statusCounts[app.status] ?? 0) + 1;
      }
      const staleMs = 7 * 24 * 60 * 60 * 1000;
      const now = Date.now();
      const followUps = apps
        .filter((a) => a.status === "applied" || a.status === "interview")
        .filter((a) => now - Date.parse(a.updatedAt || "0") > staleMs)
        .slice(0, 10)
        .map((a) => ({
          applicationId: a.id,
          company: a.company,
          role: a.role,
          status: a.status,
          updatedAt: a.updatedAt,
          reason: "No update in the last 7 days",
        }));
      return toolTextJson(
        enforceMaxBytes({
          journey: stats,
          progressFacts: facts,
          statusCounts,
          followUpSuggestions: followUps,
        })
      );
    }
  );

  server.registerTool(
    "listResumes",
    {
      description: "List master resume metadata (no full text).",
      inputSchema: z.object({}),
      annotations: readOnly,
    },
    async (_args, ctx) => {
      requireReadScope(ctx.http?.authInfo);
      const uid = getFirebaseUidFromAuth(ctx.http?.authInfo);
      const resumes = await adminGetMasterResumes(uid);
      return toolTextJson(
        enforceMaxBytes({ resumes: resumes.map(resumeMetadata) })
      );
    }
  );

  server.registerTool(
    "getResume",
    {
      description:
        "Retrieve one master resume with section content. Requires huntmode.resumes.read scope.",
      inputSchema: z.object({ resumeId: z.string().min(1) }),
      annotations: readOnly,
    },
    async ({ resumeId }, ctx) => {
      requireResumeScope(ctx.http?.authInfo);
      const uid = getFirebaseUidFromAuth(ctx.http?.authInfo);
      const resume = await adminGetMasterResume(uid, resumeId);
      if (!resume) return toolTextJson({ error: "not_found" });
      return toolTextJson(enforceMaxBytes(resumeDetail(resume)));
    }
  );

  server.registerTool(
    "getApplicationDocuments",
    {
      description:
        "Tailored resume and cover letter text for an application. Requires huntmode.resumes.read scope.",
      inputSchema: z.object({ applicationId: z.string().min(1) }),
      annotations: readOnly,
    },
    async ({ applicationId }, ctx) => {
      requireResumeScope(ctx.http?.authInfo);
      const uid = getFirebaseUidFromAuth(ctx.http?.authInfo);
      const app = await adminGetApplication(uid, applicationId);
      if (!app) return toolTextJson({ error: "not_found" });
      return toolTextJson(enforceMaxBytes(applicationDocuments(app)));
    }
  );

  server.registerTool(
    "getInterviewPrep",
    {
      description:
        "Interview prep sections and likely questions for an application (no chat transcripts).",
      inputSchema: z.object({ applicationId: z.string().min(1) }),
      annotations: readOnly,
    },
    async ({ applicationId }, ctx) => {
      requireReadScope(ctx.http?.authInfo);
      const uid = getFirebaseUidFromAuth(ctx.http?.authInfo);
      const app = await adminGetApplication(uid, applicationId);
      if (!app) return toolTextJson({ error: "not_found" });
      return toolTextJson(
        enforceMaxBytes({
          applicationId,
          company: app.company,
          role: app.role,
          prep: interviewPrepPublic(app.interviewPrep),
        })
      );
    }
  );

  server.registerTool(
    "listMoments",
    {
      description:
        "Recorded milestones and wins (excludes private reflection notes).",
      inputSchema: z.object({
        limit: z.number().int().min(1).max(50).optional(),
      }),
      annotations: readOnly,
    },
    async (args, ctx) => {
      requireReadScope(ctx.http?.authInfo);
      const uid = getFirebaseUidFromAuth(ctx.http?.authInfo);
      const apps = await adminGetApplications(uid);
      const moments = listMoments(apps)
        .map(momentForMcp)
        .slice(0, clampPageSize(args.limit));
      return toolTextJson(enforceMaxBytes({ moments }));
    }
  );

  server.registerTool(
    "getGoals",
    {
      description: "Current goals, completion progress, and recent activity snapshot.",
      inputSchema: z.object({}),
      annotations: readOnly,
    },
    async (_args, ctx) => {
      requireReadScope(ctx.http?.authInfo);
      const uid = getFirebaseUidFromAuth(ctx.http?.authInfo);
      const [goals, activity] = await Promise.all([
        adminGetGoals(uid),
        adminGetActivityLogs(uid),
      ]);
      return toolTextJson(
        enforceMaxBytes({
          goals: goals.map((g) => ({
            id: g.id,
            title: g.title,
            type: g.type,
            targetCount: g.targetCount,
            completedDates: g.completedDates,
            createdAt: g.createdAt,
          })),
          recentActivity: activity.slice(0, 14),
        })
      );
    }
  );
}