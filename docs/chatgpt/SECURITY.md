# Security

## Principles

- Tool handlers never accept a client-supplied `uid` as authorization.
- Firestore reads use Admin SDK scoped to `users/{firebaseUid}/...` only.
- Field allowlists + size limits on responses; no raw Firestore dumps.
- Job descriptions and resume text are untrusted content (returned as data only).

## Never exposed via MCP

- Firebase / Stytch secrets
- `UserProfile.aiApiKey` and platform AI keys
- Application `notes`
- Milestone or moment private `note`
- Interview `chatSessions` and debriefs
- Other users’ data
- `system/*` configuration documents

## Controls

- Phase 1 allowlist: `MCP_ALLOWED_UIDS` / `MCP_ALLOWED_EMAILS`
- Per-user rate limit (`users/{uid}/mcpRateLimit`)
- Kill switch: `MCP_ENABLED`
- Stytch OAuth scopes with step-up for resume bodies
- Privacy-oriented logs (hashed uid, tool name, sizes — no document bodies)

## Replacing Stytch

All Stytch usage is behind `lib/mcp/auth/port.ts` / `stytch-adapter.ts`. Tools depend only on `VerifiedMcpToken.firebaseUid` and scopes.