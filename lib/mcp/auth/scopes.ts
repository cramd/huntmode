import type { AuthInfo } from "@modelcontextprotocol/server";

export function parseScopeList(scope: string | string[] | undefined): string[] {
  if (!scope) return [];
  if (Array.isArray(scope)) return scope.filter(Boolean);
  return scope.split(/\s+/).filter(Boolean);
}

export function authInfoHasScope(
  authInfo: AuthInfo | undefined,
  scope: string
): boolean {
  if (!authInfo) return false;
  const fromInfo = parseScopeList(authInfo.scopes as string | string[] | undefined);
  const extra = authInfo.extra as { scopes?: string[] } | undefined;
  const merged = [...fromInfo, ...(extra?.scopes ?? [])];
  return merged.includes(scope);
}