# Stytch Connected Apps — HuntMode MCP

Consumer **Connected Apps** (not B2B). OAuth discovery: `https://${STYTCH_PROJECT_DOMAIN}/.well-known/openid-configuration`. The `issuer` field must **exactly** match `STYTCH_PROJECT_DOMAIN` (or optional `STYTCH_OAUTH_ISSUER` if you use a custom auth domain).

## Canonical resource identifier

| Use | Value |
| --- | --- |
| MCP endpoint / Streamable HTTP | `https://www.huntmode.ca/api/mcp` |
| `MCP_RESOURCE_URL` | Same as MCP endpoint |
| PRM `resource` field | Same as `MCP_RESOURCE_URL` |
| Token `aud` (required) | Must include `MCP_RESOURCE_URL` (see below) |
| PRM document URL | `https://www.huntmode.ca/.well-known/oauth-protected-resource` |

HuntMode validates `aud` against `MCP_RESOURCE_URL` only (not the Stytch project ID alone).

## Custom scopes (`huntmode.read`, `huntmode.resumes.read`)

Stytch custom scopes are defined in the **Consumer RBAC** dashboard, not in OIDC `scopes_supported` until configured.

### Dashboard procedure

1. **Stytch Dashboard** → **Authorization** → **Roles & permissions** (Consumer RBAC).
2. **Resources** — create:
   - Resource ID `huntmode` with action `read`.
   - Resource ID `huntmode.resumes` with action `read` (or a single `resumes` resource if you prefer; scope names must still match what HuntMode requests).
3. **Scopes** — create:
   - `huntmode.read` — description e.g. “Read applications, dashboard, goals, and interview prep metadata”; permission `read` on resource `huntmode`.
   - `huntmode.resumes.read` — description e.g. “Read master resume and application document bodies”; permission `read` on resource `huntmode.resumes`.
4. **Roles** — grant those permissions to a role assigned to test users (or your operator account) so consent can grant the scopes.
5. **Connected Apps** — ensure the authorization flow can request these scope strings (they appear on the consent UI once defined).

### Limits

- End users can only grant scopes whose **underlying permissions** their Stytch user holds (union of roles).
- Built-in OIDC scopes (`openid`, `email`, `profile`, `offline_access`) work without RBAC setup; HuntMode still requires `huntmode.read` on every MCP call.
- Optional scopes: resume tools need `huntmode.resumes.read` in the token; base tools need only `huntmode.read`.

## Access token audience (`access_token_custom_audience`)

Stytch access tokens always include your **project ID** in `aud`. That is **not** sufficient for HuntMode.

Set on each Connected App **client** that should call `/api/mcp`:

- **Field:** `access_token_custom_audience`
- **Value:** `https://www.huntmode.ca/api/mcp` (must match `MCP_RESOURCE_URL`)

**Dashboard:** Connected Apps → select client → edit → **Access token custom audience**.

**API:** [Update Connected App](https://stytch.com/docs/api-reference/consumer/api/connected-apps/application-management/update-connected-app) with `access_token_custom_audience`.

### CIMD / ChatGPT note

**Client ID Metadata (CIMD)** clients are created dynamically; Stytch does **not** allow per-client `access_token_custom_audience` on those registrations. Tokens from CIMD-only clients typically carry only the project ID in `aud`, which **fails** HuntMode audience checks by design.

**Options before ChatGPT production:**

- Use a **pre-registered** third-party public client with redirect URIs from OpenAI/ChatGPT docs and set `access_token_custom_audience` to the MCP URL, **or**
- Plan a follow-up that fronts Stytch with a resource-bound authorization server (out of Phase 1 scope).

Verify with Stytch OAuth Debugger or JWT decode after consent: `aud` must contain `https://www.huntmode.ca/api/mcp`.

## Other Connected Apps settings

- **Authorization URL:** `https://www.huntmode.ca/oauth/authorize`
- **Trusted Auth Token profile:** register attestation **public** key; map `sub` → `external_user_id`, `email`, `jti` → `token_id`; `iss`/`aud` per [AUTHENTICATION.md](./AUTHENTICATION.md).
- **CIMD:** enable if using ChatGPT dynamic registration, understanding the audience limitation above.