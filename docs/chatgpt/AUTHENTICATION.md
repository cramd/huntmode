# Authentication

## Roles

| Role | System |
| --- | --- |
| HuntMode login | Firebase Auth (unchanged for web + extension) |
| MCP authorization server | Stytch Consumer **Connected Apps** |
| MCP resource server | HuntMode Next.js `/api/mcp` |

## Flow

1. ChatGPT calls `/api/mcp` without a token → `401` + `WWW-Authenticate` with `resource_metadata`.
2. ChatGPT loads protected resource metadata → discovers Stytch `authorization_servers`.
3. ChatGPT runs OAuth 2.1 with PKCE against Stytch.
4. User is redirected to `https://www.huntmode.ca/oauth/authorize` (Firebase session required).
5. HuntMode mints a **short-lived attestation JWT** (Firebase UID + email only) via `POST /api/mcp/attestation`.
6. Stytch `<IdentityProvider />` completes consent and issues access/refresh tokens to ChatGPT.
7. ChatGPT presents a **Stytch access token** to `/api/mcp`.

## Attestation JWT (to Stytch only)

Claims: `iss`, `aud`, `sub` (Firebase UID), `email`, `jti`, `iat`, `exp` (≈120s).

**Not sent:** full Firebase ID token, resume data, applications, or reflection notes.

Stytch Trusted Auth Token profile maps `external_user_id` ← `sub` (Firebase UID).

## Token validation (every MCP request)

- Stytch `idp.introspectTokenLocal`
- Audience matches `MCP_RESOURCE_URL` (default `https://www.huntmode.ca/api/mcp`; token must include that value in `aud`, typically via Stytch `access_token_custom_audience` on the Connected App client — see [STYTCH_CONNECTED_APPS.md](./STYTCH_CONNECTED_APPS.md))
- Issuer **exactly** matches OAuth discovery `issuer` (`STYTCH_PROJECT_DOMAIN` or `STYTCH_OAUTH_ISSUER`); validation fails closed if unset or missing on the token
- Scope includes `huntmode.read`
- Resolve Firebase UID via Stytch user `external_id` or TAT mapping
- `adminAuth.getUser(firebaseUid)` + HuntMode access approved + allowlist
- Optional grant denylist in `users/{uid}/mcpGrants/{connectedAppId}`

## Revocation

- **User:** Settings → ChatGPT & MCP access → Revoke (Stytch `users.revoke` + local denylist).
- **Operator:** `MCP_ENABLED=false` or disable Connected Apps in Stytch dashboard.

## Environment variables (names only)

- `MCP_ENABLED`
- `MCP_RESOURCE_URL`
- `MCP_ALLOWED_UIDS`
- `MCP_ALLOWED_EMAILS`
- `MCP_ATTESTATION_ISSUER`
- `MCP_ATTESTATION_AUDIENCE`
- `MCP_ATTESTATION_PRIVATE_KEY`
- `MCP_ATTESTATION_KID`
- `STYTCH_PROJECT_ID`
- `STYTCH_SECRET`
- `STYTCH_PROJECT_DOMAIN`
- `NEXT_PUBLIC_STYTCH_PUBLIC_TOKEN`
- `NEXT_PUBLIC_STYTCH_TAT_PROFILE_ID`