import { afterEach, describe, expect, it } from "vitest";
import { validateIntrospectedClaims } from "@/lib/mcp/auth/validate-claims";

const envBackup = { ...process.env };

afterEach(() => {
  process.env = { ...envBackup };
});

describe("validateIntrospectedClaims", () => {
  it("rejects incorrect audience", () => {
    process.env.MCP_RESOURCE_URL = "https://www.huntmode.ca/api/mcp";
    const result = validateIntrospectedClaims({
      audience: "https://evil.example/api/mcp",
      issuer: "https://project.customers.stytch.com",
      scope: "huntmode.read",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("audience");
  });

  it("rejects insufficient scopes", () => {
    process.env.MCP_RESOURCE_URL = "https://www.huntmode.ca/api/mcp";
    const result = validateIntrospectedClaims({
      audience: "https://www.huntmode.ca/api/mcp",
      scope: "openid email",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("scope");
  });

  it("rejects issuer mismatch when domain configured", () => {
    process.env.MCP_RESOURCE_URL = "https://www.huntmode.ca/api/mcp";
    process.env.STYTCH_PROJECT_DOMAIN = "https://real.stytch.com";
    const result = validateIntrospectedClaims({
      audience: "https://www.huntmode.ca/api/mcp",
      issuer: "https://other.stytch.com",
      scope: "huntmode.read",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("issuer");
  });

  it("accepts valid claims", () => {
    process.env.MCP_RESOURCE_URL = "https://www.huntmode.ca/api/mcp";
    const result = validateIntrospectedClaims({
      audience: "https://www.huntmode.ca/api/mcp",
      scope: "huntmode.read huntmode.resumes.read",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.scopes).toContain("huntmode.read");
    }
  });
});