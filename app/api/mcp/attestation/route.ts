import { NextRequest, NextResponse } from "next/server";
import { verifyAuthToken } from "@/lib/verify-auth-token";
import { mintMcpAttestationJwt } from "@/lib/mcp/auth/attestation";
import { evaluateAttestationRequest, isMcpFeatureEnabled } from "@/lib/mcp/attestation-policy";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  const auth = await verifyAuthToken(req as NextRequest);
  const decision = await evaluateAttestationRequest({
    mcpEnabled: isMcpFeatureEnabled(),
    authenticated: Boolean(auth),
    uid: auth?.uid,
    email: auth?.email,
  });
  if (!decision.allowed) {
    return NextResponse.json(
      { error: decision.error },
      { status: decision.status }
    );
  }
  const uid = auth!.uid;
  const email = auth!.email!;
  try {
    const trustedAuthToken = await mintMcpAttestationJwt({
      firebaseUid: uid,
      email,
    });
    return NextResponse.json({ trustedAuthToken, expiresInSeconds: 120 });
  } catch (err) {
    console.error("mcp attestation error", err);
    return NextResponse.json({ error: "attestation_failed" }, { status: 500 });
  }
}