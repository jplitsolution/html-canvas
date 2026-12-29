# Report 9: Security audit

This is a code audit, not a penetration test. Findings below were verified in source.

## Authentication

- JWT bearer tokens, bcrypt cost 10 (`auth.service.js`)
- Secret: `process.env.JWT_SECRET || 'fallback_secret_key'` in **two** places (`configuration.js:32`, `auth.middleware.js:6`)
- Local `.env` currently has a JWT secret set (length 21). The fallback is still a production foot-gun.
- No startup env validation
- Login/register are public and not rate-limited
- Password minimum 6 on admin-set password; login itself has no lockout
- Frontend stores JWT in `localStorage`

## Authorization

Admin is a single email match (`common/admin.js`), not a role table.

Most admin resources are `userId`-scoped (campaigns, markets, vendors). Confirmed gaps:

| Issue | Evidence |
|---|---|
| `POST /api/partners/postbacks/:id/checksub-now` | `partners.controller.js` 84–87 calls worker with only id; `runDelayedChecksubNow` loads by id with no user check (`delayed-checksub.worker.js` 695–702) |
| Template read uses unsigned decode | `templates.controller.js` 16–27 + `auth.middleware.js` 20–25 |
| Any user can mark template prebuilt | `templates.service.js` 52–57 |
| Alert settings return Telegram token | `alerts.service.js` 74 |
| OTP test returns `rawResponse` to any JWT user | `otp.controller.js` 214–225 |

Public funnel endpoints are unauthenticated by design. That is acceptable only with rate limits, visit binding, and no SSRF.

## Public attack surface

`/api/flow` and `/api/otp` are public. `/api/test` is also public and **not** environment-gated (`routes/index.js:39`).

### SSRF

1. `POST /api/test/dcb/proxy` — any http(s) URL, caller-controlled method/headers (`test.controller.js` 147–165)
2. `POST /api/flow/priority-check` — `axios.get(rawUrl)` (`priority.controller.js` 102–107)
3. Client `subscribeUrl` overrides campaign subscribe API (`partner-api.service.js` 99–102, `flow.controller.js` 283). `normalizeSubscribeUrlOverride` only blocks `javascript:`/`data:` (`pack-url.js` 125–131)

Admin-configured partner URLs are also fetched server-side. That is required for billing, but there is no private-IP deny list.

### Vendor expose APIs

- Universe DCB expose: campaign + vendor assignment, **no API key** (`universe-dcb-expose.service.js` 104–137)
- Orange BF expose: API key optional (`orange-bf-expose.service.js` 37–46)
- Asiacell expose: key checked only if provided (`asiacell-beecell-expose.service.js` 129–133)

### Information leaks

- `debugHeaders` on public detect and page (`flow.controller.js` 184–190, 261–266)
- HE Authorization logged in full (`he.service.js` 140–146)
- `maskPhone` is a no-op
- Test OTP endpoint returns OTP in JSON (`test.controller.js`)

## Rate limiting, headers, CORS

- Custom in-memory limiter on some public routes only
- GET `/detect-msisdn`, `/entry`, `/page` unlimited (`flow.routes.js` 7–11)
- Limiter keys off `X-Forwarded-For` first (`public-rate-limit.guard.js` 30–32); `trust proxy` is 1
- No Helmet
- CORS allowlist plus unconditional localhost
- No CSRF tokens; API uses Authorization header, which is the right model for SPA + bearer. Cookie CSRF is not the current design.

## Uploads

- JWT required
- MIME must start with `image/` — SVG allowed
- No Multer `fileSize` limit; memory storage
- Local files served at `/api/media`
- Path uses UUID — traversal risk is low

## Injection / XSS

- TypeORM and parameterized queries dominate admin CRUD
- `database/index.js` raw SQL is static DDL
- Funnel HTML sanitizer is layout-only
- Access logs record full URLs

## Secrets and config

- `.env` is gitignored
- `.env.example` contains placeholders
- `db:tunnel` hardcodes a remote host
- docker-compose uses a local-only Postgres password and disables ES security — acceptable for local bind `127.0.0.1`
- HE dummy MSISDN can apply even in production if env is set (`configuration.js` comments / `request.util.js`)

## Dependency / supply chain

No `npm audit` was run in this pass (would need network). Helmet is absent. Swagger is mounted only outside production.

## Priority security work

Fix P0 items SEC-001 through SEC-008 before any feature work. Then close debug leaks, expose API keys, rate limits, and upload limits.
