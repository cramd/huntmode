import type { AuthInfo } from "@modelcontextprotocol/server";
import { MCP_SCOPES } from "@/lib/mcp/constants";
import { authInfoHasScope } from "@/lib/mcp/auth/scopes";

export function getFirebaseUidFromAuth(authInfo: AuthInfo | undefined): string {
  const extra = authInfo?.extra as { firebaseUid?: string } | undefined;
  if (!extra?.firebaseUid) {
    throw new Error("unauthorized");
  }
  return extra.firebaseUid;
}

export function requireReadScope(authInfo: AuthInfo | undefined): void {
  if (!authInfoHasScope(authInfo, MCP_SCOPES.READ)) {
    throw new Error("missing_scope:huntmode.read");
  }
}

export function requireResumeScope(authInfo: AuthInfo | undefined): void {
  requireReadScope(authInfo);
  if (!authInfoHasScope(authInfo, MCP_SCOPES.RESUMES_READ)) {
    throw new Error("missing_scope:huntmode.resumes.read");
  }
}

export function toolTextJson(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

export function clampPageSize(limit: number | undefined): number {
  const n = limit ?? 20;
  return Math.min(Math.max(1, Math.floor(n)), 50);
}

export function enforceMaxBytes(payload: unknown): unknown {
  const text = JSON.stringify(payload);
  if (text.length > 512_000) {
    return { error: "response_too_large", maxBytes: 512_000 };
  }
  return payload;
}