import { adminAuth } from "@/lib/firebase-admin";
import { isMcpUserAllowlisted } from "@/lib/mcp/auth/allowlist";
import type { AuthPort, VerifiedMcpToken } from "@/lib/mcp/auth/port";
import { isHuntModeAccessApproved } from "@/lib/mcp/access";
import { isMcpGrantRevoked } from "@/lib/mcp/grants";
import { getStytchAdminClient } from "@/lib/mcp/stytch-admin";
import {
  resolveFirebaseUidFromCustomClaims,
  validateIntrospectedClaims,
} from "@/lib/mcp/auth/validate-claims";

async function resolveFirebaseUid(
  stytchUserId: string,
  customClaims: Record<string, unknown>
): Promise<string | null> {
  const fromClaims = resolveFirebaseUidFromCustomClaims(customClaims);
  if (fromClaims) return fromClaims;
  try {
    const user = await getStytchAdminClient().users.get({ user_id: stytchUserId });
    if (user.external_id) return user.external_id;
  } catch {
    return null;
  }
  return null;
}

export const stytchAuthPort: AuthPort = {
  async verifyAccessToken(bearerToken: string): Promise<VerifiedMcpToken | null> {
    try {
      const claims = await getStytchAdminClient().idp.introspectTokenLocal(
        bearerToken
      );
      const validation = validateIntrospectedClaims({
        audience: claims.audience,
        issuer: claims.issuer,
        scope: claims.scope,
      });
      if (!validation.ok) return null;
      const scopes = validation.scopes;
      const firebaseUid = await resolveFirebaseUid(
        claims.subject,
        claims.custom_claims ?? {}
      );
      if (!firebaseUid) return null;
      const firebaseUser = await adminAuth.getUser(firebaseUid);
      const email = firebaseUser.email;
      if (!(await isHuntModeAccessApproved(firebaseUid))) return null;
      if (!isMcpUserAllowlisted(firebaseUid, email ?? undefined)) return null;
      const clientId =
        (typeof claims.custom_claims?.client_id === "string" &&
          claims.custom_claims.client_id) ||
        (typeof claims.custom_claims?.azp === "string" &&
          claims.custom_claims.azp) ||
        undefined;
      if (clientId && (await isMcpGrantRevoked(firebaseUid, clientId))) {
        return null;
      }
      return {
        rawToken: bearerToken,
        firebaseUid,
        scopes,
        expiresAt: claims.expires_at,
        stytchUserId: claims.subject,
      };
    } catch {
      return null;
    }
  },
};