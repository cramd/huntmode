import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { isMcpEnabled } from "@/lib/mcp/config";
import { registerHuntModeMcpTools } from "@/lib/mcp/tools/register-tools";
import { verifyMcpBearerToken } from "@/lib/mcp/verify-request";

export const runtime = "nodejs";
export const maxDuration = 30;

const mcpHandler = createMcpHandler(
  (server) => {
    registerHuntModeMcpTools(server);
  },
  {
    serverInfo: { name: "huntmode", version: "1.0.0" },
    verboseLogs: process.env.NODE_ENV !== "production",
  }
);

const authedHandler = withMcpAuth(mcpHandler, verifyMcpBearerToken, {
  required: true,
  resourceMetadataPath: "/.well-known/oauth-protected-resource",
  // Omit resourceUrl so WWW-Authenticate `resource_metadata` uses the request
  // origin (site root), while PRM `resource` and token `aud` use getMcpResourceUrl().
  requiredScopes: ["huntmode.read"],
});

async function gatedHandler(req: Request): Promise<Response> {
  if (!isMcpEnabled()) {
    return new Response(
      JSON.stringify({
        error: "mcp_disabled",
        message: "HuntMode MCP integration is disabled.",
      }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
  if (!process.env.STYTCH_PROJECT_ID || !process.env.STYTCH_SECRET) {
    return new Response(
      JSON.stringify({ error: "mcp_misconfigured" }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }
  return authedHandler(req);
}

export { gatedHandler as GET, gatedHandler as POST };