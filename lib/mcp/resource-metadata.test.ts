import { afterEach, describe, expect, it } from "vitest";
import { generateProtectedResourceMetadata } from "mcp-handler";
import {
  getMcpProtectedResourceMetadataUrl,
  getMcpResourceUrl,
  getStytchAuthorizationServerUrl,
} from "@/lib/mcp/config";

const envBackup = { ...process.env };

afterEach(() => {
  process.env = { ...envBackup };
});

describe("OAuth protected resource metadata", () => {
  it("advertises the same resource identifier used for token audience checks", () => {
    process.env.MCP_RESOURCE_URL = "https://www.huntmode.ca/api/mcp";
    process.env.STYTCH_PROJECT_DOMAIN = "https://project.customers.stytch.dev";
    const authServer = getStytchAuthorizationServerUrl();
    const metadata = generateProtectedResourceMetadata({
      authServerUrls: authServer ? [authServer] : [],
      resourceUrl: getMcpResourceUrl(),
    });
    expect(metadata.resource).toBe("https://www.huntmode.ca/api/mcp");
    expect(getMcpProtectedResourceMetadataUrl()).toBe(
      "https://www.huntmode.ca/.well-known/oauth-protected-resource"
    );
  });
});