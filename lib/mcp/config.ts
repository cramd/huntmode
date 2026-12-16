import { SITE_URL } from "@/lib/site";

export const MCP_INTEGRATION_VERSION = "1.0.0";

export function isMcpEnabled(): boolean {
  return process.env.MCP_ENABLED === "true";
}

export function getMcpResourceUrl(): string {
  return (
    process.env.MCP_RESOURCE_URL?.trim() ||
    `${SITE_URL.replace(/\/$/, "")}/api/mcp`
  );
}

export function getStytchProjectDomain(): string | undefined {
  const domain = process.env.STYTCH_PROJECT_DOMAIN?.trim();
  if (!domain) return undefined;
  return domain.replace(/\/$/, "");
}

/**
 * OAuth authorization server issuer (RFC 8414 / OIDC discovery `issuer` claim).
 * Must exactly match `/.well-known/openid-configuration` `issuer` — typically
 * the same value as {@link getStytchProjectDomain}.
 */
export function getStytchOAuthIssuer(): string | undefined {
  const explicit = process.env.STYTCH_OAUTH_ISSUER?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  return getStytchProjectDomain();
}

export function getStytchAuthorizationServerUrl(): string | undefined {
  return getStytchProjectDomain();
}

/** RFC 9728 metadata document URL (hosted at site origin, not under `/api/mcp`). */
export function getMcpProtectedResourceMetadataUrl(): string {
  const origin = new URL(SITE_URL).origin;
  return `${origin}/.well-known/oauth-protected-resource`;
}

export function getAttestationIssuer(): string {
  return (
    process.env.MCP_ATTESTATION_ISSUER?.trim() ||
    `${SITE_URL.replace(/\/$/, "")}/mcp-attestation`
  );
}

export function getAttestationAudience(): string {
  return process.env.MCP_ATTESTATION_AUDIENCE?.trim() || "stytch-connected-apps";
}