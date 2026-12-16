function parseUidList(raw: string | undefined): Set<string> {
  if (!raw?.trim()) return new Set();
  return new Set(
    raw
      .split(/[,;\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
  );
}

function parseEmailList(raw: string | undefined): Set<string> {
  if (!raw?.trim()) return new Set();
  return new Set(
    raw
      .split(/[,;\s]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function isUidAllowlisted(uid: string): boolean {
  const list = parseUidList(process.env.MCP_ALLOWED_UIDS);
  if (list.size === 0) return false;
  return list.has(uid);
}

export function isEmailAllowlisted(email: string | undefined): boolean {
  if (!email) return false;
  const list = parseEmailList(process.env.MCP_ALLOWED_EMAILS);
  if (list.size === 0) return false;
  return list.has(email.trim().toLowerCase());
}

export function isMcpUserAllowlisted(uid: string, email: string | undefined): boolean {
  if (isUidAllowlisted(uid)) return true;
  return isEmailAllowlisted(email);
}