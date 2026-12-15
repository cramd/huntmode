# Testing

## Unit tests

```bash
npm test
```

Covers allowlist behavior and serialization (notes stripped from MCP-facing payloads).

## MCP Inspector (local)

```bash
MCP_ENABLED=true npm run dev
npx @modelcontextprotocol/inspector@latest --cli http://localhost:3000/api/mcp --transport http --method tools/list
```

Full OAuth flow requires Stytch test project credentials and a signed-in HuntMode user.

## Regression

After deploy with `MCP_ENABLED=false`:

- Sign in on `/` and use `/dashboard`
- Extension connect page and `POST /api/applications/from-url` with Firebase Bearer token

Do not run automated tests against production user data; use emulators/synthetic accounts.