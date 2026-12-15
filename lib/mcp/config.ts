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

export function getStytchAuthorizationServerUrl(): string | undefined {
  return getStytchProjectDomain();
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