# html-canvas full-stack audit — index

Audit date: 29 Dec 2026  
Scope: `html-canvas` frontend + backend. Application source was not modified.  
Prior snapshot: [`docs/CODEBASE-AUDIT.md`](../CODEBASE-AUDIT.md) (15 Dec 2026) was used only as a map. Live code is the source of truth.

Secrets from `.env` are not reproduced here. Local `.env` has a non-empty `JWT_SECRET` (length 21) and `NODE_ENV=development`. The code still falls back to a hardcoded JWT secret if the env var is missing.

## Reports

| # | Report | File |
|---|---|---|
| 1 | Repository overview | [01-repository-overview.md](./01-repository-overview.md) |
| 2 | File-by-file audit | [02-file-by-file-audit.md](./02-file-by-file-audit.md) |
| 3 | Architecture | [03-architecture-audit.md](./03-architecture-audit.md) |
| 4 | Code quality | [04-code-quality-audit.md](./04-code-quality-audit.md) |
| 5 | Reusability and duplication | [05-reusability-audit.md](./05-reusability-audit.md) |
| 6 | Database | [06-database-audit.md](./06-database-audit.md) |
| 7 | Redis and background jobs | [07-redis-jobs-audit.md](./07-redis-jobs-audit.md) |
| 8 | Frontend | [08-frontend-audit.md](./08-frontend-audit.md) |
| 9 | Security | [09-security-audit.md](./09-security-audit.md) |
| 10 | Performance | [10-performance-audit.md](./10-performance-audit.md) |
| 11 | Technical debt | [11-technical-debt.md](./11-technical-debt.md) |
| 12 | Refactoring roadmap | [12-refactoring-roadmap.md](./12-refactoring-roadmap.md) |

## Inspection coverage

| Area | Files | Status |
|---|---:|---|
| `backend/src` JS/JSON | 203 | Inspected (metrics for all; deep notes for files >250 LOC and all security-sensitive files) |
| `backend/tests` | 6 | Inspected and executed |
| `backend/scripts` | 17 | Inventoried; operational scripts, not runtime app source |
| `frontend/src` JS/JSX/CSS | 223 | Inspected (metrics for all; deep notes for files >250 LOC) |
| Frontend tests | 0 | `frontend/tests` does not exist |
| Entities | 17 | Inspected |
| Migrations | 30 | Inspected |
| Config / deploy | package.json, eslint, vite, nginx, PM2, GitHub Actions | Inspected |

Uninspected application source files: **none** in the inventories above. `node_modules`, `dist`, logs, and uploads were excluded as generated or runtime artifacts.

## Quality scores (0–100)

Scoring starts at 100 and deducts for confirmed P0/P1/P2 issues, missing production controls, and coverage gaps. Scores are judgment from code evidence, not profiler output.

| Category | Score | Why |
|---|---:|---|
| Architecture | 58 | Module folders exist, but god files, dual schema paths, and dual frontend caches dominate. |
| Code quality | 50 | 50 files >500 LOC, empty catches, lint failures, undefined symbols. |
| Code reusability | 54 | Some shared helpers exist; expose stacks, report pages, and capping modals are copied. |
| Maintainability | 46 | Largest files are 2,000+ LOC; mixed responsibilities. |
| Database design | 61 | Migrations exist and `synchronize` is false, but runtime `ensure*` DDL and missing FKs on later tables remain. |
| Security | 34 | Public SSRF proxies, IDOR, unsigned JWT decode, debug header leak, optional vendor API keys. |
| Performance | 60 | Pooling and Redis cache exist; unbounded lists, in-memory rate limits, heavy exports. No profiler metrics claimed. |
| Frontend architecture | 52 | Routing and API client exist; god pages, dual state, missing tests. |
| Backend architecture | 57 | routes/controller/service pattern is real; no repository layer; flow module is a second architecture. |
| Testing | 18 | 6 backend unit files; 3 hang on open Redis handles; frontend tests absent; lint fails. |
| Scalability | 48 | In-memory rate limit and locks, single PM2 instance, ES best-effort mirror. |
| Overall production readiness | 42 | Core funnel works, but several public-surface and authz defects block a clean production posture. |

## Issue register

Complexity: S = hours, M = 1–3 days, L = multi-day.

