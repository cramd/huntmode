import { getMcpResourceUrl, getStytchProjectDomain } from "@/lib/mcp/config";
import { parseScopeList } from "@/lib/mcp/auth/scopes";

export type IntrospectedClaimsLike = {
  audience: string | string[];
  issuer?: string;
  scope: string;
};

export function audienceMatchesResource(audience: string | string[]): boolean {
  const expected = getMcpResourceUrl();
  const list = Array.isArray(audience) ? audience : [audience];
  return list.some((a) => a === expected || a === getMcpResourceUrl());
}

export function issuerMatchesConfigured(issuer: string | undefined): boolean {
  const expectedIssuer = getStytchProjectDomain();
  if (!expectedIssuer) return true;
  if (!issuer) return false;
  return issuer.startsWith(expectedIssuer);
}

export function validateIntrospectedClaims(
  claims: IntrospectedClaimsLike
): { ok: true; scopes: string[] } | { ok: false; reason: string } {
  if (!audienceMatchesResource(claims.audience)) {
    return { ok: false, reason: "audience" };
  }
  if (!issuerMatchesConfigured(claims.issuer)) {
    return { ok: false, reason: "issuer" };
  }
  const scopes = parseScopeList(claims.scope);
  if (!scopes.includes("huntmode.read")) {
    return { ok: false, reason: "scope" };
  }
  return { ok: true, scopes };
}

export function resolveFirebaseUidFromCustomClaims(
  customClaims: Record<string, unknown>
): string | null {
  const fromClaims =
    (typeof customClaims.external_id === "string" && customClaims.external_id) ||
    (typeof customClaims.firebase_uid === "string" &&
      customClaims.firebase_uid);
  return fromClaims || null;
}