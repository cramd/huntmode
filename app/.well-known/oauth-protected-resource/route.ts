import {
  metadataCorsOptionsRequestHandler,
  protectedResourceHandler,
} from "mcp-handler";
import { isMcpEnabled, getStytchAuthorizationServerUrl } from "@/lib/mcp/config";
import { SITE_URL } from "@/lib/site";

export const runtime = "nodejs";

const authServers = () => {
  const domain = getStytchAuthorizationServerUrl();
  return domain ? [domain] : [];
};

const buildPrmHandler = () =>
  protectedResourceHandler({
    authServerUrls: authServers(),
    resourceUrl: new URL(SITE_URL).origin,
  });

export async function GET(req: Request): Promise<Response> {
  if (!isMcpEnabled()) {
    return new Response(JSON.stringify({ error: "mcp_disabled" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }
  const servers = authServers();
  if (servers.length === 0) {
    return new Response(JSON.stringify({ error: "mcp_misconfigured" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }
  return buildPrmHandler()(req);
}

export function OPTIONS(): Response {
  return metadataCorsOptionsRequestHandler()();
}