# Report 3: Architecture audit

## Current backend architecture

The documented pattern is real for CRUD modules:

`*.routes.js` → `*.controller.js` → `*.service.js` (+ `helpers/`)

Evidence: `backend/src/routes/index.js` lines 1–10 and module routers such as `campaigns.routes.js`.

There is **no repository layer**. Services call `getRepository()` from `database/index.js` directly. That is acceptable for this size if services stay small. Several services are not small.

The public funnel does not follow the same shape:

- `flow.controller.js` (568 LOC) contains Universe DCB decoration and callback idempotency.
- `flow.service.js` is only a wiring facade (86 LOC).
- Most rules live in `flow/helpers/*` and operator-specific `*-service.js` / `*-expose.service.js`.
- `priority.controller.js` sits under `helpers/` despite being an HTTP controller.

Workers start inside `server.js` (lines 21–25), not as separate processes. PM2 runs a single fork instance (`ecosystem.config.cjs` lines 11–13).

### Layering verdict

| Concern | Status |
|---|---|
| Route/controller/service | Present for admin modules |
| Business logic in controllers | Mostly thin; flow and partners controllers still orchestrate |
| Shared utilities | `common/` is small; many helpers are module-private copies |
| Module boundaries | Flow imports partners, otp, analytics, campaigns freely |
| Circular dependency candidates | flow ↔ partners ↔ otp ↔ analytics (service imports, not proven runtime cycles) |
| Error handling | Central `errorHandler` exists; many handlers still `res.status().json()` locally |
| Config | Single `configuration.js`; no schema validation |

## Current frontend architecture

Hybrid:

- Type-based folders (`pages`, `components`, `hooks`, `services`)
- Feature pockets (`editor/`, `pages/subscription/`, `pages/campaignDetail/flows/`)

State is split:

- TanStack Query for some admin lists
- Zustand for editor, partners, campaign detail, analytics pages
- React context for auth and theme
- `localStorage` for JWT and some funnel phone/session data

API access is mostly `services/api/client.js`, with exceptions (`ImageUploadModal` axios, some raw `fetch`).

Public funnel HTML is injected into open Shadow DOM (`shadowDom.js`). Canvas button actions (Layer C) bypass the backend flow graph (Layer B). That split is documented in `docs/ARCHITECTURE.md` and is visible in `useShadowInteractions.js`.

## Architectural weaknesses

1. **God modules.** `otp.service.js` (1,664), `postback-query.js` (2,060), `campaigns.service.js` (1,069) mix HTTP-adjacent rules, persistence, Redis, and reporting.
2. **Operator copy-paste architecture.** Universe DCB, Orange BF, and Asiacell each have WAP + expose stacks.
3. **Dual schema authority.** Migrations plus `database/index.js` `ensure*` patches.
4. **Dual frontend caches.** `useCampaignQueries.js` writes back into Zustand.
5. **Public and admin surfaces share one process** with no global auth default; each router opts in.
6. **No request validation layer.** Controllers check a few required fields; there is no shared schema (frontend `zod` is unused).
7. **Empty Swagger** (`app.js` lines 75–93) documents nothing.

## Recommended structure (incremental, not a rewrite)

Keep Express modules. Do not introduce NestJS or a heavy DDD rewrite.

Backend:

- Keep routes/controllers/services.
- Split only files with multiple unrelated jobs: postback list vs export vs day-report; OTP WAP vs expose; schema bootstrap vs DataSource.
- Add a thin validation helper per module, not a new framework.
- Make `/api/test` and debug fields environment-gated.

Frontend:

- Keep pages/editor/subscription split.
- Make React Query the admin server-state owner; keep Zustand for editor UI and ephemeral funnel state.
- Extract shared report table/filter primitives from CampaignLogs / Postbacks / SessionDetail.
- Split `PropertyPanel` and `CampaignApiConfigModal` by panel/tab, which already matches existing `api-config/flows/*` files.

## Scalability and maintainability

The architecture can support the current single-node deployment. It is not ready for multi-instance without Redis-backed rate limits and lock fail-closed behavior. Maintainability is the larger risk: new operator flows currently copy the previous operator’s files.
