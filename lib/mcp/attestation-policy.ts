import { isMcpEnabled } from "@/lib/mcp/config";
import { isHuntModeAccessApproved } from "@/lib/mcp/access";
import { isMcpUserAllowlisted } from "@/lib/mcp/auth/allowlist";

export type AttestationDecision =
  | { allowed: true }
  | { allowed: false; status: 503 | 401 | 403; error: string };

export async function evaluateAttestationRequest(input: {
  mcpEnabled: boolean;
  authenticated: boolean;
  uid?: string;
  email?: string;
}): Promise<AttestationDecision> {
  if (!input.mcpEnabled) {
    return { allowed: false, status: 503, error: "mcp_disabled" };
  }
  if (!input.authenticated || !input.uid) {
    return { allowed: false, status: 401, error: "unauthorized" };
  }
  if (!input.email) {
    return { allowed: false, status: 403, error: "email_required" };
  }
  if (!(await isHuntModeAccessApproved(input.uid))) {
    return { allowed: false, status: 403, error: "access_not_approved" };
  }
  if (!isMcpUserAllowlisted(input.uid, input.email)) {
    return { allowed: false, status: 403, error: "mcp_not_allowlisted" };
  }
  return { allowed: true };
}

export function isMcpFeatureEnabled(): boolean {
  return isMcpEnabled();
}