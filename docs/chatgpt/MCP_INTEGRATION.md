# HuntMode ChatGPT MCP integration

## Endpoint

- **MCP (Streamable HTTP):** `https://www.huntmode.ca/api/mcp`
- **OAuth consent (HuntMode + Firebase login):** `https://www.huntmode.ca/oauth/authorize`
- **Protected resource metadata:** `https://www.huntmode.ca/.well-known/oauth-protected-resource`

## Behavior

- Read-only tools; no HuntMode writes via MCP in Phase 1.
- Identity is always derived from the Stytch access token mapped to your **Firebase UID** (not from tool arguments).
- Disable instantly with `MCP_ENABLED=false` on the server (website and extension are unaffected).

## Scopes

| Scope | Purpose |
| --- | --- |
| `huntmode.read` | Applications, dashboard, moments, goals, interview prep metadata |
| `huntmode.resumes.read` | Master resume bodies and tailored application documents |

## ChatGPT setup (summary)

1. In ChatGPT, add a **custom MCP server** plugin.
2. **Server URL:** `https://www.huntmode.ca/api/mcp`
3. **Authentication:** OAuth (Stytch Connected Apps as authorization server).
4. Complete consent at `/oauth/authorize` with your existing HuntMode login.
5. Enable **CIMD** on your Stytch project to avoid duplicate ChatGPT OAuth clients.

See [AUTHENTICATION.md](./AUTHENTICATION.md), [TOOLS.md](./TOOLS.md), and [CHATGPT_HANDOFF.md](./CHATGPT_HANDOFF.md).