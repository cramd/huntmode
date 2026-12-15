import { createHash } from "node:crypto";

export function hashUidForLog(uid: string): string {
  return createHash("sha256").update(uid).digest("hex").slice(0, 12);
}

export function logMcpEvent(event: {
  requestId?: string;
  tool?: string;
  uid?: string;
  durationMs?: number;
  resultBytes?: number;
  error?: string;
}): void {
  const payload = {
    type: "mcp",
    requestId: event.requestId,
    tool: event.tool,
    uidHash: event.uid ? hashUidForLog(event.uid) : undefined,
    durationMs: event.durationMs,
    resultBytes: event.resultBytes,
    error: event.error,
  };
  console.info(JSON.stringify(payload));
}