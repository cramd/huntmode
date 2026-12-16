import { afterEach, describe, expect, it } from "vitest";
import { getStytchOAuthIssuer } from "@/lib/mcp/config";

const envBackup = { ...process.env };

afterEach(() => {
  process.env = { ...envBackup };
});

describe("Stytch OIDC discovery issuer", () => {
  it.skipIf(!process.env.STYTCH_PROJECT_DOMAIN)(
    "matches OAuth discovery metadata issuer",
    async () => {
      const expectedIssuer = getStytchOAuthIssuer();
      expect(expectedIssuer).toBeTruthy();
      const response = await fetch(
        `${expectedIssuer}/.well-known/openid-configuration`
      );
      expect(response.ok).toBe(true);
      const metadata = (await response.json()) as { issuer?: string };
      expect(metadata.issuer).toBe(expectedIssuer);
    }
  );
});