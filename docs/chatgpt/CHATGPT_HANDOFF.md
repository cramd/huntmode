# ChatGPT custom MCP — handoff

Copy into your plugin / connector configuration.

| Field | Value |
| --- | --- |
| Name | HuntMode |
| Description | Read-only access to your HuntMode job applications, dashboard, resumes (scoped), and interview prep. |
| Server URL | `https://www.huntmode.ca/api/mcp` |
| Transport | Streamable HTTP |
| Authentication | OAuth 2.1 (discover via protected resource metadata) |
| Authorization / consent page | `https://www.huntmode.ca/oauth/authorize` |

**Request scopes:** `huntmode.read` (required), `huntmode.resumes.read` (for resume and document bodies).

**Limitations:** Read-only Phase 1; allowlist may apply; interview chat transcripts excluded; private moment notes excluded.

**Example prompts**

- “Have I already applied for this position?” → `searchApplications` with URL/company
- “Show me my Nutanix application” → `searchApplications` / `getApplication`
- “What should I follow up on?” → `getDashboard`
- “Remind me of recent wins” → `listMoments`

Stytch must be configured as described in [DEPLOYMENT.md](./DEPLOYMENT.md). HuntMode operator sets `MCP_ENABLED=true` only after credentials and allowlist are in place.