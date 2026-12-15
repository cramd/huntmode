import type { AuthInfo } from "@modelcontextprotocol/server";
import { isMcpEnabled } from "@/lib/mcp/config";
import { stytchAuthPort } from "@/lib/mcp/auth/stytch-adapter";
import { checkMcpRateLimit } from "@/lib/mcp/rate-limit";

export async function verifyMcpBearerToken(
  _req: Request,
  bearerToken?: string
): Promise<AuthInfo | undefined> {
  if (!isMcpEnabled()) {
    return undefined;
  }
  if (!bearerToken) return undefined;
  const verified = await stytchAuthPort.verifyAccessToken(bearerToken);
  if (!verified) return undefined;
  const allowed = await checkMcpRateLimit(verified.firebaseUid);
  if (!allowed) return undefined;
  return {
    token: verified.rawToken,
    scopes: verified.scopes,
    clientId: verified.stytchUserId ?? verified.firebaseUid,
    expiresAt: verified.expiresAt,
    extra: {
      firebaseUid: verified.firebaseUid,
      scopes: verified.scopes,
      tokenId: verified.tokenId,
    },
  };
}