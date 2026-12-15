import { afterEach, describe, expect, it, vi } from "vitest";
import { evaluateAttestationRequest } from "@/lib/mcp/attestation-policy";

vi.mock("@/lib/mcp/access", () => ({
  isHuntModeAccessApproved: vi.fn(async (uid: string) => uid === "synthetic-approved"),
}));

const envBackup = { ...process.env };

afterEach(() => {
  process.env = { ...envBackup };
  vi.clearAllMocks();
});

describe("evaluateAttestationRequest", () => {
  it("denies when MCP disabled", async () => {
    const d = await evaluateAttestationRequest({
      mcpEnabled: false,
      authenticated: true,
      uid: "synthetic-approved",
      email: "a@example.com",
    });
    expect(d).toEqual({ allowed: false, status: 503, error: "mcp_disabled" });
  });

  it("requires Firebase authentication", async () => {
    const d = await evaluateAttestationRequest({
      mcpEnabled: true,
      authenticated: false,
    });
    expect(d).toEqual({ allowed: false, status: 401, error: "unauthorized" });
  });

  it("denies empty allowlist", async () => {
    delete process.env.MCP_ALLOWED_UIDS;
    delete process.env.MCP_ALLOWED_EMAILS;
    const d = await evaluateAttestationRequest({
      mcpEnabled: true,
      authenticated: true,
      uid: "synthetic-approved",
      email: "a@example.com",
    });
    expect(d).toEqual({
      allowed: false,
      status: 403,
      error: "mcp_not_allowlisted",
    });
  });

  it("allows authenticated approved allowlisted user", async () => {
    process.env.MCP_ALLOWED_UIDS = "synthetic-approved";
    const d = await evaluateAttestationRequest({
      mcpEnabled: true,
      authenticated: true,
      uid: "synthetic-approved",
      email: "a@example.com",
    });
    expect(d).toEqual({ allowed: true });
  });
});