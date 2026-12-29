# Report 12: Refactoring roadmap

Preserve funnel, billing, OTP, and postback behavior. Change structure only after the P0 defects are closed. Do not refactor working code for style.

## Phase 1 — Critical bugs and security

Goal: stop forgeable auth, SSRF, IDOR, and runtime crashes.

1. Require a strong `JWT_SECRET` at startup; remove fallback (SEC-001, SEC-002).
2. Disable `/api/test` unless an explicit non-production flag is set; delete or admin-gate the open proxy (SEC-003, SEC-004).
3. Restrict `priority-check` and `subscribeUrl` to campaign-configured http(s) URLs; deny private IPs (SEC-005, SEC-006).
4. Verify JWTs on template read (SEC-007).
5. Enforce postback ownership on `checksub-now` (SEC-008).
6. Import `scheduleDelayedChecksub` in Orange BF (BUG-001).
7. Import `isExternalHttpRedirect` in `useShadowInteractions` (BUG-002).
8. Move `useMemo` above the early return in `FlowCampaignSettings` (BUG-003).
9. Strip `debugHeaders` in production; redact HE Authorization in logs (SEC-009, SEC-010).
10. Stop returning Telegram tokens and OTP `rawResponse` (SEC-012, SEC-024).

Benefit: closes the issues that can leak data or break live funnel pages.

## Phase 2 — Architecture and structure

1. Make TypeORM migrations the only schema path; fail boot if pending (DB-001).
2. Add Helmet, auth rate limits, upload size/type limits (SEC-014, SEC-020, SEC-021).
3. Require vendor API keys on all expose routes (SEC-017–019).
4. Redis-backed rate limiter with eviction (JOB-002).
5. Graceful shutdown (JOB-001).
6. Split only true god files: postback query/export/report; OTP WAP/expose; PropertyPanel; CampaignApiConfigModal.
7. Choose one admin server-state owner (React Query) and keep Zustand for editor/UI.

Benefit: safer deploys and smaller change surfaces without changing product rules.

## Phase 3 — Duplication and reusability

1. Extract `resolveUserScope`, log query builder, and `maskPhone` policy.
2. Extract shared expose vendor-auth + visit factory; keep provider HTTP separate.
3. Shared report table chrome and capping form.
4. Delete unused ImageUploadModal/ImageContainer, ErrorBoundary, empty api-config dir, Nest `dist`.
5. Remove unused `zod` / `react-resizable-panels` only after confirming no planned use.

Benefit: one bugfix applies everywhere.

## Phase 4 — Database and Redis

1. Add FKs on `conversion_postbacks` and `api_call_logs` after orphan cleanup.
2. Revisit global unique MSISDN with product owners.
3. Make lock helpers fail closed; callback idempotency fail closed.
4. Narrow delayed-checksub lock to postback id; claim rows with `UPDATE … WHERE status=pending`.
5. Catalog Redis keys and document TTLs.
6. Disconnect Redis in tests.

Benefit: fewer duplicate conversions and fewer cross-campaign lock collisions.

## Phase 5 — Performance

1. Paginate and slim campaign list.
2. Scope export label queries to the current user.
3. Review analytics count queries; combine where the same filters apply.
4. Lazy-load starter templates with the editor route.
5. Add pagination to remaining unbounded admin lists.

Do this after measuring with real data. Do not invent indexes without `EXPLAIN`.

## Phase 6 — Testing and production readiness

1. Add backend `lint` and `test` scripts; fail CI on lint errors.
2. Fix Redis handle leaks so `node --test` exits.
3. Add frontend unit tests for `flowHelpers`, auth gate, and thank-you redirect.
4. Restore Playwright only after `tests/e2e` exists.
5. Fill Swagger or remove the empty UI.
6. Update deploy comments (NestJS/Fastify).
7. Add a CI job that runs lint + backend tests before `deploy.sh`.

## Suggested sequence for the first implementation week

Day 1: P0 security + BUG-001/002/003  
Day 2: debug leaks, expose keys, rate limits, Helmet  
Day 3: lint/test scripts and CI gate  
Then schema authority and file splits.

No source was changed during this audit.
