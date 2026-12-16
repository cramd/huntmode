import { getMcpResourceUrl, getStytchOAuthIssuer } from "@/lib/mcp/config";
import { parseScopeList } from "@/lib/mcp/auth/scopes";

export type IntrospectedClaimsLike = {
  audience: string | string[];
  issuer?: string;
  scope: string;
};

function normalizeResourceId(value: string): string {
  const withoutFragment = value.split("#")[0];
  return withoutFragment.replace(/\/$/, "");
}

export function audienceMatchesResource(audience: string | string[]): boolean {
  const expected = normalizeResourceId(getMcpResourceUrl());
  const list = Array.isArray(audience) ? audience : [audience];
  return list.some((a) => normalizeResourceId(a) === expected);
}

export function issuerMatchesConfigured(issuer: string | undefined): boolean {
  const expectedIssuer = getStytchOAuthIssuer();
  if (!expectedIssuer) return false;
  if (!issuer) return false;
  return issuer.replace(/\/$/, "") === expectedIssuer;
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