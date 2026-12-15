export const MCP_SCOPES = {
  READ: "huntmode.read",
  RESUMES_READ: "huntmode.resumes.read",
} as const;

export const MCP_SUPPORTED_SCOPES: string[] = [
  MCP_SCOPES.READ,
  MCP_SCOPES.RESUMES_READ,
];

export const MCP_DEFAULT_PAGE_SIZE = 20;
export const MCP_MAX_PAGE_SIZE = 50;
export const MCP_MAX_RESPONSE_BYTES = 512_000;
export const MCP_MAX_JOB_DESCRIPTION_CHARS = 50_000;
export const MCP_MAX_DOCUMENT_CHARS = 100_000;
export const MCP_REQUEST_TIMEOUT_MS = 25_000;
export const MCP_RATE_LIMIT_PER_MINUTE = 60;

export const MCP_TOOL_NAMES = [
  "getCapabilities",
  "searchApplications",
  "getApplication",
  "getDashboard",
  "listResumes",
  "getResume",
  "getApplicationDocuments",
  "getInterviewPrep",
  "listMoments",
  "getGoals",
] as const;