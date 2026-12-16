import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { introspectTokenLocal, usersGet, getUser, isMcpGrantRevoked } = vi.hoisted(
  () => ({
    introspectTokenLocal: vi.fn(),
    usersGet: vi.fn(),
    getUser: vi.fn(),
    isMcpGrantRevoked: vi.fn(async () => false),
  })
);

vi.mock("@/lib/mcp/stytch-admin", () => ({
  getStytchAdminClient: () => ({
    idp: { introspectTokenLocal },
    users: { get: usersGet },
  }),
}));

vi.mock("@/lib/firebase-admin", () => ({
  adminAuth: { getUser },
}));

vi.mock("@/lib/mcp/access", () => ({
  isHuntModeAccessApproved: vi.fn(async () => true),
}));

vi.mock("@/lib/mcp/grants", () => ({
  isMcpGrantRevoked,
}));

import { stytchAuthPort } from "@/lib/mcp/auth/stytch-adapter";

const envBackup = { ...process.env };

beforeEach(() => {
  process.env.MCP_RESOURCE_URL = "https://www.huntmode.ca/api/mcp";
  process.env.STYTCH_PROJECT_DOMAIN = "https://project.customers.stytch.com";
  process.env.MCP_ALLOWED_UIDS = "synthetic-user-a";
  introspectTokenLocal.mockReset();
  usersGet.mockReset();
  getUser.mockReset();
  getUser.mockResolvedValue({ email: "a@example.com" });
  isMcpGrantRevoked.mockResolvedValue(false);
});

afterEach(() => {
  process.env = { ...envBackup };
});

function baseClaims(overrides: Record<string, unknown> = {}) {
  return {
    audience: "https://www.huntmode.ca/api/mcp",
    issuer: "https://project.customers.stytch.com",
    scope: "huntmode.read",
    subject: "stytch-user-1",
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    custom_claims: { external_id: "synthetic-user-a" },
    ...overrides,
  };
}

describe("stytchAuthPort.verifyAccessToken", () => {
  it("denies cross-account token mapping (user B token, allowlist A only)", async () => {
    introspectTokenLocal.mockResolvedValue(
      baseClaims({
        custom_claims: { external_id: "synthetic-user-b" },
      })
    );
    getUser.mockResolvedValue({ email: "b@example.com" });
    const result = await stytchAuthPort.verifyAccessToken("tok");
    expect(result).toBeNull();
  });

  it("denies invalid/expired introspection", async () => {
    introspectTokenLocal.mockRejectedValue(new Error("invalid_token"));
    const result = await stytchAuthPort.verifyAccessToken("bad");
    expect(result).toBeNull();
  });

  it("denies wrong audience", async () => {
    introspectTokenLocal.mockResolvedValue(
      baseClaims({ audience: "https://other.app/mcp" })
    );
    const result = await stytchAuthPort.verifyAccessToken("tok");
    expect(result).toBeNull();
  });

  it("denies insufficient scope", async () => {
    introspectTokenLocal.mockResolvedValue(
      baseClaims({ scope: "openid" })
    );
    const result = await stytchAuthPort.verifyAccessToken("tok");
    expect(result).toBeNull();
  });

  it("denies revoked connected app", async () => {
    isMcpGrantRevoked.mockResolvedValueOnce(true);
    introspectTokenLocal.mockResolvedValue(
      baseClaims({
        custom_claims: {
          external_id: "synthetic-user-a",
          client_id: "chatgpt-client",
        },
      })
    );
    const result = await stytchAuthPort.verifyAccessToken("tok");
    expect(result).toBeNull();
  });

  it("allows synthetic user A when mapped and allowlisted", async () => {
    introspectTokenLocal.mockResolvedValue(baseClaims());
    const result = await stytchAuthPort.verifyAccessToken("tok");
    expect(result?.firebaseUid).toBe("synthetic-user-a");
  });

  it("denies when allowlist empty", async () => {
    delete process.env.MCP_ALLOWED_UIDS;
    delete process.env.MCP_ALLOWED_EMAILS;
    introspectTokenLocal.mockResolvedValue(baseClaims());
    const result = await stytchAuthPort.verifyAccessToken("tok");
    expect(result).toBeNull();
  });
});