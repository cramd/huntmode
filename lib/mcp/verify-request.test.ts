import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyMcpBearerToken } from "@/lib/mcp/verify-request";

vi.mock("@/lib/mcp/config", () => ({
  isMcpEnabled: vi.fn(),
}));

vi.mock("@/lib/mcp/auth/stytch-adapter", () => ({
  stytchAuthPort: {
    verifyAccessToken: vi.fn(),
  },
}));

vi.mock("@/lib/mcp/rate-limit", () => ({
  checkMcpRateLimit: vi.fn(async () => true),
}));

import { isMcpEnabled } from "@/lib/mcp/config";
import { stytchAuthPort } from "@/lib/mcp/auth/stytch-adapter";

afterEach(() => {
  vi.clearAllMocks();
});

describe("verifyMcpBearerToken", () => {
  it("fails closed when MCP disabled", async () => {
    vi.mocked(isMcpEnabled).mockReturnValue(false);
    const auth = await verifyMcpBearerToken(
      new Request("http://localhost/api/mcp"),
      "token"
    );
    expect(auth).toBeUndefined();
    expect(stytchAuthPort.verifyAccessToken).not.toHaveBeenCalled();
  });

  it("returns auth when token verifies", async () => {
    vi.mocked(isMcpEnabled).mockReturnValue(true);
    vi.mocked(stytchAuthPort.verifyAccessToken).mockResolvedValue({
      rawToken: "token",
      firebaseUid: "synthetic-user-a",
      scopes: ["huntmode.read"],
      expiresAt: 9999999999,
    });
    const auth = await verifyMcpBearerToken(
      new Request("http://localhost/api/mcp"),
      "token"
    );
    expect(auth?.extra).toMatchObject({ firebaseUid: "synthetic-user-a" });
  });
});