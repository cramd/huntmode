import { afterEach, describe, expect, it } from "vitest";
import {
  issuerMatchesConfigured,
  validateIntrospectedClaims,
} from "@/lib/mcp/auth/validate-claims";

const envBackup = { ...process.env };

afterEach(() => {
  process.env = { ...envBackup };
});

describe("validateIntrospectedClaims", () => {
  it("rejects incorrect audience", () => {
    process.env.MCP_RESOURCE_URL = "https://www.huntmode.ca/api/mcp";
    process.env.STYTCH_PROJECT_DOMAIN = "https://project.customers.stytch.com";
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
    process.env.STYTCH_PROJECT_DOMAIN = "https://project.customers.stytch.com";
    const result = validateIntrospectedClaims({
      audience: "https://www.huntmode.ca/api/mcp",
      issuer: "https://project.customers.stytch.com",
      scope: "openid email",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("scope");
  });

  it("rejects issuer prefix attack when domain configured", () => {
    process.env.MCP_RESOURCE_URL = "https://www.huntmode.ca/api/mcp";
    process.env.STYTCH_PROJECT_DOMAIN = "https://real.stytch.com";
    const result = validateIntrospectedClaims({
      audience: "https://www.huntmode.ca/api/mcp",
      issuer: "https://real.stytch.com.evil.example",
      scope: "huntmode.read",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("issuer");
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

  it("rejects missing issuer claim", () => {
    process.env.MCP_RESOURCE_URL = "https://www.huntmode.ca/api/mcp";
    process.env.STYTCH_PROJECT_DOMAIN = "https://real.stytch.com";
    const result = validateIntrospectedClaims({
      audience: "https://www.huntmode.ca/api/mcp",
      scope: "huntmode.read",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("issuer");
  });

  it("rejects when expected issuer is not configured", () => {
    process.env.MCP_RESOURCE_URL = "https://www.huntmode.ca/api/mcp";
    delete process.env.STYTCH_PROJECT_DOMAIN;
    delete process.env.STYTCH_OAUTH_ISSUER;
    const result = validateIntrospectedClaims({
      audience: "https://www.huntmode.ca/api/mcp",
      issuer: "https://real.stytch.com",
      scope: "huntmode.read",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("issuer");
    expect(issuerMatchesConfigured("https://real.stytch.com")).toBe(false);
  });

  it("accepts valid claims", () => {
    process.env.MCP_RESOURCE_URL = "https://www.huntmode.ca/api/mcp";
    process.env.STYTCH_PROJECT_DOMAIN = "https://project.customers.stytch.com";
    const result = validateIntrospectedClaims({
      audience: "https://www.huntmode.ca/api/mcp",
      issuer: "https://project.customers.stytch.com",
      scope: "huntmode.read huntmode.resumes.read",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.scopes).toContain("huntmode.read");
    }
  });
});