| ID | Pri | File | Line | Problem | Impact | Fix | Cx | Depends |
|---|---|---|---|---|---|---|---|---|
| SEC-001 | P0 | `backend/src/config/configuration.js` | 32 | JWT secret falls back to `fallback_secret_key` | Token forgery if env missing | Fail startup if `JWT_SECRET` unset/short | S | none |
| SEC-002 | P0 | `backend/src/common/middleware/auth.middleware.js` | 6 | Same JWT fallback duplicated | Same as SEC-001 | Single config source, no fallback | S | SEC-001 |
| SEC-003 | P0 | `backend/src/modules/test/test.routes.js` | 1–27 | Entire `/api/test` is public in all environments | Dummy OTP, PIN `1234`, open proxy | Mount only when explicitly enabled and non-prod | S | none |
| SEC-004 | P0 | `backend/src/modules/test/test.controller.js` | 147–165 | `POST /api/test/dcb/proxy` fetches any http(s) URL | SSRF to internal network | Remove or admin-gate + allowlist | S | SEC-003 |
| SEC-005 | P0 | `backend/src/modules/flow/helpers/priority.controller.js` | 35–107 | Public `POST /api/flow/priority-check` fetches caller URL | SSRF | Allowlist campaign-configured URLs only | M | none |
| SEC-006 | P0 | `backend/src/modules/flow/partner-api.service.js` | 99–102 | Client `subscribeUrl` overrides partner subscribe URL | SSRF / unexpected partner calls | Ignore client override or allowlist | M | none |
| SEC-007 | P0 | `backend/src/modules/templates/templates.controller.js` | 16–27 | `GET /templates/:id` uses `jwt.decode`, not verify | Forged payload can read private templates | Use `authenticate` optional verify | S | none |
| SEC-008 | P0 | `backend/src/modules/partners/partners.controller.js` | 84–87 | `checksub-now` skips ownership | Any logged-in user can run checksub on any postback id | Call `assertPostbackAccess` first | S | none |
| BUG-001 | P0 | `backend/src/modules/flow/orange-bf.service.js` | 653 | `scheduleDelayedChecksub` is not imported/defined | Orange BF verify throws/swallows; delayed checksub never scheduled | Import from delayed-checksub worker | S | none |
| BUG-002 | P0 | `frontend/src/pages/subscription/useShadowInteractions.js` | 287 | `isExternalHttpRedirect` used but not imported | Thank-you success redirect throws ReferenceError | Import from `flowHelpers` | S | none |
| BUG-003 | P1 | `frontend/src/components/flow/FlowCampaignSettings.jsx` | 83, 156 | `useMemo` after conditional `return null` | Rules of Hooks crash when campaign not loaded | Move hooks above the return | S | none |
| SEC-009 | P1 | `backend/src/modules/flow/flow.controller.js` | 184–190, 261–266 | Public detect/page return `debugHeaders` | Header/PII leak including MSISDN headers | Omit in production | S | none |
| SEC-010 | P1 | `backend/src/modules/flow/he.service.js` | 140–146 | HE Authorization logged unredacted | Token leak in session logs | Redact secrets | S | none |
| SEC-011 | P1 | `backend/src/modules/flow/api-call-log.service.js` | 13–16 | `maskPhone` returns full MSISDN | PII stored/exported in full | Mask or document as intentional with access control | S | none |
| SEC-012 | P1 | `backend/src/modules/alerts/alerts.service.js` | 74 | Settings API returns Telegram bot token | Secret exposure to any logged-in user | Return boolean configured flag | S | none |
| SEC-013 | P1 | `backend/src/modules/flow/flow.routes.js` | 7–11 | GET detect/entry/page have no rate limit | Abuse / scraping | Apply Redis-backed limiter | S | JOB-002 |
| SEC-014 | P1 | `backend/src/modules/auth/auth.routes.js` | 7–8 | Login/register have no rate limit | Credential stuffing | Rate-limit auth | S | JOB-002 |
| SEC-015 | P1 | `backend/src/common/services/redis.service.js` | 62–75 | `setNx` returns true if Redis missing/errors | Locks fail open | Fail closed for lock callers | S | none |
| SEC-016 | P1 | `backend/src/modules/flow/flow.controller.js` | 531–533 | Callback idempotency `.catch(() => true)` | Duplicate billing callbacks processed | Fail closed | S | SEC-015 |
| SEC-017 | P1 | `backend/src/modules/flow/universe-dcb-expose.service.js` | 104–137 | DCB expose has no vendor API key | Anyone with campaign+vendor ids can hit billing APIs | Require API key | M | none |
| SEC-018 | P1 | `backend/src/modules/flow/orange-bf-expose.service.js` | 37–46 | Orange expose API key optional | Same | Require API key | S | none |
| SEC-019 | P1 | `backend/src/modules/flow/asiacell-beecell-expose.service.js` | 129–133 | Asiacell key checked only if client sends one | Same | Require API key | S | none |
| SEC-020 | P1 | `backend/src/app.js` | 16–105 | No Helmet / security headers | Clickjacking, MIME sniffing | Add Helmet with CSP suited to funnel | S | none |
| SEC-021 | P1 | `backend/src/modules/upload/upload.routes.js` | 6–14 | No file size limit; `image/*` allows SVG | DoS / stored XSS via SVG | Size cap, raster allowlist | S | none |
| SEC-022 | P1 | `frontend/src/services/api/client.js` | 7–16 | JWT in `localStorage` | XSS token theft | Prefer httpOnly cookie if feasible | L | SEC-020 |
| SEC-023 | P1 | `backend/src/modules/templates/templates.service.js` | 52–57 | Any user can set `isPrebuilt: true` | Privilege / shared template pollution | Admin-only flag | S | none |
| SEC-024 | P1 | `backend/src/modules/otp/otp.controller.js` | 214–225 | OTP test endpoints return `rawResponse` | Partner payloads to any logged-in user | Admin-only + redact | S | none |
| SEC-025 | P2 | `backend/src/modules/flow/helpers/visit.js` | 78–83 | Client-supplied `visitId` accepted without proof | Visit tampering | Bind visit to signed token or server session | L | none |
| DB-001 | P1 | `backend/src/database/index.js` | 53–78 | Startup `ensure*` DDL duplicates migrations | Schema drift, silent patch failure | Run migrations only; fail startup on pending | L | none |
| DB-002 | P1 | `backend/src/database/migrations/1820000000000-AddPostbacksAndHe.js` | 51–70 | `conversion_postbacks` created without FKs | Orphan rows | Add FKs after cleanup | M | DB-001 |
| DB-003 | P1 | `backend/src/database/migrations/1830000000000-AddRcidAndApiCallLogs.js` | 43–58 | `api_call_logs` created without FKs | Orphan logs | Add FKs after cleanup | M | DB-001 |
| DB-004 | P2 | `backend/src/database/entities/conversion-postback.entity.js` | 173–178 | Global unique MSISDN | Cross-campaign conversion collisions | Revisit uniqueness grain | M | product decision |
| JOB-001 | P1 | `backend/src/server.js` | 29–37 | No graceful shutdown | Dropped requests, open Redis/DB | SIGTERM handler | S | none |
| JOB-002 | P1 | `backend/src/common/guards/public-rate-limit.guard.js` | 7–48 | In-memory Map limiter | Useless across processes; unbounded growth | Redis limiter + eviction | M | none |
| JOB-003 | P2 | `backend/src/modules/alerts/zero-conversion-alert.worker.js` | 59–71 | Notify jobs lack dedupe id | Duplicate alerts on retry | jobId + cooldown after send | S | none |
| FE-001 | P1 | `frontend/src/components/common/ImageUploadModal.jsx` | 21, 133–140 | Dead/legacy upload: `/api/upload/image`, field `image`, no auth | Broken if reintroduced | Delete or switch to `uploadImage()` | S | none |
| FE-002 | P2 | `frontend/package.json` / `vite.config.js` | 36 | Vitest setup path missing; 0 tests | `npm test` fails | Add tests or remove scripts | M | none |
| FE-003 | P2 | `frontend/src/store` + `hooks/queries` | — | Zustand and React Query both cache campaigns | Stale UI | One cache owner per resource | L | none |
| PERF-001 | P2 | `backend/src/modules/campaigns/campaigns.service.js` | 298–307 | Campaign list loads pages+templates+trackings | Heavy payloads | Paginate / slim DTO | M | none |
| PERF-002 | P2 | `backend/src/modules/search/search.service.js` | 841–844 | Export loads all campaigns and vendors | Cross-tenant memory load | Scope to user | S | none |
| CFG-001 | P2 | `backend/package.json` | 13 | `db:tunnel` hardcodes remote host | Operational leak / accidental prod tunnel | Move to local env docs | S | none |
| CFG-002 | P3 | `dev.sh` / `deploy.sh` / nginx comments | 1–3 | Still say NestJS/Fastify | Operator confusion | Update comments | S | none |
| TEST-001 | P1 | `backend/tests/*.js` | — | Redis client keeps process alive | CI hang | Disconnect Redis in tests / unref | S | none |
| QA-001 | P2 | backend ESLint | — | 19 errors, 38 warnings | Known defects including BUG-001 | Make lint a CI gate | S | BUG-001 |
| QA-002 | P2 | frontend ESLint | — | 57 errors, 78 warnings | Includes BUG-002 and BUG-003 | Make lint a CI gate | S | BUG-002 |

## Confirmed vs potential

Confirmed issues above were read in source and, where relevant, reproduced by ESLint or test runs.

Potential risks not fully proven at runtime: live production exposure of `/api/test` (depends on deploy), actual SSRF reachability (depends on network), and whether unique MSISDN currently causes production collisions.

## Static checks run

- Backend ESLint: 19 errors, 38 warnings. Includes `scheduleDelayedChecksub is not defined`.
- Backend `node --test tests/*.test.js`: 31 assertions passed; 3 files hung until 45s timeout because Redis connections stayed open.
- Frontend ESLint: 57 errors, 78 warnings. Includes undefined `isExternalHttpRedirect` and conditional hooks.
- Frontend `npm test`: failed, no test files found.
