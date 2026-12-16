# Honeoss server environment — MCP add-on

Server: `fileman@192.168.0.62`, app dir `/home/fileman/huntmode`, process `pm2 huntmode`.

`deploy.sh` **does not** sync `.env`, `.env.*`, or `*.pem`. Existing Firebase and app secrets on the server stay as-is. This procedure **adds or updates only MCP/Stytch variables**.

Keep **`MCP_ENABLED=false`** until Stytch dashboard work and smoke tests are complete.

## 1. Back up current environment

On honeoss:

```bash
cd /home/fileman/huntmode
pm2 env huntmode | sort > ~/huntmode-pm2-env-backup-$(date +%Y%m%d).txt
chmod 600 ~/huntmode-pm2-env-backup-*.txt
```

If you use a shell `.env` file consumed by PM2, copy it first:

```bash
test -f /home/fileman/huntmode/.env && cp -a /home/fileman/huntmode/.env ~/huntmode-env-backup-$(date +%Y%m%d)
```

Do not commit or paste backup contents into chat.

## 2. Prepare values locally (never commit)

On your workstation, use the values from `.env.local` (from `node scripts/configure-mcp-env.mjs`) or your password manager. Required **names** (set values on the server only):

| Variable | Server-side | Notes |
| --- | --- | --- |
| `MCP_ENABLED` | `false` | Kill switch |
| `MCP_RESOURCE_URL` | MCP URL | `https://www.huntmode.ca/api/mcp` |
| `MCP_ALLOWED_UIDS` | allowlist | Comma-separated Firebase UIDs (case-sensitive) |
| `MCP_ALLOWED_EMAILS` | optional | Lowercase emails |
| `MCP_ATTESTATION_ISSUER` | URL | Default site `/mcp-attestation` |
| `MCP_ATTESTATION_AUDIENCE` | string | `stytch-connected-apps` |
| `MCP_ATTESTATION_KID` | string | Key id for TAT profile |
| `MCP_ATTESTATION_PRIVATE_KEY` | PEM | Single line or escaped newlines; mode `600` on any file |
| `STYTCH_PROJECT_ID` | test/live id | Must match dashboard project |
| `STYTCH_PROJECT_DOMAIN` | HTTPS origin | Must equal OIDC discovery `issuer` |
| `STYTCH_SECRET` | secret | Consumer project secret |
| `NEXT_PUBLIC_STYTCH_PUBLIC_TOKEN` | public token | Baked at **build** time if set during `npm run build` |
| `NEXT_PUBLIC_STYTCH_TAT_PROFILE_ID` | profile id | Baked at build time |

Optional override: `STYTCH_OAUTH_ISSUER` only if custom auth domain differs from `STYTCH_PROJECT_DOMAIN`.

## 3. Apply on honeoss (merge, do not replace)

**Preferred:** append MCP block to existing PM2 ecosystem or env file your team already uses, without removing Firebase/`GOOGLE_*`/existing keys.

Example pattern using a dedicated include file (permissions `600`):

```bash
nano /home/fileman/huntmode/.env.mcp.local
# paste MCP_* and STYTCH_* lines only; MCP_ENABLED=false
chmod 600 /home/fileman/huntmode/.env.mcp.local
```

Wire that file into however `huntmode` already loads environment (ecosystem `env_file`, shell `set -a; source ...`, etc.). **Do not** overwrite `/home/fileman/huntmode/.env` wholesale.

If your setup uses `pm2 restart huntmode --update-env` with exports in `~/.bashrc`, add the new variables there in a clearly marked `HuntMode MCP` section.

## 4. Build-time `NEXT_PUBLIC_*` on deploy machine

`deploy.sh` runs `npm run build` on the **workstation** before rsync. For `/oauth/authorize` to work after deploy:

- Ensure `NEXT_PUBLIC_STYTCH_PUBLIC_TOKEN` and `NEXT_PUBLIC_STYTCH_TAT_PROFILE_ID` are present in the **local** env used during `npm run build`, **or**
- Set them on honeoss only if your production start path rebuilds on server (default deploy does not).

Re-run `./deploy.sh` after changing any `NEXT_PUBLIC_*` value.

## 5. Restart and verify (MCP still off)

```bash
pm2 restart huntmode --update-env
pm2 logs huntmode --lines 50
```

Smoke (should **not** expose MCP data):

- Site login and dashboard unchanged.
- `curl -sS -o /dev/null -w "%{http_code}" https://www.huntmode.ca/api/mcp` → expect **503** with `MCP_ENABLED=false`.
- Extension Firebase flows unchanged.

When ready for OAuth testing only: set allowlist, complete Stytch dashboard steps in [STYTCH_CONNECTED_APPS.md](./STYTCH_CONNECTED_APPS.md), then temporarily `MCP_ENABLED=true` for smoke — revert until go-live approval.

## 6. Security

- No PEM or secrets in Git, rsync, or CI logs.
- Rotate Stytch secret or attestation keys if they ever appeared in logs.
- Private key lives only on server + operator secure storage (`~/.huntmode/mcp-test/` locally for test keys).