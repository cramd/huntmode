import { NextRequest, NextResponse } from "next/server";
import { verifyAuthToken } from "@/lib/verify-auth-token";
import { isMcpEnabled } from "@/lib/mcp/config";
import { isMcpUserAllowlisted } from "@/lib/mcp/auth/allowlist";
import { findStytchUserIdByEmail, getStytchAdminClient } from "@/lib/mcp/stytch-admin";
import { revokeMcpGrant } from "@/lib/mcp/grants";

export const runtime = "nodejs";

export async function GET(req: NextRequest): Promise<Response> {
  if (!isMcpEnabled()) {
    return NextResponse.json({ error: "mcp_disabled" }, { status: 503 });
  }
  const auth = await verifyAuthToken(req);
  if (!auth?.email) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!isMcpUserAllowlisted(auth.uid, auth.email)) {
    return NextResponse.json({ error: "mcp_not_allowlisted" }, { status: 403 });
  }
  try {
    const stytchUserId = await findStytchUserIdByEmail(auth.email);
    if (!stytchUserId) {
      return NextResponse.json({ connectedApps: [] });
    }
    const res = await getStytchAdminClient().users.connectedApps({
      user_id: stytchUserId,
    });
    return NextResponse.json({
      connectedApps: res.connected_apps.map((app) => ({
        connectedAppId: app.connected_app_id,
        name: app.name,
        description: app.description,
        scopesGranted: app.scopes_granted,
        clientType: app.client_type,
      })),
    });
  } catch (err) {
    console.error("mcp connected-apps list error", err);
    return NextResponse.json({ error: "list_failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<Response> {
  if (!isMcpEnabled()) {
    return NextResponse.json({ error: "mcp_disabled" }, { status: 503 });
  }
  const auth = await verifyAuthToken(req);
  if (!auth?.email) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!isMcpUserAllowlisted(auth.uid, auth.email)) {
    return NextResponse.json({ error: "mcp_not_allowlisted" }, { status: 403 });
  }
  const body = (await req.json()) as { connectedAppId?: string };
  const connectedAppId = body.connectedAppId?.trim();
  if (!connectedAppId) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  try {
    const stytchUserId = await findStytchUserIdByEmail(auth.email);
    if (!stytchUserId) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    await getStytchAdminClient().users.revoke({
      user_id: stytchUserId,
      connected_app_id: connectedAppId,
    });
    await revokeMcpGrant(auth.uid, connectedAppId, "user_revoked");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("mcp connected-apps revoke error", err);
    return NextResponse.json({ error: "revoke_failed" }, { status: 500 });
  }
}