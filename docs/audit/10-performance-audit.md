# Report 10: Performance audit

No runtime profiler, APM, or `EXPLAIN ANALYZE` was available. Findings are code-evident costs, not measured latencies.

## Backend

### Database

- Pool max 20 is reasonable for a single Node process.
- `GET /api/campaigns` loads nested pages, templates, and trackings (`campaigns.service.js` ~298–307). Payload grows with campaign count.
- Analytics campaign endpoint uses many separate `count()` queries.
- Activity logs load `events` relation per page.
- Zero-conversion scan is O(operators) queries.
- Day-report and export paths build large in-memory structures; CSV streaming exists for some postback exports.
- Log export loads **all** campaigns and vendors for labels (`search.service.js` 841–844).

### Redis / cache

- Funnel campaign cache TTL ~600s with explicit invalidation — good.
- Detect result cache 60s — good.
- HTTP rate limiter is in-memory, so it does not protect a multi-instance deploy and can grow without eviction.

### External HTTP

- Partner calls use Axios timeouts in several providers.
- Priority check timeout 12s; test proxy 30s.
- Public detect can fan out to HE + checksub + blocklist on landing.

### Startup

- `initDatabase` runs many sequential `ensure*` queries. Cold start cost grows with patch count.

### Process model

- One PM2 instance. Cron + BullMQ + HTTP share the event loop.
- Delayed checksub runs every minute in-process.

## Frontend

- Route lazy loading is already used (`App.jsx`).
- `apiClient` dedupes identical inflight requests.
- Large page components (1,200–2,100 LOC) increase parse/compile cost even with lazy routes.
- `starterTemplates.js` is a large static payload for the editor route.
- GrapesJS is split into its own chunk in `vite.config.js`.
- Report tables render large client-side lists; pagination exists on some APIs (`postbacks` limit ≤100, logs size ≤200).

## What not to claim

This audit does **not** claim specific millisecond bottlenecks, N+1 counts in production, or memory leak sizes. Those need production traces.

## Highest-value performance work

1. Slim campaign list DTO and add pagination.
2. Scope export label queries to the current user.
3. Move rate limiting to Redis before scaling PM2 instances.
4. Stop startup schema patching once migrations are authoritative.
5. Keep editor templates lazy-loaded.
