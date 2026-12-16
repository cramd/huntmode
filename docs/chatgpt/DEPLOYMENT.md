# Deployment

## Rollout

1. Deploy with `MCP_ENABLED=false` (default safe).
2. Configure Stytch Consumer Connected Apps + Trusted Auth Token profile + CIMD.
3. Set allowlist to your Firebase UID/email.
4. Set attestation key pair (`MCP_ATTESTATION_*`) and register public key in Stytch TAT profile.
5. Point Stytch **Authorization URL** to `https://www.huntmode.ca/oauth/authorize`.
6. Enable `MCP_ENABLED=true` and restart PM2 (`huntmode`).

## Rollback

- Set `MCP_ENABLED=false` and restart — instant; site/extension unchanged.
- Optionally revoke Connected Apps in Stytch.

## Stytch dashboard checklist

See [STYTCH_CONNECTED_APPS.md](./STYTCH_CONNECTED_APPS.md) for scope RBAC steps, `access_token_custom_audience`, and CIMD audience limits.

- Consumer project (not B2B)
- Connected Apps enabled; CIMD per ChatGPT strategy
- Custom scopes: `huntmode.read`, `huntmode.resumes.read` (Consumer RBAC)
- `access_token_custom_audience` = `MCP_RESOURCE_URL` on pre-registered MCP clients
- Trusted Auth Token profile: JWT `iss`/`aud` match HuntMode attestation
- JIT provisioning for TAT profile only (shadow Stytch users — not a Firebase migration)

## Server environment (honeoss)

[MCP-only env merge procedure](./HONEOSS_SERVER_ENV.md) — preserve existing Firebase/app secrets; keep `MCP_ENABLED=false` until smoke tests pass.

## Optional production hardening

- CNAME `auth.huntmode.ca` for Stytch custom auth domain (RFC 9207 issuer alignment)