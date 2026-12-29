# Report 2: File-by-file audit

Audit date: 29 Dec 2026. Application source was not modified.

## Coverage

| Inventory | Files | LOC | Narrative rule |
|---|---:|---:|---|
| `backend/src` | 203 | 41,684 | Deep notes for every file >250 LOC and every security/duplication file |
| `frontend/src` | 223 | 53,824 | Same |
| `backend/tests` | 6 | 1,205 | Notes for files >250 LOC; all six executed |
| `backend/scripts` | 17 | 4,098 | Notes for files >250 LOC; inventoried, not treated as runtime |

Every inventoried file has a metrics row in the complete tables below. Files at or under 250 LOC without a security/duplication finding are covered by that row: path, LOC, blanks, comments, function/import/export counts, console and empty-catch counts. They were not skipped.

Excluded from inspection as generated or runtime artifacts: `node_modules`, `dist`, logs, uploads. `backend/.env` was not copied into reports.

Uninspected application source files in the inventories above: **none**.

## Method

- Metrics were generated from live files (LOC, blank, comment, logical lines, functions, classes, imports, exports, components, endpoints, consoles, empty catches).
- Narrative notes cite line numbers only where the line was re-read in source.
- Seed page files and CSS files are large because they store HTML/CSS, not because they mix unrelated runtime jobs.

## Deep notes: files over 250 LOC

### `frontend/src/editor/templates/starterTemplates.js` (2549 LOC)

Largest frontend file. Static starter HTML strings for funnel pages. Bundled with the editor route; not lazy-split from TemplateEditor beyond the editor chunk.

### `frontend/src/editor/shell/PropertyPanel.jsx` (2482 LOC)

Entire GrapesJS trait UI: typography, layout, click actions, OTP/DCB fields. 53 functions, 17 inner components. ESLint set-state-in-effect at ~137 and ~1630. Split by trait group.

### `frontend/src/pages/CampaignLogsPage.jsx` (2118 LOC)

God page: exported analytics helpers (~64–823) plus charts, ES toggle, visit tables, vendor filters. Mount effect ~1054–1070 has no abort; empty catch ~1068. Uses Zustand `fetchCampaigns` while Dashboard uses Query.

### `backend/src/modules/partners/helpers/postback-query.js` (2060 LOC)

Largest backend file. Factory `createPostbackQuery` mixes user-scope resolution, list/summary queries, day-report assembly, and CSV streaming. `resolveUserScope` (~99–116) is duplicated in `daily-stats.service.js`. `assertPostbackAccess` uses OR campaign-or-vendor matching (~118–127). List pagination caps `limit` at 100 (~525–526). Day-report paths build large in-memory structures (~812+). Split list vs export vs day-report; do not change query semantics in the same change.

### `frontend/src/components/dashboard/CampaignApiConfigModal.jsx` (1747 LOC)

Single modal for HE, OTP, DCB, checksub, and vendor matrix. Partial split already exists under `api-config/flows/*`. Finish that split.

### `backend/src/modules/otp/otp.service.js` (1664 LOC)

Public WAP OTP plus vendor expose OTP, Redis rate limits, brute-force counters, ES/SQL logging, Orange BF hooks, capping, and approval hold. Send rate limit ~451–478; pending OTP TTL 900s ~608–615. Couples flow, search, capping, approval, and partners. Highest OTP maintenance cost.

### `frontend/src/pages/DashboardPage.jsx` (1387 LOC)

Market KPI dashboard. Mixes Query hooks, charts, and capping modals. Dense tables on small screens.

### `frontend/src/pages/SessionDetailPage.jsx` (1298 LOC)

Visit timeline and event badges. Same mega-table pattern as other report pages. Empty catch present.

### `frontend/src/pages/CampaignDetailPage.jsx` (1295 LOC)

Campaign hub: stats, API docs, flow embed. `loadCampaign` duplicates Query (~167). Ad-hoc `fetch` for a screen URL (~427).

### `frontend/src/editor/utils/overlayStacking.js` (1293 LOC)

WYSIWYG stacking algorithm so buttons/hotspots paint above images. Large because it is one layout contract. Keep together unless splitting by canvas vs live.

### `frontend/src/pages/PostbacksPage.jsx` (1293 LOC)

Postback list, filters, export. Duplicates table/filter chrome with PostbackDayLogs and CampaignLogs.

### `frontend/src/pages/PostbackDayLogsPage.jsx` (1227 LOC)

Day-level postback logs. ESLint disable for set-state-in-effect (~576). Bootstrapping overlaps PostbacksPage (~511–513).

### `frontend/src/components/flow/CampaignFlowBuilder.jsx` (1200 LOC)

XYFlow campaign graph editor. Zustand-heavy. Syncs graph to the server.

### `backend/src/modules/search/search.service.js` (1168 LOC)

Elasticsearch client plus full SQL fallback. `maskPhone` returns the trimmed full number (108–110). `indexEvent` is fire-and-forget (~177–184). First ES error can stick `connectionFailed` (~573–574). `exportLogs` loads every campaign and vendor for labels (841–844), not the current user’s set (PERF-002).

### `backend/scripts/generate-burkina-faso-excel.mjs` (1101 LOC)

One-off Excel generator. 22 console calls. Not part of runtime.

### `backend/src/modules/campaigns/campaigns.service.js` (1069 LOC)

Campaign CRUD, pages, templates, flow JSON, api-config, tracking IDs, Redis cache invalidation (~86–161). `findAll` loads pages.template, trackings.vendor, and marketOperator (298–307) with no pagination (PERF-001). Ownership checks exist on `findOne`. `findByIdForFlow` is intentionally unscoped for the public funnel.

### `frontend/src/editor/TemplateEditor.jsx` (1065 LOC)

GrapesJS init, plugins, save, device layouts. Large mount effect ~260–298. `innerHTML` clears ~273–277. 11 console calls, 3 empty catches.

### `backend/src/modules/flow/universe-dcb-expose.service.js` (1035 LOC)

Vendor DCB expose API and HTML billing screen. Vendor resolution checks campaign assignment (104–137) and does not require an API key (SEC-017). Duplicates WAP DCB confirm/postback/capping paths from `universe-dcb.service.js`.

### `backend/src/modules/analytics/analytics.service.js` (1001 LOC)

Visit events, ES index hook, campaign analytics, activity logs, visit detail. `getCampaignAnalytics` issues many separate `count()` queries (~275–313). Activity logs load `events` relation per page (~652–660). `jsonBoolSql` duplicated with search (~333–342). Empty catch at line 521 per ESLint.

### `backend/src/database/index.js` (981 LOC)

TypeORM DataSource. `synchronize: false` (44). Postgres pool max 20 (47–48). `initDatabase` then runs 20+ `ensure*` DDL patches (53–78) that warn and continue on failure (DB-001). 54 functions; 25 console calls. Dual schema authority with migrations.

### `backend/src/modules/partners/helpers/postback-day-report.js` (841 LOC)

Day-report narrative and formatters. Caps `DAY_REPORT_MAX_NUMBERS = 1500`. CPU/memory heavy for wide date ranges. Overlaps `postback-export.js` formatters.

### `backend/src/modules/flow/orange-bf.service.js` (798 LOC)

Orange BF WAP check/OTP/unsub. Line 653 calls `scheduleDelayedChecksub` with no import (BUG-001, ESLint no-undef). Catch at 659–661 swallows the failure, so delayed checksub never schedules. Multiple empty catches. Default test MSISDN handling at 24–32.

### `backend/src/modules/campaigns/capping.service.js` (787 LOC)

Campaign and vendor conversion caps. Redis period keys with DB fallback. Parallel increment blocks (~161–476). Redis errors are swallowed on some reads. Used from OTP and flow paths.

### `frontend/src/pages/subscription/setupOtpBindings.js` (761 LOC)

Imperative OTP UI inside the shadow root. `innerHTML` for spinners ~448 and ~634.

### `backend/src/modules/flow/asiacell-beecell-expose.service.js` (759 LOC)

Asiacell vendor expose. API key is compared only when the client sends one (129–133) (SEC-019). Parallel WAP service exists in `asiacell-beecell.service.js`.

### `backend/src/modules/analytics/daily-stats.service.js` (751 LOC)

Daily rollup plus dashboard/report queries. `resolveUserScope` (~55–72) duplicates postback-query. `collectDay` runs parallel aggregates (~84–119).

### `backend/scripts/dcb-manual-tester.html` (734 LOC)

Manual DCB tester page. Operational tool.

### `frontend/src/components/flow/verificationModes.js` (719 LOC)

Shared verification-mode definitions and default graphs. Must stay in sync with backend `flows/` and `campaignDetail/flows/`.

### `backend/src/modules/flow/delayed-checksub.worker.js` (716 LOC)

Cron every minute. Lock key is MSISDN (~168), not postback id. `runDelayedChecksubNow` loads by id and calls `processRow(..., { force: true })` with no caller ownership (695–702) (SEC-008). Visit fallback by phone can attach the wrong visit (~400–405). 25 console calls; 4 empty catches.

### `frontend/src/components/flow/FlowCampaignSettings.jsx` (703 LOC)

Flow builder settings sidebar. Returns null at line 83 when campaign is missing, then calls `useMemo` at 156–167 (BUG-003).

### `frontend/src/editor/utils/textSizeAlign.js` (697 LOC)

Button/text live-flow healing. WYSIWYG contract helper.

### `frontend/src/components/dashboard/dcbConfig.js` (689 LOC)

DCB field schemas plus documentation strings. Config and markdown mixed.

### `frontend/src/editor/editor.css` (689 LOC)

Editor chrome overrides for GrapesJS. Stylesheet, not application logic.

### `frontend/src/editor/plugins/canvasEnhancements.js` (686 LOC)

Canvas viewport, alignment, and height-floor behaviors.

### `frontend/src/pages/CacheManagementPage.jsx` (684 LOC)

Admin Redis cache UI. Route is admin-gated. Effect-driven loads.

### `backend/src/modules/flow/he.service.js` (682 LOC)

Header Enrichment providers. `redactSecrets` is a pass-through (140–141). `safeHeadersForLog` copies Authorization as-is (143–146) (SEC-010). Custom HE URLs come from campaign config and are fetched server-side.

### `frontend/src/editor/shell/PriorityChainModal.jsx` (676 LOC)

Editor for canvas priority-chain actions (Layer C).

### `backend/src/modules/flow/universe-dcb.service.js` (653 LOC)

WAP Universe DCB config/pin/confirm/status. Confirm locks mirror the expose service. Public config paths have weak visit requirements on some branches.

### `backend/src/modules/partners/helpers/postback-callback.js` (640 LOC)

Parses operator billing callbacks and updates conversion rows. Public `/api/flow/callback` lands here. Unique MSISDN races are possible under concurrent callbacks.

### `frontend/src/pages/MarketsPage.jsx` (633 LOC)

Market tree and create flows. React Query. Large inline forms.

### `backend/src/database/seed/funnel-pages/universe-dcb.pages.js` (630 LOC)

Static seed HTML for Universe DCB funnel pages. Data, not runtime logic. Size is expected for page templates.

### `backend/src/modules/flow/partner-api.service.js` (585 LOC)

Outbound partner HTTP: checksub, subscribe, blocklist, MSISDN resolve. `resolveSubscribeTemplate` prefers client `subscribeUrl` over campaign `subscribeApi` (99–102) (SEC-006). No private-IP deny list on partner URLs.

### `backend/src/modules/flow/helpers/detect.js` (578 LOC)

Landing HE + checksub + redirect decision. Redis detect cache. Logs redirect metadata that can include MSISDN. Env default redirect (~76–93).

### `frontend/src/pages/subscription/useHeDetect.js` (570 LOC)

Header enrichment and silent-exit detect. 8 console calls. exhaustive-deps disabled ~484.

### `backend/src/modules/flow/flow.controller.js` (568 LOC)

HTTP adapter for all public flow endpoints. Detect and page responses include `debugHeaders` (184–190, 261–266) (SEC-009). Callback idempotency `.catch(() => true)` (531–533) (SEC-016). Universe DCB decoration lives in the controller (~100–181).

### `frontend/src/components/dashboard/api-config/flows/OrangeBfTab.jsx` (555 LOC)

Orange BF API config tab. Overlaps CampaignApiConfigModal.

### `frontend/src/services/api/dcbExpose.js` (546 LOC)

Builds vendor DCB expose URLs, payloads, and markdown guides. Client-side docs generation.

### `frontend/src/index.css` (539 LOC)

Global Tailwind entry and app styles.

### `frontend/src/editor/shell/EditorSidebar.jsx` (526 LOC)

Blocks/layers sidebar. 2 console calls.

### `backend/src/database/seed/funnel-pages/asiacell-beecell.pages.js` (516 LOC)

Static seed HTML for Asiacell funnel pages.

### `frontend/src/pages/subscription/setupDcbBindings.js` (514 LOC)

Imperative DCB button wiring in the shadow root.

### `frontend/src/services/api/otp.js` (509 LOC)

OTP client plus embedded expose URL/docs builders.

### `backend/src/modules/flow/asiacell-beecell.service.js` (497 LOC)

Asiacell WAP JS/PIN/info. `campaignId` comes from the query and is enumerable, which is expected for a public funnel but needs rate limits.

### `frontend/src/pages/subscription/useShadowInteractions.js` (496 LOC)

Shadow click routing. Imports from `flowHelpers` omit `isExternalHttpRedirect` (lines 6–13), then line 287 calls it (BUG-002). Open shadow + layout-only HTML sanitizer.

### `backend/src/modules/flow/orange-bf.provider.js` (494 LOC)

Orange HTTP client, header parsing, OTP rate reserve. URLs come from campaign config.

### `frontend/src/editor/utils/funnelGuide.js` (489 LOC)

Funnel page validation and snippet fragments. Comment says it is kept in sync with backend seed pages.

### `backend/src/modules/flow/helpers/get-page.js` (464 LOC)

Page load, CG redirect on create, checksub on HOME. Redis cache for api_config (~127–134).

### `backend/src/modules/flow/helpers/transition-subscribe-route.js` (464 LOC)

Single-page subscribe with priority-chain-style response rules. Client can send subscribe URL extras that flow into partner HTTP.

### `backend/src/modules/flow/helpers/dcb-expose-screen.js` (458 LOC)

Builds vendor-facing DCB HTML (packs, number, PIN, status poll). Served on a public route. Inline fetch calls same-origin expose APIs.

### `backend/src/modules/partners/helpers/postback-export.js` (456 LOC)

CSV/text export column maps and formatters. Overlaps day-report formatters.

### `frontend/src/components/partners/PostbackExportModal.jsx` (451 LOC)

Postback export UI.

### `frontend/src/pages/subscription/useFlowPages.js` (438 LOC)

Public page fetch/cache/prefetch. Multiple effects; generation counters for races.

### `backend/tests/postback-export-filters.test.js` (431 LOC)

Largest backend test. Covers export filter parsing. Process can hang if Redis stays connected (TEST-001).

### `frontend/src/pages/VendorsPage.jsx` (425 LOC)

Vendor CRUD. Zustand partners slice.

### `frontend/src/pages/subscription/runPriorityChain.js` (422 LOC)

Client priority-chain runner. 28 console calls. Uses fetch against `/api/flow/priority-check`.

### `frontend/src/editor/services/exportSite.js` (417 LOC)

HTML export/preview pipeline. Parses with `innerHTML`. 2 empty catches.

### `backend/src/modules/otp/providers/partner.provider.js` (412 LOC)

Partner OTP HTTP. Send limit reservation. Provider meta can include OTP values that later land in api_call_logs.

### `frontend/src/services/api/campaigns.js` (409 LOC)

Campaign HTTP client and page-type constants.

### `frontend/src/pages/PostbackDetailPage.jsx` (407 LOC)

Single postback view.

### `frontend/src/services/flow/resolvePhoneNumber.js` (406 LOC)

Funnel MSISDN resolution: URL, storage, HE, persist.

### `backend/src/database/seed/funnel-pages/header-injection.pages.js` (399 LOC)

Static seed HTML for header-injection funnel pages.

### `backend/scripts/generate-zain-excel.mjs` (393 LOC)

One-off Excel generator.

### `frontend/src/editor/templates/templateContent.js` (391 LOC)

Generic starter HTML fragments (landing, SaaS, portfolio, etc.).

### `frontend/src/pages/campaignDetail/flows/OrangeBf.js` (390 LOC)

Orange BF campaign-detail docs and expose markdown. Content stored in JS.

### `frontend/src/editor/shell/EditorToolbar.jsx` (389 LOC)

Editor toolbar actions.

### `frontend/src/pages/UsersPage.jsx` (388 LOC)

Admin user management. Query mutations.

### `backend/src/database/seed/funnel-pages/otp-only.pages.js` (386 LOC)

Static seed HTML for OTP-only funnel pages.

### `backend/src/modules/partners/helpers/postback-register.js` (380 LOC)

Creates pending conversion postbacks and indexes events. Public register-postback has weak proof that visitId belongs to the caller (~158–220). Local `maskPhone` helper.

### `backend/src/modules/flow/helpers/checksub-rules.js` (375 LOC)

Parses checksub JSON rules into page or external URL. `missUrl` can drive an open redirect if a campaign is misconfigured.

### `frontend/src/pages/MarketCampaignsPage.jsx` (375 LOC)

Campaign list for one market.

### `backend/src/modules/flow/asiacell-beecell.provider.js` (373 LOC)

Beecell HTTP client. URLs from campaign config.

### `backend/src/modules/markets/markets.service.js` (371 LOC)

User-scoped markets, campaign counts, operator resolution. Operator code clash checks (~216–218) are country-scoped.

### `backend/src/modules/flow/flow-engine.service.js` (363 LOC)

Normalizes `flowConfig` graphs and verification modes. Invalid JSON is warned (~58), not rejected hard.

### `frontend/src/components/flow/CampaignFlowSummary.jsx` (359 LOC)

Read-only flow summary on campaign detail.

### `backend/src/database/seed/funnel-pages/classic.pages.js` (358 LOC)

Static seed HTML for classic funnel pages.

### `frontend/src/pages/CallbackDocsPage.jsx` (354 LOC)

Operator callback documentation page.

### `backend/src/database/seed/funnel-pages/both.pages.js` (352 LOC)

Static seed HTML for BOTH-mode funnel pages.

### `backend/src/modules/test/dummy-dcb.js` (345 LOC)

Dummy DCB fixtures for the public test module. Master PIN `1234`. Redis-backed state. Must not be reachable in production (SEC-003).

### `frontend/src/components/dashboard/CampaignCappingModal.jsx` (345 LOC)

Campaign capping form. Near-duplicate of VendorCappingModal.

### `frontend/src/services/api/flow.js` (335 LOC)

Public funnel HTTP client: page, detect, transition, priority-check.

### `frontend/src/editor/shell/SubscribeRouteModal.jsx` (334 LOC)

Subscribe-route button configuration.

### `frontend/src/components/common/ImageUploadModal.jsx` (332 LOC)

Unused legacy upload UI. Axios to `/api/upload/image`, field `image`, no auth (FE-001). Canonical client is `services/api/upload.js`.

### `backend/src/modules/otp/otp.controller.js` (329 LOC)

Public send/verify plus authenticated test endpoints. Test send returns `rawResponse` (214–225) (SEC-024).

### `frontend/src/store/slices/campaignSlice.js` (328 LOC)

Zustand campaign cache. Overlaps React Query (`useCampaignQueries.js`).

### `frontend/src/components/dashboard/VendorCappingModal.jsx` (321 LOC)

Vendor capping form. Fetch on open (~32–34). Duplicate of campaign capping modal.

### `frontend/src/components/dashboard/api-config/flows/AsiacellBeecellTab.jsx` (312 LOC)

Asiacell API config tab.

### `backend/src/modules/partners/helpers/postback-forward.js` (309 LOC)

HTTP fire of vendor postback URLs. Server-side fetch of admin-configured URLs.

### `backend/src/common/services/redis.service.js` (308 LOC)

Singleton ioredis. get/set/del swallow errors. `setNx` returns true if the client is missing or SET throws (62–75) (SEC-015). Admin flush/scan helpers.

### `backend/src/database/migrations/1790000000000-MarketsCountryOperator.js` (308 LOC)

Markets/country/operator schema migration. Large because it backfills denormalized campaign labels.

### `frontend/src/editor/services/flowRuntimeCss.js` (303 LOC)

Shared WYSIWYG runtime CSS for canvas and live funnel.

### `backend/src/database/seed/funnel-pages/orange-bf.pages.js` (300 LOC)

Static seed HTML for Orange BF funnel pages.

### `backend/src/modules/alerts/alerts.service.js` (298 LOC)

Telegram/email dispatch and zero-conversion detection. Settings response includes `telegramBotToken` (74) (SEC-012). Zero-conversion scan loops operators (~248–280).

### `backend/tests/asiacell-beecell-expose.test.js` (298 LOC)

Asiacell expose unit tests. Same Redis hang risk.

### `frontend/src/services/flow/dcbStageUi.js` (295 LOC)

DCB stage visibility helpers. Empty catches at 226 and 293.

### `frontend/src/editor/utils/textContent.js` (289 LOC)

Text component configuration helpers.

### `frontend/src/pages/subscription/SubscriptionPage.jsx` (289 LOC)

Public `/subscription` shell: HE detect, page load, shadow host, overlays. Many refs; no route-level error boundary.

### `frontend/src/services/api/partners.js` (282 LOC)

Vendor and postback HTTP. Export uses AbortController (~211+).

### `backend/src/modules/flow/helpers/campaign.js` (280 LOC)

Public campaign resolve and Redis cache. `DEFAULT_SERVICE_REDIRECT_URL` env (~68).

### `frontend/src/components/flow/startConfig.js` (279 LOC)

START-node landing checks persisted on flowConfig.

### `frontend/src/editor/plugins/dragAndDrop.js` (279 LOC)

Custom GrapesJS drag/drop and layer mounting.

### `backend/src/modules/flow/helpers/transition-confirm.js` (277 LOC)

CONFIRM transition plus subscribe HTTP. Honors subscribe URL override from the client.

### `frontend/src/editor/shell/ContextualFormatBar.jsx` (276 LOC)

Floating format bar.

### `backend/src/modules/otp/helpers/approval-control.js` (274 LOC)

Payout approval Redis Lua and keys. Product hold logic; do not treat fail-open payout as a cleanup target without a product decision.

### `frontend/src/editor/utils/inputRestrictions.js` (273 LOC)

MSISDN/input masks for editor and live funnel.

### `backend/src/modules/flow/helpers/universe-dcb-normalizer.js` (272 LOC)

Normalizes Universe DCB partner responses into internal outcomes.

### `frontend/src/pages/subscription/setupAsiacellBindings.js` (271 LOC)

Asiacell PIN/session bindings in the shadow root.

### `backend/scripts/test-dcb-gateway.js` (269 LOC)

CLI DCB gateway tester. 46 console calls.

### `frontend/src/editor/utils/styleUtils.js` (267 LOC)

HTML/CSS transforms. `innerHTML` ~125+.

### `backend/scripts/e2e-start-config-flow.mjs` (266 LOC)

E2E script for startConfig detect gates. Hits a running API; not run in this audit.

### `backend/src/modules/flow/universe-dcb.provider.js` (260 LOC)

Axios client for Universe DCB operator endpoints from `dcbConfigJson`.

### `backend/src/modules/flow/helpers/transition-home.js` (257 LOC)

HOME SUBSCRIBE transition. External redirect can come from checksub rules.

### `backend/src/database/migrations/1770000000000-AddPartnersFlowAndAttribution.js` (253 LOC)

Partners, flow, and attribution schema. Early high-volume tables added here.

### `frontend/src/components/ui/SearchableSelect.jsx` (251 LOC)

Combobox primitive. Partial keyboard/a11y coverage.


## Security, duplication, and mixed-responsibility files at or under 250 LOC

These files are below the 250-LOC narrative threshold but carry confirmed issues. Metrics rows are in the complete table.

| Path | LOC | Finding |
|---|---:|---|
| `backend/src/config/configuration.js` | 115 | JWT secret fallback `fallback_secret_key` (line 32) (SEC-001). No env schema. |
| `backend/src/common/middleware/auth.middleware.js` | 61 | Duplicate JWT fallback (line 6) (SEC-002). `decodeToken` does not verify (20–25). |
| `backend/src/app.js` | 106 | No Helmet. CORS always allows localhost. Swagger `paths: {}` (91). |
| `backend/src/server.js` | 45 | Starts workers; no SIGTERM shutdown (29–37) (JOB-001). |
| `backend/src/routes/index.js` | 42 | Mounts public `/api/test` with no env gate. |
| `backend/src/modules/test/test.routes.js` | 29 | All routes unauthenticated (SEC-003). |
| `backend/src/modules/test/test.controller.js` | 191 | SSRF proxy (147–165) (SEC-004). Dummy OTP returned in JSON. |
| `backend/src/modules/test/dummy-asiacell.js` | 205 | Mock gateway; default PIN `1234`. |
| `backend/src/modules/flow/helpers/priority.controller.js` | 146 | Public SSRF GET of caller URL (35–107) (SEC-005). Lives under `helpers/` despite being a controller. |
| `backend/src/modules/flow/helpers/pack-url.js` | 132 | Subscribe override allows any http(s) URL; only blocks javascript:/data: (125–131). |
| `backend/src/modules/flow/helpers/visit.js` | 211 | Client `visitId` is reused if it exists and `campaignId` matches (78–83); there is no cookie/HMAC proof the caller owns that visit (SEC-025). Redis visit lock. |
| `backend/src/modules/flow/flow.routes.js` | 105 | GET detect/entry/page have no rate limit (7–11) (SEC-013). |
| `backend/src/modules/flow/api-call-log.service.js` | 118 | `maskPhone` does not mask (13–16) (SEC-011). |
| `backend/src/modules/flow/orange-bf-expose.service.js` | 185 | API key optional (37–46) (SEC-018). |
| `backend/src/modules/flow/helpers/request.util.js` | 92 | `HE_DUMMY_MSISDN` can apply with a warning. |
| `backend/src/modules/templates/templates.controller.js` | 42 | `GET /:id` uses unsigned decode (16–27) (SEC-007). |
| `backend/src/modules/templates/templates.service.js` | 81 | Create honors `isPrebuilt` from body (52–57) (SEC-023). Ownership check on read (43–47). |
| `backend/src/modules/partners/partners.controller.js` | 133 | `runChecksubNow` skips ownership (84–87) (SEC-008). Duplicate unused import of `runDelayedChecksubNow`. |
| `backend/src/modules/upload/upload.routes.js` | 21 | Multer memory, `image/*` only, no size cap (6–14) (SEC-021). |
| `backend/src/modules/upload/upload.service.js` | 115 | S3 → Cloudinary → local non-prod (75–98). |
| `backend/src/modules/auth/auth.routes.js` | 13 | Login/register have no rate limit (SEC-014). |
| `backend/src/modules/alerts/alerts.routes.js` | 14 | JWT only, not admin-only, while settings return a bot token. |
| `backend/src/common/guards/public-rate-limit.guard.js` | 111 | In-memory Map limiter (JOB-002). Keys off `X-Forwarded-For`. |
| `backend/src/database/migrations/1820000000000-AddPostbacksAndHe.js` | 94 | `conversion_postbacks` created without FKs (51–70) (DB-002). |
| `backend/src/database/migrations/1830000000000-AddRcidAndApiCallLogs.js` | 94 | `api_call_logs` created without FKs (43–58) (DB-003). |
| `backend/src/database/entities/conversion-postback.entity.js` | 187 | Global unique MSISDN (173–178) (DB-004). |
| `backend/src/modules/logs/logs.controller.js` | 188 | Campaign/market filter assembly repeated ~62–186. |
| `backend/src/modules/otp/helpers/payout.js` | 32 | Payout hold fail-opens if Redis is down (~15–16). Product behavior; flag only. |
| `frontend/src/services/api/client.js` | 114 | JWT in `localStorage` (7–16) (SEC-022). No global 401 clear. |
| `frontend/src/pages/LoginPage.jsx` | 110 | `window.location.reload()` after login (line 27). |
| `frontend/src/editor/services/wysiwygContract.js` | 155 | `sanitizeSavedPageHtml` is layout-only (112–139). |
| `frontend/src/pages/subscription/shadowDom.js` | 131 | Injects sanitized-for-layout HTML into open shadow root. |
| `frontend/src/pages/subscription/flowHelpers.js` | 177 | Defines `isExternalHttpRedirect` (83–85); sibling hook does not import it. |
| `frontend/src/components/common/GlobalErrorBoundary.jsx` | 85 | `setSafeMode` missing (43–52). |
| `frontend/src/components/common/ErrorBoundary.jsx` | 27 | Unused. |
| `frontend/src/components/common/ImageContainer.jsx` | 154 | Unused with ImageUploadModal. |
| `frontend/src/components/common/Modal.jsx` | 42 | No dialog role, focus trap, or Escape. |
| `frontend/src/app/App.jsx` | 135 | Catch-all redirects to dashboard (line 121). Skip link present (64–66). |
| `frontend/src/pages/FlowBuilderPage.jsx` | 62 | Always redirects to campaign detail. |
| `frontend/src/hooks/queries/useCampaignQueries.js` | 82 | Writes Query results back into Zustand. |
| `frontend/src/pages/SubscriptionPage.jsx` | 2 | Harmless re-export shim. |


## Backend tests and scripts

Six `node:test` files exist. `postback-export-filters.test.js` (431) and `asiacell-beecell-expose.test.js` (298) are the only tests over 250 LOC. Remaining tests: `postback-callback-payout.test.js` (213), `asiacell-mock-e2e.test.js` (106), `asiacell-beecell.provider.test.js` (101), `asiacell-callback.test.js` (56).

Scripts are operational. E2E scripts were not executed against live partner APIs. `generate-zain-pdf.mjs` is the only consumer of `pdfkit`.

## Complete metrics tables

Copied from the inventory run on 29 Dec 2026. Size buckets: `>500`, `401-500`, `251-400`, `151-250`, `1-150`.


## Backend src (203 files)

| Path | Ext | LOC | Blank | Comment | Logical | Fns | Classes | Imports | Exports | Components | Endpoints | Consoles | EmptyCatch | Size |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `backend/src/modules/partners/helpers/postback-query.js` | .js | 2060 | 110 | 24 | 1926 | 26 | 0 | 13 | 1 | 0 | 0 | 1 | 0 | >500 |
| `backend/src/modules/otp/otp.service.js` | .js | 1664 | 136 | 37 | 1491 | 33 | 0 | 23 | 2 | 0 | 0 | 6 | 0 | >500 |
| `backend/src/modules/search/search.service.js` | .js | 1168 | 92 | 5 | 1071 | 32 | 0 | 11 | 2 | 1 | 0 | 6 | 0 | >500 |
| `backend/src/modules/campaigns/campaigns.service.js` | .js | 1069 | 88 | 13 | 968 | 35 | 0 | 12 | 2 | 0 | 0 | 2 | 0 | >500 |
| `backend/src/modules/flow/universe-dcb-expose.service.js` | .js | 1035 | 64 | 4 | 967 | 37 | 0 | 24 | 2 | 0 | 0 | 4 | 0 | >500 |
| `backend/src/modules/analytics/analytics.service.js` | .js | 1001 | 77 | 19 | 905 | 33 | 0 | 18 | 2 | 0 | 0 | 0 | 1 | >500 |
| `backend/src/database/index.js` | .js | 981 | 36 | 35 | 910 | 54 | 0 | 4 | 4 | 0 | 0 | 25 | 0 | >500 |
| `backend/src/modules/partners/helpers/postback-day-report.js` | .js | 841 | 49 | 6 | 786 | 26 | 0 | 4 | 24 | 0 | 0 | 0 | 0 | >500 |
| `backend/src/modules/flow/orange-bf.service.js` | .js | 798 | 64 | 15 | 719 | 9 | 0 | 17 | 2 | 0 | 0 | 3 | 11 | >500 |
| `backend/src/modules/campaigns/capping.service.js` | .js | 787 | 67 | 49 | 671 | 20 | 0 | 7 | 6 | 0 | 0 | 8 | 0 | >500 |
| `backend/src/modules/flow/asiacell-beecell-expose.service.js` | .js | 759 | 58 | 1 | 700 | 15 | 0 | 20 | 2 | 0 | 0 | 3 | 0 | >500 |
| `backend/src/modules/analytics/daily-stats.service.js` | .js | 751 | 49 | 2 | 700 | 25 | 0 | 15 | 2 | 0 | 0 | 1 | 0 | >500 |
| `backend/src/modules/flow/delayed-checksub.worker.js` | .js | 716 | 62 | 67 | 587 | 11 | 0 | 16 | 5 | 0 | 0 | 25 | 4 | >500 |
| `backend/src/modules/flow/he.service.js` | .js | 682 | 53 | 77 | 552 | 21 | 0 | 5 | 2 | 0 | 0 | 3 | 0 | >500 |
| `backend/src/modules/flow/universe-dcb.service.js` | .js | 653 | 27 | 7 | 619 | 21 | 0 | 13 | 2 | 0 | 0 | 3 | 0 | >500 |
| `backend/src/modules/partners/helpers/postback-callback.js` | .js | 640 | 35 | 10 | 595 | 22 | 0 | 11 | 3 | 0 | 0 | 1 | 0 | >500 |
| `backend/src/database/seed/funnel-pages/universe-dcb.pages.js` | .js | 630 | 49 | 12 | 569 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | >500 |
| `backend/src/modules/flow/partner-api.service.js` | .js | 585 | 28 | 16 | 541 | 17 | 0 | 5 | 2 | 0 | 0 | 5 | 0 | >500 |
| `backend/src/modules/flow/helpers/detect.js` | .js | 578 | 44 | 22 | 512 | 3 | 0 | 14 | 1 | 0 | 0 | 1 | 0 | >500 |
| `backend/src/modules/flow/flow.controller.js` | .js | 568 | 42 | 5 | 521 | 1 | 0 | 15 | 1 | 0 | 0 | 0 | 0 | >500 |
| `backend/src/database/seed/funnel-pages/asiacell-beecell.pages.js` | .js | 516 | 26 | 7 | 483 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | >500 |
| `backend/src/modules/flow/asiacell-beecell.service.js` | .js | 497 | 32 | 1 | 464 | 7 | 0 | 13 | 3 | 0 | 0 | 7 | 0 | 401-500 |
| `backend/src/modules/flow/orange-bf.provider.js` | .js | 494 | 47 | 0 | 447 | 5 | 0 | 4 | 6 | 0 | 0 | 0 | 0 | 401-500 |
| `backend/src/modules/flow/helpers/get-page.js` | .js | 464 | 34 | 12 | 418 | 2 | 0 | 13 | 1 | 0 | 0 | 0 | 0 | 401-500 |
| `backend/src/modules/flow/helpers/transition-subscribe-route.js` | .js | 464 | 28 | 13 | 423 | 8 | 0 | 8 | 1 | 0 | 0 | 2 | 0 | 401-500 |
| `backend/src/modules/flow/helpers/dcb-expose-screen.js` | .js | 458 | 22 | 5 | 431 | 24 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 401-500 |
| `backend/src/modules/partners/helpers/postback-export.js` | .js | 456 | 34 | 0 | 422 | 21 | 0 | 2 | 25 | 0 | 0 | 0 | 0 | 401-500 |
| `backend/src/modules/otp/providers/partner.provider.js` | .js | 412 | 31 | 4 | 377 | 13 | 0 | 3 | 2 | 0 | 0 | 5 | 0 | 401-500 |
| `backend/src/database/seed/funnel-pages/header-injection.pages.js` | .js | 399 | 25 | 3 | 371 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/database/seed/funnel-pages/otp-only.pages.js` | .js | 386 | 28 | 3 | 355 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/modules/partners/helpers/postback-register.js` | .js | 380 | 36 | 14 | 330 | 11 | 0 | 12 | 4 | 0 | 0 | 3 | 0 | 251-400 |
| `backend/src/modules/flow/helpers/checksub-rules.js` | .js | 375 | 39 | 25 | 311 | 13 | 0 | 1 | 7 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/modules/flow/asiacell-beecell.provider.js` | .js | 373 | 18 | 1 | 354 | 17 | 0 | 2 | 3 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/modules/markets/markets.service.js` | .js | 371 | 36 | 1 | 334 | 13 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/modules/flow/flow-engine.service.js` | .js | 363 | 43 | 21 | 299 | 19 | 0 | 3 | 3 | 0 | 0 | 1 | 0 | 251-400 |
| `backend/src/database/seed/funnel-pages/classic.pages.js` | .js | 358 | 20 | 1 | 337 | 3 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/database/seed/funnel-pages/both.pages.js` | .js | 352 | 27 | 3 | 322 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/modules/test/dummy-dcb.js` | .js | 345 | 28 | 0 | 317 | 18 | 0 | 1 | 9 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/modules/otp/otp.controller.js` | .js | 329 | 23 | 1 | 305 | 3 | 0 | 5 | 1 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/modules/partners/helpers/postback-forward.js` | .js | 309 | 22 | 1 | 286 | 5 | 0 | 9 | 1 | 0 | 0 | 2 | 0 | 251-400 |
| `backend/src/common/services/redis.service.js` | .js | 308 | 13 | 4 | 291 | 3 | 0 | 2 | 2 | 0 | 0 | 4 | 0 | 251-400 |
| `backend/src/database/migrations/1790000000000-MarketsCountryOperator.js` | .js | 308 | 31 | 2 | 275 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/database/seed/funnel-pages/orange-bf.pages.js` | .js | 300 | 5 | 8 | 287 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/modules/alerts/alerts.service.js` | .js | 298 | 34 | 4 | 260 | 15 | 0 | 9 | 2 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/modules/flow/helpers/campaign.js` | .js | 280 | 24 | 8 | 248 | 11 | 0 | 8 | 1 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/modules/flow/helpers/transition-confirm.js` | .js | 277 | 15 | 1 | 261 | 1 | 0 | 8 | 1 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/modules/otp/helpers/approval-control.js` | .js | 274 | 34 | 2 | 238 | 13 | 0 | 3 | 10 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/modules/flow/helpers/universe-dcb-normalizer.js` | .js | 272 | 15 | 5 | 252 | 7 | 0 | 0 | 4 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/modules/flow/universe-dcb.provider.js` | .js | 260 | 14 | 0 | 246 | 8 | 0 | 3 | 3 | 0 | 0 | 1 | 0 | 251-400 |
| `backend/src/modules/flow/helpers/transition-home.js` | .js | 257 | 14 | 0 | 243 | 1 | 0 | 7 | 1 | 0 | 0 | 1 | 0 | 251-400 |
| `backend/src/database/migrations/1770000000000-AddPartnersFlowAndAttribution.js` | .js | 253 | 14 | 2 | 237 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 251-400 |
| `backend/src/database/migrations/1730000000000-InitialSchema.js` | .js | 225 | 16 | 1 | 208 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/src/database/seed/funnel-pages/cg-home.pages.js` | .js | 220 | 13 | 3 | 204 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/src/modules/flow/helpers/transition-otp.js` | .js | 215 | 19 | 2 | 194 | 1 | 0 | 7 | 1 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/src/modules/flow/helpers/visit.js` | .js | 211 | 17 | 10 | 184 | 9 | 0 | 10 | 1 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/src/modules/test/dummy-asiacell.js` | .js | 205 | 21 | 1 | 183 | 7 | 0 | 1 | 2 | 0 | 0 | 1 | 0 | 151-250 |
| `backend/src/modules/flow/helpers/page-response.js` | .js | 198 | 13 | 3 | 182 | 8 | 0 | 7 | 2 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/src/modules/test/test.controller.js` | .js | 191 | 15 | 0 | 176 | 3 | 0 | 4 | 1 | 0 | 0 | 1 | 0 | 151-250 |
| `backend/src/modules/logs/logs.controller.js` | .js | 188 | 12 | 0 | 176 | 1 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/src/database/entities/conversion-postback.entity.js` | .js | 187 | 4 | 10 | 173 | 0 | 1 | 1 | 3 | 2 | 0 | 0 | 0 | 151-250 |
| `backend/src/modules/flow/orange-bf-expose.service.js` | .js | 185 | 31 | 0 | 154 | 3 | 0 | 8 | 2 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/src/modules/alerts/zero-conversion-alert.worker.js` | .js | 182 | 24 | 0 | 158 | 7 | 0 | 4 | 3 | 0 | 0 | 6 | 0 | 151-250 |
| `backend/src/modules/partners/helpers/report-filters.js` | .js | 182 | 13 | 0 | 169 | 9 | 0 | 2 | 12 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/src/modules/analytics/helpers/daily-stats.js` | .js | 181 | 13 | 0 | 168 | 11 | 0 | 0 | 13 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/src/database/entities/campaign.entity.js` | .js | 177 | 3 | 11 | 163 | 0 | 1 | 1 | 2 | 1 | 0 | 0 | 0 | 151-250 |
| `backend/src/database/entities/visit.entity.js` | .js | 164 | 4 | 6 | 154 | 0 | 1 | 1 | 3 | 2 | 0 | 0 | 0 | 151-250 |
| `backend/src/modules/otp/helpers/conversion.js` | .js | 164 | 10 | 15 | 139 | 6 | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/src/modules/flow/helpers/routing.js` | .js | 160 | 19 | 2 | 139 | 8 | 0 | 8 | 1 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/src/modules/flow/helpers/universe-dcb-runtime.js` | .js | 160 | 12 | 2 | 146 | 6 | 0 | 1 | 6 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/src/modules/users/users.service.js` | .js | 160 | 19 | 0 | 141 | 10 | 0 | 3 | 2 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/src/modules/auth/auth.service.js` | .js | 153 | 19 | 1 | 133 | 7 | 0 | 3 | 2 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/src/modules/flow/helpers/funnel-layout.js` | .js | 148 | 13 | 30 | 105 | 10 | 0 | 2 | 10 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/priority.controller.js` | .js | 146 | 8 | 4 | 134 | 4 | 0 | 3 | 1 | 0 | 0 | 2 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/transition.js` | .js | 146 | 15 | 2 | 129 | 2 | 0 | 10 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/orange-bf-normalizer.js` | .js | 144 | 12 | 16 | 116 | 1 | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/seed/funnel-pages/none.pages.js` | .js | 140 | 9 | 2 | 129 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/entities/api-call-log.entity.js` | .js | 135 | 4 | 0 | 131 | 0 | 1 | 1 | 3 | 2 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/entities/campaign-page.entity.js` | .js | 133 | 8 | 1 | 124 | 1 | 1 | 1 | 7 | 2 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/otp/helpers/failure-reason.js` | .js | 133 | 12 | 20 | 101 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/partners/partners.controller.js` | .js | 133 | 17 | 0 | 116 | 0 | 0 | 8 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/pack-url.js` | .js | 132 | 14 | 14 | 104 | 10 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/admin/admin.service.js` | .js | 129 | 16 | 1 | 112 | 5 | 0 | 1 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/partners/partners.service.js` | .js | 122 | 14 | 1 | 107 | 9 | 0 | 2 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/universe-dcb-purchase-types.js` | .js | 121 | 9 | 7 | 105 | 6 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/api-call-log.service.js` | .js | 118 | 14 | 5 | 99 | 6 | 0 | 3 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/config/configuration.js` | .js | 115 | 3 | 8 | 104 | 0 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1860000000000-TrackingCampidAndVendorCampid.js` | .js | 115 | 8 | 10 | 97 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/upload/upload.service.js` | .js | 115 | 15 | 0 | 100 | 5 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1990000000000-AddDelayedChecksubColumns.js` | .js | 112 | 5 | 11 | 96 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/flows/Both.js` | .js | 112 | 7 | 1 | 104 | 0 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/common/guards/public-rate-limit.guard.js` | .js | 111 | 10 | 4 | 97 | 2 | 0 | 2 | 1 | 0 | 0 | 2 | 0 | 1-150 |
| `backend/src/database/entities/campaign-tracking.entity.js` | .js | 110 | 3 | 1 | 106 | 0 | 1 | 1 | 2 | 1 | 0 | 0 | 0 | 1-150 |
| `backend/src/app.js` | .js | 106 | 14 | 2 | 90 | 1 | 0 | 10 | 1 | 0 | 10 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1810000000000-SchemaCleanup.js` | .js | 105 | 14 | 15 | 76 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/flow.routes.js` | .js | 105 | 7 | 5 | 93 | 0 | 0 | 3 | 1 | 0 | 44 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1990000000001-AddVendorCapping.js` | .js | 104 | 4 | 9 | 91 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/flows/HeaderInjection.js` | .js | 104 | 6 | 1 | 97 | 0 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1980000000000-AddCampaignCapping.js` | .js | 103 | 4 | 8 | 91 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/2000000000001-AddMarketZeroConvAlerts.js` | .js | 103 | 8 | 5 | 90 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/campaigns/campaigns.controller.js` | .js | 103 | 13 | 0 | 90 | 0 | 0 | 2 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/seed/default-funnel-pages.js` | .js | 100 | 7 | 2 | 91 | 3 | 0 | 2 | 3 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/markets/helpers/tracking-id.util.js` | .js | 98 | 12 | 8 | 78 | 7 | 0 | 1 | 7 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/flows/OtpOnly.js` | .js | 97 | 8 | 1 | 88 | 0 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1820000000000-AddPostbacksAndHe.js` | .js | 94 | 6 | 8 | 80 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1830000000000-AddRcidAndApiCallLogs.js` | .js | 94 | 7 | 5 | 82 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/common/access-log.js` | .js | 93 | 10 | 5 | 78 | 6 | 0 | 3 | 6 | 0 | 0 | 1 | 0 | 1-150 |
| `backend/src/database/entities/api-config.entity.js` | .js | 93 | 3 | 2 | 88 | 0 | 1 | 1 | 2 | 1 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/request.util.js` | .js | 92 | 9 | 17 | 66 | 4 | 0 | 2 | 4 | 0 | 0 | 1 | 0 | 1-150 |
| `backend/src/modules/partners/helpers/postback-day-report-file.js` | .js | 92 | 8 | 4 | 80 | 7 | 0 | 5 | 6 | 0 | 0 | 1 | 0 | 1-150 |
| `backend/src/database/migrations/1930000000000-AddDailyStats.js` | .js | 91 | 5 | 5 | 81 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/partners/postback.service.js` | .js | 90 | 10 | 4 | 76 | 9 | 0 | 12 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1780000000000-CampaignMultipleVendors.js` | .js | 89 | 11 | 2 | 76 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/upload/helpers/s3-upload.service.js` | .js | 89 | 14 | 0 | 75 | 7 | 0 | 3 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/users/users.controller.js` | .js | 89 | 9 | 0 | 80 | 0 | 0 | 4 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/flow.service.js` | .js | 87 | 10 | 11 | 66 | 5 | 0 | 12 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/partners/helpers/expose-postback.js` | .js | 85 | 4 | 4 | 77 | 1 | 0 | 6 | 1 | 0 | 0 | 1 | 0 | 1-150 |
| `backend/src/database/migrations/1760000000002-AddOtpConfigAndColumns.js` | .js | 84 | 5 | 0 | 79 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/markets/markets.controller.js` | .js | 84 | 8 | 0 | 76 | 0 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1870000000000-UniqueMsisdnOnPostbacks.js` | .js | 83 | 7 | 5 | 71 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/entities/index.js` | .js | 82 | 3 | 5 | 74 | 0 | 0 | 16 | 17 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1780000000001-CampaignTrackings.js` | .js | 81 | 9 | 6 | 66 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/templates/templates.service.js` | .js | 81 | 11 | 0 | 70 | 7 | 0 | 2 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/entities/daily-stat.entity.js` | .js | 75 | 3 | 5 | 67 | 0 | 1 | 1 | 2 | 1 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/flows/OrangeBf.js` | .js | 74 | 5 | 9 | 60 | 0 | 0 | 2 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/entities/alert-setting.entity.js` | .js | 72 | 4 | 0 | 68 | 0 | 1 | 1 | 3 | 2 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/entities/affiliate.entity.js` | .js | 70 | 3 | 0 | 67 | 0 | 1 | 1 | 2 | 1 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/entities/visit-event.entity.js` | .js | 69 | 4 | 0 | 65 | 0 | 1 | 1 | 3 | 2 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/entities/operator.entity.js` | .js | 68 | 3 | 0 | 65 | 0 | 1 | 1 | 2 | 1 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/cg-redirect-log.js` | .js | 68 | 7 | 4 | 57 | 1 | 0 | 4 | 1 | 0 | 0 | 1 | 0 | 1-150 |
| `backend/src/database/migrations/2000000000000-AddChargeFieldsOnPostbacks.js` | .js | 67 | 7 | 3 | 57 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/common/zoned-day.js` | .js | 66 | 8 | 1 | 57 | 4 | 0 | 0 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/auth/auth.controller.js` | .js | 66 | 5 | 0 | 61 | 0 | 0 | 5 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/partners/helpers/operator-callback-status.js` | .js | 66 | 8 | 1 | 57 | 5 | 0 | 0 | 7 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/entities/vendor.entity.js` | .js | 65 | 3 | 0 | 62 | 0 | 1 | 1 | 2 | 1 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/partners/helpers/postback-template.js` | .js | 65 | 6 | 1 | 58 | 5 | 0 | 1 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/flows/UniverseDcb.js` | .js | 64 | 3 | 4 | 57 | 0 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/search/helpers/funnel-compare.js` | .js | 63 | 6 | 0 | 57 | 4 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/flows/AsiacellBeecell.js` | .js | 62 | 5 | 0 | 57 | 0 | 0 | 2 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/common/middleware/auth.middleware.js` | .js | 61 | 6 | 5 | 50 | 5 | 0 | 2 | 3 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/upload/helpers/local-upload.service.js` | .js | 60 | 10 | 0 | 50 | 5 | 0 | 4 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/otp/providers/sms-provider.manager.js` | .js | 59 | 11 | 5 | 43 | 6 | 0 | 1 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1920000000000-NullableMsisdnOnPostbacks.js` | .js | 58 | 4 | 4 | 50 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/otp/helpers/send-limit.js` | .js | 57 | 5 | 3 | 49 | 2 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/start-config.js` | .js | 54 | 8 | 5 | 41 | 7 | 0 | 1 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/transition-confirm-otp.js` | .js | 54 | 5 | 4 | 45 | 1 | 0 | 5 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/entities/country.entity.js` | .js | 52 | 3 | 0 | 49 | 0 | 1 | 1 | 2 | 1 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1960000000000-AddOperatorStatusOnPostbacks.js` | .js | 52 | 5 | 3 | 44 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/seed/prebuilt-templates.json` | .json | 52 | 1 | 0 | 51 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/universe-dcb-log.js` | .js | 51 | 3 | 0 | 48 | 3 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/entities/user.entity.js` | .js | 48 | 3 | 0 | 45 | 0 | 1 | 1 | 2 | 1 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1760000000001-AddOtpRequests.js` | .js | 48 | 4 | 1 | 43 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/flows/None.js` | .js | 48 | 6 | 1 | 41 | 1 | 0 | 2 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/flows/conversion-rule.js` | .js | 48 | 4 | 14 | 30 | 3 | 0 | 0 | 3 | 1 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/flows/index.js` | .js | 46 | 6 | 9 | 31 | 3 | 0 | 8 | 4 | 1 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/partners/helpers/campaign-market.js` | .js | 46 | 3 | 1 | 42 | 3 | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/flows/graph.js` | .js | 45 | 8 | 0 | 37 | 4 | 0 | 1 | 7 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/server.js` | .js | 45 | 7 | 0 | 38 | 1 | 0 | 8 | 0 | 0 | 0 | 7 | 0 | 1-150 |
| `backend/src/modules/analytics/analytics.controller.js` | .js | 44 | 5 | 0 | 39 | 0 | 0 | 2 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/entities/template.entity.js` | .js | 43 | 3 | 0 | 40 | 0 | 1 | 1 | 2 | 1 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1950000000000-AddTrackingPayoutPercent.js` | .js | 42 | 6 | 3 | 33 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/seed/templates-seed.service.js` | .js | 42 | 6 | 0 | 36 | 1 | 0 | 4 | 1 | 0 | 0 | 2 | 0 | 1-150 |
| `backend/src/modules/flow/flows/CgHome.js` | .js | 42 | 4 | 1 | 37 | 0 | 0 | 2 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/templates/templates.controller.js` | .js | 42 | 6 | 0 | 36 | 0 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/routes/index.js` | .js | 42 | 2 | 10 | 30 | 1 | 0 | 14 | 1 | 0 | 14 | 0 | 0 | 1-150 |
| `backend/src/common/admin.js` | .js | 41 | 8 | 0 | 33 | 6 | 0 | 1 | 7 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1970000000000-AddOperatorStatusJsonOnDailyStats.js` | .js | 41 | 5 | 3 | 33 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1890000000000-AddPostbackRegisterAt.js` | .js | 39 | 4 | 6 | 29 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/dcb-expose-inbound.js` | .js | 38 | 5 | 1 | 32 | 1 | 0 | 2 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/upload/upload.controller.js` | .js | 38 | 5 | 0 | 33 | 0 | 0 | 2 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1800000000000-CampaignTrackingActive.js` | .js | 37 | 7 | 0 | 30 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1900000000000-AddChecksubConfigJson.js` | .js | 37 | 4 | 4 | 29 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1840000000000-AddSuccessRedirectUrl.js` | .js | 36 | 4 | 3 | 29 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1850000000000-AddUserStatus.js` | .js | 36 | 4 | 3 | 29 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1880000000000-AddSuccessRedirectMode.js` | .js | 36 | 4 | 3 | 29 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1910000000000-AddFunnelLayout.js` | .js | 36 | 4 | 3 | 29 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/analytics/analytics.scheduler.js` | .js | 35 | 6 | 0 | 29 | 2 | 0 | 2 | 2 | 0 | 0 | 4 | 0 | 1-150 |
| `backend/src/modules/otp/otp.routes.js` | .js | 35 | 7 | 4 | 24 | 0 | 0 | 4 | 1 | 0 | 18 | 0 | 0 | 1-150 |
| `backend/src/modules/admin/admin.controller.js` | .js | 33 | 5 | 0 | 28 | 0 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/otp/helpers/payout.js` | .js | 32 | 5 | 5 | 22 | 3 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/otp/helpers/expose-visit.js` | .js | 31 | 5 | 1 | 25 | 4 | 0 | 1 | 3 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/database/migrations/1940000000000-AddDcbConfigJson.js` | .js | 30 | 3 | 4 | 23 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/test/test.routes.js` | .js | 29 | 5 | 1 | 23 | 0 | 0 | 2 | 1 | 0 | 19 | 0 | 0 | 1-150 |
| `backend/src/modules/markets/markets.routes.js` | .js | 27 | 5 | 0 | 22 | 0 | 0 | 3 | 1 | 0 | 8 | 0 | 0 | 1-150 |
| `backend/src/common/services/variable-resolver.service.js` | .js | 26 | 6 | 0 | 20 | 2 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/click-id.js` | .js | 26 | 4 | 5 | 17 | 1 | 0 | 1 | 2 | 1 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/partners/partners.routes.js` | .js | 25 | 6 | 0 | 19 | 0 | 0 | 3 | 1 | 0 | 14 | 0 | 0 | 1-150 |
| `backend/src/modules/alerts/alerts.controller.js` | .js | 24 | 4 | 0 | 20 | 0 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/campaigns/campaigns.routes.js` | .js | 23 | 5 | 0 | 18 | 0 | 0 | 3 | 1 | 0 | 13 | 0 | 0 | 1-150 |
| `backend/src/modules/logs/logs.routes.js` | .js | 21 | 5 | 0 | 16 | 0 | 0 | 3 | 1 | 0 | 8 | 0 | 0 | 1-150 |
| `backend/src/modules/upload/upload.routes.js` | .js | 21 | 5 | 0 | 16 | 0 | 0 | 4 | 1 | 0 | 1 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/placeholder-macro.js` | .js | 18 | 3 | 4 | 11 | 2 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/users/users.routes.js` | .js | 17 | 5 | 0 | 12 | 0 | 0 | 3 | 1 | 0 | 7 | 0 | 0 | 1-150 |
| `backend/src/common/middleware/error.middleware.js` | .js | 16 | 1 | 3 | 12 | 1 | 0 | 0 | 1 | 0 | 0 | 1 | 0 | 1-150 |
| `backend/src/modules/admin/admin.routes.js` | .js | 15 | 5 | 0 | 10 | 0 | 0 | 3 | 1 | 0 | 5 | 0 | 0 | 1-150 |
| `backend/src/modules/analytics/analytics.routes.js` | .js | 15 | 5 | 0 | 10 | 0 | 0 | 3 | 1 | 0 | 5 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/he-detect-gate.js` | .js | 15 | 2 | 4 | 9 | 1 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/alerts/alerts.routes.js` | .js | 14 | 5 | 0 | 9 | 0 | 0 | 3 | 1 | 0 | 4 | 0 | 0 | 1-150 |
| `backend/src/modules/templates/templates.routes.js` | .js | 14 | 4 | 0 | 10 | 0 | 0 | 3 | 1 | 0 | 5 | 0 | 0 | 1-150 |
| `backend/src/modules/auth/auth.routes.js` | .js | 13 | 4 | 0 | 9 | 0 | 0 | 3 | 1 | 0 | 4 | 0 | 0 | 1-150 |
| `backend/src/database/seed/funnel-pages/index.js` | .js | 10 | 1 | 0 | 9 | 0 | 0 | 0 | 9 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/common/middleware/asyncHandler.js` | .js | 5 | 1 | 1 | 3 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/flow/helpers/dcb-expose-fields.js` | .js | 3 | 1 | 0 | 2 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/src/modules/otp/providers/sms-provider.interface.js` | .js | 2 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1-150 |

## Backend tests (6 files)

| Path | Ext | LOC | Blank | Comment | Logical | Fns | Classes | Imports | Exports | Components | Endpoints | Consoles | EmptyCatch | Size |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `backend/tests/postback-export-filters.test.js` | .js | 431 | 28 | 0 | 403 | 0 | 0 | 6 | 0 | 2 | 0 | 0 | 0 | 401-500 |
| `backend/tests/asiacell-beecell-expose.test.js` | .js | 298 | 20 | 0 | 278 | 2 | 0 | 8 | 0 | 0 | 0 | 1 | 0 | 251-400 |
| `backend/tests/postback-callback-payout.test.js` | .js | 213 | 18 | 0 | 195 | 4 | 0 | 4 | 0 | 0 | 0 | 0 | 0 | 151-250 |
| `backend/tests/asiacell-mock-e2e.test.js` | .js | 106 | 11 | 7 | 88 | 1 | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 1-150 |
| `backend/tests/asiacell-beecell.provider.test.js` | .js | 101 | 10 | 1 | 90 | 0 | 0 | 3 | 0 | 0 | 0 | 1 | 0 | 1-150 |
| `backend/tests/asiacell-callback.test.js` | .js | 56 | 6 | 0 | 50 | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 1-150 |

## Backend scripts (17 files)

| Path | Ext | LOC | Blank | Comment | Logical | Fns | Classes | Imports | Exports | Components | Endpoints | Consoles | EmptyCatch | Size |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `backend/scripts/generate-burkina-faso-excel.mjs` | .mjs | 1101 | 172 | 54 | 875 | 2 | 0 | 5 | 0 | 0 | 0 | 22 | 0 | >500 |
| `backend/scripts/dcb-manual-tester.html` | .html | 734 | 44 | 3 | 687 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | >500 |
| `backend/scripts/generate-zain-excel.mjs` | .mjs | 393 | 37 | 18 | 338 | 1 | 0 | 6 | 0 | 0 | 0 | 2 | 0 | 251-400 |
| `backend/scripts/test-dcb-gateway.js` | .js | 269 | 33 | 9 | 227 | 7 | 0 | 2 | 0 | 1 | 0 | 46 | 0 | 251-400 |
| `backend/scripts/e2e-start-config-flow.mjs` | .mjs | 266 | 21 | 12 | 233 | 10 | 0 | 4 | 0 | 3 | 0 | 19 | 0 | 251-400 |
| `backend/scripts/test-delayed-checksub-e2e.mjs` | .mjs | 211 | 31 | 21 | 159 | 2 | 0 | 6 | 0 | 0 | 0 | 19 | 0 | 151-250 |
| `backend/scripts/e2e-he-subscribe-flow.mjs` | .mjs | 208 | 18 | 5 | 185 | 8 | 0 | 3 | 0 | 3 | 0 | 13 | 0 | 151-250 |
| `backend/scripts/generate-zain-pdf.mjs` | .mjs | 208 | 26 | 12 | 170 | 0 | 0 | 4 | 0 | 3 | 0 | 2 | 0 | 151-250 |
| `backend/scripts/e2e-detect-flow.mjs` | .mjs | 191 | 20 | 11 | 160 | 6 | 0 | 4 | 0 | 1 | 0 | 13 | 0 | 151-250 |
| `backend/scripts/test-apis.mjs` | .mjs | 133 | 23 | 4 | 106 | 3 | 0 | 0 | 0 | 1 | 0 | 5 | 0 | 1-150 |
| `backend/scripts/inspect-conversions.mjs` | .mjs | 111 | 11 | 0 | 100 | 1 | 0 | 4 | 0 | 0 | 0 | 4 | 0 | 1-150 |
| `backend/scripts/reset-otp-local.mjs` | .mjs | 87 | 10 | 4 | 73 | 2 | 0 | 4 | 0 | 0 | 0 | 8 | 0 | 1-150 |
| `backend/scripts/setup-db.mjs` | .mjs | 67 | 7 | 4 | 56 | 2 | 0 | 4 | 0 | 0 | 0 | 6 | 0 | 1-150 |
| `backend/scripts/reset-camp33-dcb.mjs` | .mjs | 59 | 8 | 3 | 48 | 1 | 0 | 4 | 0 | 0 | 0 | 4 | 0 | 1-150 |
| `backend/scripts/migrate-dcb-confirm-endpoint.js` | .js | 35 | 3 | 0 | 32 | 1 | 0 | 1 | 0 | 0 | 0 | 3 | 0 | 1-150 |
| `backend/scripts/inspect-camp33.mjs` | .mjs | 18 | 6 | 0 | 12 | 1 | 0 | 1 | 0 | 0 | 0 | 3 | 0 | 1-150 |
| `backend/scripts/test-dcb-manual.mjs` | .mjs | 7 | 1 | 4 | 2 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 1-150 |

## Frontend src (223 files)

| Path | Ext | LOC | Blank | Comment | Logical | Fns | Classes | Imports | Exports | Components | Endpoints | Consoles | EmptyCatch | Size |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `frontend/src/editor/templates/starterTemplates.js` | .js | 2549 | 156 | 45 | 2348 | 0 | 0 | 2 | 12 | 0 | 0 | 0 | 0 | >500 |
| `frontend/src/editor/shell/PropertyPanel.jsx` | .jsx | 2482 | 142 | 22 | 2318 | 53 | 0 | 21 | 3 | 17 | 0 | 1 | 0 | >500 |
| `frontend/src/pages/CampaignLogsPage.jsx` | .jsx | 2118 | 90 | 4 | 2024 | 14 | 0 | 10 | 5 | 4 | 0 | 0 | 1 | >500 |
| `frontend/src/components/dashboard/CampaignApiConfigModal.jsx` | .jsx | 1747 | 68 | 2 | 1677 | 23 | 0 | 15 | 1 | 2 | 0 | 1 | 0 | >500 |
| `frontend/src/pages/DashboardPage.jsx` | .jsx | 1387 | 85 | 6 | 1296 | 14 | 0 | 15 | 1 | 2 | 0 | 0 | 0 | >500 |
| `frontend/src/pages/SessionDetailPage.jsx` | .jsx | 1298 | 52 | 5 | 1241 | 14 | 0 | 8 | 1 | 4 | 0 | 0 | 1 | >500 |
| `frontend/src/pages/CampaignDetailPage.jsx` | .jsx | 1295 | 53 | 7 | 1235 | 16 | 0 | 31 | 1 | 1 | 0 | 0 | 0 | >500 |
| `frontend/src/editor/utils/overlayStacking.js` | .js | 1293 | 123 | 107 | 1063 | 45 | 1 | 1 | 26 | 0 | 0 | 0 | 2 | >500 |
| `frontend/src/pages/PostbacksPage.jsx` | .jsx | 1293 | 57 | 0 | 1236 | 16 | 0 | 12 | 1 | 2 | 0 | 0 | 0 | >500 |
| `frontend/src/pages/PostbackDayLogsPage.jsx` | .jsx | 1227 | 50 | 0 | 1177 | 23 | 0 | 10 | 1 | 8 | 0 | 0 | 0 | >500 |
| `frontend/src/components/flow/CampaignFlowBuilder.jsx` | .jsx | 1200 | 61 | 5 | 1134 | 9 | 0 | 16 | 3 | 1 | 0 | 0 | 0 | >500 |
| `frontend/src/editor/TemplateEditor.jsx` | .jsx | 1065 | 96 | 21 | 948 | 22 | 0 | 29 | 1 | 1 | 0 | 11 | 3 | >500 |
| `frontend/src/pages/subscription/setupOtpBindings.js` | .js | 761 | 70 | 13 | 678 | 18 | 0 | 3 | 3 | 0 | 0 | 0 | 0 | >500 |
| `frontend/src/components/flow/verificationModes.js` | .js | 719 | 46 | 24 | 649 | 23 | 0 | 1 | 17 | 0 | 0 | 0 | 0 | >500 |
| `frontend/src/components/flow/FlowCampaignSettings.jsx` | .jsx | 703 | 34 | 9 | 660 | 6 | 0 | 5 | 1 | 1 | 0 | 0 | 0 | >500 |
| `frontend/src/editor/utils/textSizeAlign.js` | .js | 697 | 66 | 56 | 575 | 28 | 3 | 2 | 21 | 0 | 0 | 0 | 1 | >500 |
| `frontend/src/components/dashboard/dcbConfig.js` | .js | 689 | 89 | 4 | 596 | 16 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | >500 |
| `frontend/src/editor/editor.css` | .css | 689 | 87 | 32 | 570 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | >500 |
| `frontend/src/editor/plugins/canvasEnhancements.js` | .js | 686 | 67 | 59 | 560 | 25 | 0 | 5 | 10 | 0 | 0 | 0 | 0 | >500 |
| `frontend/src/pages/CacheManagementPage.jsx` | .jsx | 684 | 43 | 2 | 639 | 7 | 0 | 8 | 1 | 2 | 0 | 0 | 0 | >500 |
| `frontend/src/editor/shell/PriorityChainModal.jsx` | .jsx | 676 | 43 | 5 | 628 | 22 | 0 | 7 | 2 | 5 | 0 | 0 | 0 | >500 |
| `frontend/src/pages/MarketsPage.jsx` | .jsx | 633 | 33 | 0 | 600 | 11 | 0 | 15 | 1 | 5 | 0 | 0 | 0 | >500 |
| `frontend/src/pages/subscription/useHeDetect.js` | .js | 570 | 32 | 36 | 502 | 4 | 0 | 3 | 1 | 0 | 0 | 8 | 0 | >500 |
| `frontend/src/components/dashboard/api-config/flows/OrangeBfTab.jsx` | .jsx | 555 | 26 | 0 | 529 | 7 | 0 | 6 | 1 | 1 | 0 | 0 | 0 | >500 |
| `frontend/src/services/api/dcbExpose.js` | .js | 546 | 73 | 3 | 470 | 4 | 0 | 0 | 4 | 0 | 0 | 0 | 0 | >500 |
| `frontend/src/index.css` | .css | 539 | 90 | 2 | 447 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | >500 |
| `frontend/src/editor/shell/EditorSidebar.jsx` | .jsx | 526 | 37 | 2 | 487 | 7 | 0 | 16 | 2 | 2 | 0 | 2 | 0 | >500 |
| `frontend/src/pages/subscription/setupDcbBindings.js` | .js | 514 | 35 | 1 | 478 | 22 | 0 | 5 | 1 | 0 | 0 | 0 | 0 | >500 |
| `frontend/src/services/api/otp.js` | .js | 509 | 62 | 0 | 447 | 7 | 0 | 1 | 7 | 0 | 0 | 0 | 0 | >500 |
| `frontend/src/pages/subscription/useShadowInteractions.js` | .js | 496 | 43 | 27 | 426 | 9 | 1 | 14 | 1 | 0 | 0 | 1 | 0 | 401-500 |
| `frontend/src/editor/utils/funnelGuide.js` | .js | 489 | 29 | 9 | 451 | 9 | 0 | 0 | 7 | 0 | 0 | 0 | 0 | 401-500 |
| `frontend/src/components/partners/PostbackExportModal.jsx` | .jsx | 451 | 21 | 0 | 430 | 8 | 0 | 3 | 1 | 4 | 0 | 0 | 0 | 401-500 |
| `frontend/src/pages/subscription/useFlowPages.js` | .js | 438 | 31 | 30 | 377 | 4 | 0 | 7 | 1 | 0 | 0 | 2 | 0 | 401-500 |
| `frontend/src/pages/VendorsPage.jsx` | .jsx | 425 | 26 | 6 | 393 | 12 | 0 | 11 | 1 | 3 | 0 | 0 | 0 | 401-500 |
| `frontend/src/pages/subscription/runPriorityChain.js` | .js | 422 | 20 | 7 | 395 | 6 | 0 | 5 | 1 | 0 | 0 | 28 | 0 | 401-500 |
| `frontend/src/editor/services/exportSite.js` | .js | 417 | 56 | 13 | 348 | 20 | 0 | 4 | 18 | 0 | 0 | 0 | 2 | 401-500 |
| `frontend/src/services/api/campaigns.js` | .js | 409 | 49 | 14 | 346 | 26 | 0 | 1 | 27 | 0 | 0 | 1 | 0 | 401-500 |
| `frontend/src/pages/PostbackDetailPage.jsx` | .jsx | 407 | 13 | 0 | 394 | 5 | 0 | 9 | 1 | 3 | 0 | 0 | 0 | 401-500 |
| `frontend/src/services/flow/resolvePhoneNumber.js` | .js | 406 | 35 | 58 | 313 | 17 | 0 | 2 | 11 | 0 | 0 | 2 | 0 | 401-500 |
| `frontend/src/editor/templates/templateContent.js` | .js | 391 | 12 | 1 | 378 | 0 | 0 | 1 | 10 | 0 | 0 | 0 | 0 | 251-400 |
| `frontend/src/pages/campaignDetail/flows/OrangeBf.js` | .js | 390 | 52 | 0 | 338 | 1 | 0 | 1 | 3 | 0 | 0 | 0 | 0 | 251-400 |
| `frontend/src/editor/shell/EditorToolbar.jsx` | .jsx | 389 | 21 | 0 | 368 | 5 | 0 | 8 | 2 | 1 | 0 | 0 | 0 | 251-400 |
| `frontend/src/pages/UsersPage.jsx` | .jsx | 388 | 23 | 0 | 365 | 8 | 0 | 12 | 1 | 1 | 0 | 0 | 0 | 251-400 |
| `frontend/src/pages/MarketCampaignsPage.jsx` | .jsx | 375 | 21 | 0 | 354 | 6 | 0 | 16 | 1 | 3 | 0 | 0 | 0 | 251-400 |
| `frontend/src/components/flow/CampaignFlowSummary.jsx` | .jsx | 359 | 21 | 4 | 334 | 6 | 0 | 9 | 1 | 1 | 0 | 0 | 0 | 251-400 |
| `frontend/src/pages/CallbackDocsPage.jsx` | .jsx | 354 | 17 | 0 | 337 | 3 | 0 | 4 | 1 | 5 | 0 | 0 | 0 | 251-400 |
| `frontend/src/components/dashboard/CampaignCappingModal.jsx` | .jsx | 345 | 22 | 1 | 322 | 2 | 0 | 6 | 1 | 1 | 0 | 0 | 0 | 251-400 |
| `frontend/src/services/api/flow.js` | .js | 335 | 11 | 11 | 313 | 6 | 0 | 2 | 6 | 0 | 0 | 0 | 0 | 251-400 |
| `frontend/src/editor/shell/SubscribeRouteModal.jsx` | .jsx | 334 | 23 | 4 | 307 | 12 | 0 | 7 | 2 | 5 | 0 | 0 | 0 | 251-400 |
| `frontend/src/components/common/ImageUploadModal.jsx` | .jsx | 332 | 34 | 27 | 271 | 2 | 0 | 3 | 1 | 1 | 0 | 1 | 0 | 251-400 |
| `frontend/src/store/slices/campaignSlice.js` | .js | 328 | 29 | 10 | 289 | 5 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 251-400 |
| `frontend/src/components/dashboard/VendorCappingModal.jsx` | .jsx | 321 | 19 | 0 | 302 | 2 | 0 | 5 | 1 | 1 | 0 | 0 | 0 | 251-400 |
| `frontend/src/components/dashboard/api-config/flows/AsiacellBeecellTab.jsx` | .jsx | 312 | 17 | 0 | 295 | 4 | 0 | 4 | 1 | 2 | 0 | 0 | 0 | 251-400 |
| `frontend/src/editor/services/flowRuntimeCss.js` | .js | 303 | 20 | 48 | 235 | 1 | 0 | 2 | 5 | 0 | 0 | 0 | 0 | 251-400 |
| `frontend/src/services/flow/dcbStageUi.js` | .js | 295 | 23 | 9 | 263 | 5 | 0 | 0 | 4 | 0 | 0 | 0 | 2 | 251-400 |
| `frontend/src/editor/utils/textContent.js` | .js | 289 | 40 | 17 | 232 | 20 | 0 | 1 | 11 | 0 | 0 | 1 | 1 | 251-400 |
| `frontend/src/pages/subscription/SubscriptionPage.jsx` | .jsx | 289 | 15 | 16 | 258 | 3 | 0 | 10 | 1 | 1 | 0 | 0 | 0 | 251-400 |
| `frontend/src/services/api/partners.js` | .js | 282 | 18 | 6 | 258 | 18 | 0 | 1 | 15 | 0 | 0 | 0 | 0 | 251-400 |
| `frontend/src/components/flow/startConfig.js` | .js | 279 | 28 | 12 | 239 | 7 | 0 | 0 | 9 | 0 | 0 | 0 | 0 | 251-400 |
| `frontend/src/editor/plugins/dragAndDrop.js` | .js | 279 | 47 | 5 | 227 | 15 | 0 | 2 | 6 | 0 | 0 | 2 | 0 | 251-400 |
| `frontend/src/editor/shell/ContextualFormatBar.jsx` | .jsx | 276 | 33 | 1 | 242 | 11 | 0 | 3 | 2 | 1 | 0 | 0 | 0 | 251-400 |
| `frontend/src/editor/utils/inputRestrictions.js` | .js | 273 | 48 | 17 | 208 | 14 | 0 | 0 | 6 | 0 | 0 | 0 | 0 | 251-400 |
| `frontend/src/pages/subscription/setupAsiacellBindings.js` | .js | 271 | 21 | 6 | 244 | 9 | 0 | 1 | 3 | 0 | 0 | 0 | 0 | 251-400 |
| `frontend/src/editor/utils/styleUtils.js` | .js | 267 | 33 | 41 | 193 | 10 | 0 | 2 | 6 | 0 | 0 | 2 | 0 | 251-400 |
| `frontend/src/components/ui/SearchableSelect.jsx` | .jsx | 251 | 15 | 3 | 233 | 4 | 0 | 2 | 1 | 1 | 0 | 0 | 0 | 251-400 |
| `frontend/src/editor/shell/EditorShell.jsx` | .jsx | 240 | 25 | 0 | 215 | 4 | 0 | 11 | 2 | 2 | 0 | 0 | 0 | 151-250 |
| `frontend/src/services/flow/safaricomHe.js` | .js | 232 | 18 | 16 | 198 | 6 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 151-250 |
| `frontend/src/components/ui/AppShell.jsx` | .jsx | 229 | 18 | 1 | 210 | 4 | 0 | 8 | 1 | 2 | 0 | 0 | 0 | 151-250 |
| `frontend/src/editor/plugins/dragUnstick.js` | .js | 218 | 21 | 29 | 168 | 10 | 0 | 0 | 4 | 1 | 0 | 0 | 0 | 151-250 |
| `frontend/src/editor/blocks/sections.js` | .js | 210 | 16 | 0 | 194 | 2 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 151-250 |
| `frontend/src/editor/shell/FunnelGuideBanner.jsx` | .jsx | 200 | 16 | 0 | 184 | 3 | 0 | 4 | 2 | 1 | 0 | 2 | 0 | 151-250 |
| `frontend/src/editor/plugins/assetUpload.js` | .js | 193 | 32 | 1 | 160 | 7 | 0 | 1 | 2 | 0 | 0 | 6 | 1 | 151-250 |
| `frontend/src/components/flow/FlowLandingOptions.jsx` | .jsx | 192 | 11 | 4 | 177 | 2 | 0 | 2 | 1 | 1 | 0 | 0 | 0 | 151-250 |
| `frontend/src/utils/date.js` | .js | 185 | 20 | 7 | 158 | 12 | 0 | 1 | 8 | 0 | 0 | 0 | 0 | 151-250 |
| `frontend/src/pages/ProfilePage.jsx` | .jsx | 183 | 14 | 0 | 169 | 2 | 0 | 6 | 1 | 2 | 0 | 0 | 0 | 151-250 |
| `frontend/src/components/partners/AllowedCallbackStatusesField.jsx` | .jsx | 181 | 14 | 0 | 167 | 9 | 0 | 2 | 8 | 1 | 0 | 0 | 0 | 151-250 |
| `frontend/src/pages/CampaignBuilder.jsx` | .jsx | 181 | 17 | 2 | 162 | 2 | 0 | 10 | 1 | 3 | 0 | 0 | 0 | 151-250 |
| `frontend/src/pages/subscription/flowHelpers.js` | .js | 177 | 20 | 19 | 138 | 17 | 0 | 2 | 1 | 0 | 0 | 0 | 0 | 151-250 |
| `frontend/src/editor/plugins/editorExperience.js` | .js | 165 | 16 | 15 | 134 | 7 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 151-250 |
| `frontend/src/editor/utils/insertBackground.js` | .js | 161 | 13 | 11 | 137 | 3 | 0 | 1 | 3 | 0 | 0 | 1 | 0 | 151-250 |
| `frontend/src/editor/utils/blockActions.js` | .js | 160 | 18 | 7 | 135 | 7 | 0 | 5 | 6 | 0 | 0 | 0 | 0 | 151-250 |
| `frontend/src/editor/shell/RawHtmlPanel.jsx` | .jsx | 159 | 22 | 0 | 137 | 4 | 0 | 5 | 2 | 1 | 0 | 0 | 0 | 151-250 |
| `frontend/src/editor/plugins/dragPreview.js` | .js | 157 | 27 | 1 | 129 | 12 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 151-250 |
| `frontend/src/pages/CampaignsPage.jsx` | .jsx | 156 | 12 | 0 | 144 | 1 | 0 | 11 | 1 | 1 | 0 | 0 | 0 | 151-250 |
| `frontend/src/editor/services/wysiwygContract.js` | .js | 155 | 13 | 32 | 110 | 5 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 151-250 |
| `frontend/src/components/common/ImageContainer.jsx` | .jsx | 154 | 41 | 0 | 113 | 1 | 0 | 2 | 1 | 2 | 0 | 0 | 0 | 151-250 |
| `frontend/src/services/api/asiacellExpose.js` | .js | 149 | 27 | 5 | 117 | 3 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/services/otpStepMerge.js` | .js | 145 | 13 | 5 | 127 | 8 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/utils/subscribeRoutes.js` | .js | 142 | 9 | 12 | 121 | 6 | 0 | 0 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/services/flow/priorityApiMatch.js` | .js | 141 | 11 | 7 | 123 | 7 | 0 | 0 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/app/App.jsx` | .jsx | 135 | 11 | 0 | 124 | 5 | 0 | 11 | 1 | 23 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/subscription/shadowDom.js` | .js | 131 | 12 | 11 | 108 | 8 | 0 | 6 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/services/saveCampaignPage.js` | .js | 130 | 8 | 8 | 114 | 3 | 0 | 5 | 1 | 0 | 0 | 0 | 1 | 1-150 |
| `frontend/src/editor/components/SpacingArrows.jsx` | .jsx | 127 | 9 | 2 | 116 | 5 | 0 | 2 | 4 | 3 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/services/deviceLayouts.js` | .js | 125 | 13 | 6 | 106 | 8 | 0 | 1 | 11 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/components/PlacementModal.jsx` | .jsx | 123 | 13 | 0 | 110 | 1 | 0 | 2 | 2 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/dashboard/api-config/flows/asiacellBeecellConfig.js` | .js | 119 | 5 | 0 | 114 | 2 | 0 | 0 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/utils/sectionAnchor.js` | .js | 115 | 17 | 2 | 96 | 8 | 0 | 1 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/services/api/client.js` | .js | 114 | 19 | 2 | 93 | 7 | 0 | 0 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/utils/zip.js` | .js | 111 | 14 | 5 | 92 | 5 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/LoginPage.jsx` | .jsx | 110 | 11 | 0 | 99 | 2 | 0 | 8 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/campaignDetail/flows/shared/pinApiStats.js` | .js | 110 | 6 | 3 | 101 | 3 | 0 | 1 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/subscription/useFlowSession.js` | .js | 110 | 8 | 9 | 93 | 1 | 0 | 1 | 1 | 0 | 0 | 1 | 0 | 1-150 |
| `frontend/src/utils/googleAds.js` | .js | 108 | 15 | 30 | 63 | 4 | 0 | 0 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/store/slices/partnersSlice.js` | .js | 107 | 11 | 5 | 91 | 3 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/hooks/queries/useAnalyticsQueries.js` | .js | 105 | 11 | 0 | 94 | 10 | 0 | 5 | 10 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/services/flow/apiDebugLog.js` | .js | 98 | 7 | 16 | 75 | 2 | 0 | 0 | 2 | 1 | 0 | 6 | 0 | 1-150 |
| `frontend/src/services/api/logs.js` | .js | 97 | 13 | 0 | 84 | 8 | 0 | 1 | 7 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/styleManagerConfig.js` | .js | 96 | 1 | 1 | 94 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/dashboard/CreateCampaignModal.jsx` | .jsx | 95 | 5 | 2 | 88 | 2 | 0 | 7 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/utils/spacingUtils.js` | .js | 95 | 14 | 1 | 80 | 9 | 0 | 0 | 12 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/plugins/assetDrag.js` | .js | 94 | 13 | 1 | 80 | 7 | 0 | 3 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/flow/flowConditions.js` | .js | 92 | 5 | 1 | 86 | 3 | 0 | 0 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/services/asiacellFlowClient.js` | .js | 90 | 9 | 5 | 76 | 6 | 0 | 1 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/common/GlobalErrorBoundary.jsx` | .jsx | 85 | 7 | 1 | 77 | 0 | 1 | 5 | 1 | 0 | 0 | 3 | 0 | 1-150 |
| `frontend/src/editor/blocks/components.js` | .js | 84 | 8 | 0 | 76 | 2 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/ColorSwatch.jsx` | .jsx | 83 | 6 | 0 | 77 | 1 | 0 | 2 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/hooks/queries/useCampaignQueries.js` | .js | 82 | 7 | 1 | 74 | 6 | 0 | 4 | 6 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/subscription/useDcbStatusPoll.js` | .js | 81 | 9 | 0 | 72 | 4 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/flow/PageNode.jsx` | .jsx | 79 | 8 | 0 | 71 | 1 | 0 | 3 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/hooks/queries/useVendorQueries.js` | .js | 79 | 5 | 0 | 74 | 4 | 0 | 4 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/subscription/SubscriptionOverlays.jsx` | .jsx | 79 | 5 | 4 | 70 | 1 | 0 | 1 | 1 | 1 | 0 | 1 | 0 | 1-150 |
| `frontend/src/utils/capping.js` | .js | 79 | 10 | 9 | 60 | 2 | 0 | 1 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/store/useStore.js` | .js | 76 | 10 | 0 | 66 | 2 | 0 | 4 | 1 | 0 | 0 | 2 | 0 | 1-150 |
| `frontend/src/utils/lazyWithRetry.js` | .js | 74 | 10 | 8 | 56 | 8 | 0 | 1 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/grapesConfig.js` | .js | 73 | 10 | 5 | 58 | 1 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/flow/StartEndNode.jsx` | .jsx | 72 | 7 | 0 | 65 | 1 | 0 | 3 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/utils/analytics.js` | .js | 71 | 13 | 1 | 57 | 7 | 0 | 1 | 6 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/DatePresetBar.jsx` | .jsx | 69 | 4 | 3 | 62 | 1 | 0 | 3 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/BrandLogo.jsx` | .jsx | 65 | 6 | 8 | 51 | 2 | 0 | 1 | 2 | 3 | 0 | 0 | 0 | 1-150 |
| `frontend/src/hooks/useDateRangeFilter.js` | .js | 65 | 7 | 7 | 51 | 1 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/hooks/queries/queryKeys.js` | .js | 64 | 1 | 0 | 63 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/styles/globals.css` | .css | 63 | 9 | 3 | 51 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/Input.jsx` | .jsx | 62 | 3 | 0 | 59 | 0 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/plugins/textEditing.js` | .js | 62 | 11 | 2 | 49 | 3 | 0 | 2 | 1 | 0 | 0 | 1 | 1 | 1-150 |
| `frontend/src/editor/templates/templateImages.js` | .js | 62 | 2 | 1 | 59 | 0 | 0 | 0 | 2 | 2 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/FlowBuilderPage.jsx` | .jsx | 62 | 7 | 4 | 51 | 1 | 0 | 7 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/dashboard/api-config/common/TemplateVariablesLegend.jsx` | .jsx | 59 | 4 | 0 | 55 | 1 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/hooks/queries/useAdminQueries.js` | .js | 59 | 6 | 0 | 53 | 5 | 0 | 5 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/hooks/queries/useMarketQueries.js` | .js | 59 | 6 | 0 | 53 | 5 | 0 | 4 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/campaignDetail/FailedBreakdownBadge.jsx` | .jsx | 59 | 5 | 0 | 54 | 1 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/plugins/pagesManager.js` | .js | 56 | 9 | 0 | 47 | 5 | 0 | 1 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/LinksEditor.jsx` | .jsx | 54 | 3 | 0 | 51 | 1 | 0 | 5 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/SlidePanel.jsx` | .jsx | 54 | 7 | 0 | 47 | 2 | 0 | 3 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/Slider.jsx` | .jsx | 53 | 3 | 0 | 50 | 2 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/utils/subscribeUrlPreview.js` | .js | 51 | 5 | 6 | 40 | 5 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/services/api/mappers.js` | .js | 51 | 4 | 0 | 47 | 2 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/theme/tokens.js` | .js | 49 | 2 | 5 | 42 | 0 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/utils/buttonLinks.js` | .js | 49 | 8 | 0 | 41 | 6 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/utils/insertImage.js` | .js | 48 | 9 | 4 | 35 | 2 | 0 | 2 | 1 | 0 | 0 | 1 | 0 | 1-150 |
| `frontend/src/utils/clipboard.js` | .js | 48 | 8 | 4 | 36 | 2 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/services/api/dcb.js` | .js | 47 | 10 | 0 | 37 | 8 | 0 | 1 | 6 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/ToggleGroup.jsx` | .jsx | 46 | 3 | 0 | 43 | 1 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/UrlsEditor.jsx` | .jsx | 46 | 3 | 0 | 43 | 1 | 0 | 5 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/campaignDetail/flows/CgHome.js` | .js | 46 | 2 | 1 | 43 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/campaignDetail/flows/shared/wapClicks.js` | .js | 46 | 9 | 4 | 33 | 2 | 0 | 0 | 8 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/common/Toast.jsx` | .jsx | 45 | 8 | 0 | 37 | 2 | 0 | 3 | 1 | 3 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/campaignDetail/flows/index.js` | .js | 45 | 5 | 6 | 34 | 1 | 0 | 9 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/services/api/markets.js` | .js | 44 | 8 | 0 | 36 | 7 | 0 | 2 | 7 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/services/api/upload.js` | .js | 44 | 11 | 1 | 32 | 2 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/utils/routes.js` | .js | 44 | 6 | 9 | 29 | 5 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/shell/BlockCard.jsx` | .jsx | 43 | 3 | 0 | 40 | 2 | 0 | 1 | 2 | 2 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/shell/DragDebugPanel.jsx` | .jsx | 43 | 7 | 0 | 36 | 3 | 0 | 1 | 2 | 2 | 0 | 0 | 0 | 1-150 |
| `frontend/src/services/api/auth.js` | .js | 43 | 6 | 0 | 37 | 5 | 0 | 1 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/common/Modal.jsx` | .jsx | 42 | 6 | 0 | 36 | 1 | 0 | 3 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/StatusToggle.jsx` | .jsx | 42 | 3 | 3 | 36 | 1 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/store/adapters/localStorageAdapter.js` | .js | 41 | 7 | 0 | 34 | 5 | 0 | 0 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/blocks/funnelBlocks.js` | .js | 39 | 5 | 5 | 29 | 1 | 1 | 2 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/context/AuthContext.jsx` | .jsx | 38 | 8 | 0 | 30 | 2 | 0 | 2 | 2 | 2 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/blocks/registry.js` | .js | 38 | 4 | 0 | 34 | 1 | 0 | 0 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/campaignDetail/flows/UniverseDcb.js` | .js | 38 | 4 | 0 | 34 | 0 | 0 | 4 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/hooks/useCopyToClipboard.js` | .js | 37 | 5 | 3 | 29 | 1 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/subscription/constants.js` | .js | 36 | 6 | 2 | 28 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/DeviceSwitcher.jsx` | .jsx | 35 | 4 | 0 | 31 | 1 | 0 | 2 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/services/loadTemplate.js` | .js | 35 | 6 | 2 | 27 | 2 | 0 | 2 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/campaignDetail/flows/AsiacellBeecell.js` | .js | 35 | 4 | 0 | 31 | 0 | 0 | 4 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/Button.jsx` | .jsx | 34 | 5 | 0 | 29 | 1 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/ColorField.jsx` | .jsx | 34 | 3 | 0 | 31 | 1 | 0 | 3 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/campaignDetail/flows/None.js` | .js | 34 | 2 | 1 | 31 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/campaignDetail/flows/OtpOnly.js` | .js | 34 | 4 | 0 | 30 | 0 | 0 | 4 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/services/api/users.js` | .js | 34 | 6 | 0 | 28 | 5 | 0 | 1 | 5 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/Tabs.jsx` | .jsx | 33 | 2 | 0 | 31 | 1 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/utils/mountAdvancedPanels.js` | .js | 32 | 5 | 2 | 25 | 2 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/store/slices/uiSlice.js` | .js | 32 | 5 | 0 | 27 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/dashboard/api-config/common/OtpLimitMessages.jsx` | .jsx | 31 | 3 | 0 | 28 | 1 | 0 | 2 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/SliderField.jsx` | .jsx | 30 | 3 | 0 | 27 | 1 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/app/main.jsx` | .jsx | 29 | 6 | 0 | 23 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/auth/RequireAdmin.jsx` | .jsx | 29 | 6 | 0 | 23 | 1 | 0 | 3 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/context/ThemeContext.jsx` | .jsx | 29 | 7 | 0 | 22 | 1 | 0 | 2 | 2 | 2 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/common/ErrorBoundary.jsx` | .jsx | 27 | 4 | 0 | 23 | 0 | 1 | 2 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/Panel.jsx` | .jsx | 27 | 3 | 0 | 24 | 1 | 0 | 3 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/services/api/admin.js` | .js | 27 | 5 | 0 | 22 | 4 | 0 | 1 | 4 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/utils/editorUtils.js` | .js | 26 | 4 | 2 | 20 | 3 | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/auth/RequireAuth.jsx` | .jsx | 25 | 5 | 0 | 20 | 1 | 0 | 3 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/hooks/useDebouncedCallback.js` | .js | 24 | 5 | 0 | 19 | 2 | 0 | 1 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/blocks/thumbnails.js` | .js | 22 | 1 | 1 | 20 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/utils/insertionLock.js` | .js | 22 | 4 | 0 | 18 | 3 | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/FormField.jsx` | .jsx | 21 | 3 | 0 | 18 | 1 | 0 | 3 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/common/ThemeToggle.jsx` | .jsx | 20 | 4 | 0 | 16 | 1 | 0 | 3 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/Badge.jsx` | .jsx | 19 | 4 | 0 | 15 | 1 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/EmptyState.jsx` | .jsx | 19 | 3 | 0 | 16 | 1 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/services/saveTemplate.js` | .js | 18 | 2 | 0 | 16 | 1 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/utils/download.js` | .js | 18 | 2 | 3 | 13 | 2 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/IconButton.jsx` | .jsx | 17 | 3 | 0 | 14 | 1 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/context/EditorContext.jsx` | .jsx | 17 | 4 | 0 | 13 | 2 | 0 | 1 | 3 | 2 | 0 | 0 | 0 | 1-150 |
| `frontend/src/lib/queryClient.js` | .js | 16 | 2 | 0 | 14 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/common/ScreenReaderAnnouncer.jsx` | .jsx | 15 | 4 | 0 | 11 | 1 | 0 | 2 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/blocks/index.js` | .js | 15 | 3 | 1 | 11 | 1 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/dashboard/api-config/common/ApiField.jsx` | .jsx | 14 | 2 | 0 | 12 | 1 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/services/api/alerts.js` | .js | 14 | 4 | 0 | 10 | 3 | 0 | 1 | 3 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/Card.jsx` | .jsx | 13 | 3 | 0 | 10 | 1 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/components/ui/Textarea.jsx` | .jsx | 13 | 3 | 0 | 10 | 1 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 1-150 |
| `frontend/src/hooks/useTheme.js` | .js | 11 | 2 | 0 | 9 | 1 | 0 | 2 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/utils/visitPagePath.js` | .js | 11 | 2 | 0 | 9 | 2 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/subscription/shadowStyles.js` | .js | 10 | 3 | 4 | 3 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/services/flow/trackingMacros.js` | .js | 9 | 2 | 1 | 6 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/store/adapters/persistence.js` | .js | 9 | 2 | 0 | 7 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/hooks/useStoreSelector.js` | .js | 8 | 3 | 0 | 5 | 1 | 0 | 1 | 2 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/utils/storage.js` | .js | 7 | 1 | 0 | 6 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/editor/utils/imageHtml.js` | .js | 6 | 1 | 0 | 5 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/campaignDetail/flows/Both.js` | .js | 5 | 2 | 1 | 2 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/campaignDetail/flows/HeaderInjection.js` | .js | 5 | 2 | 1 | 2 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 1-150 |
| `frontend/src/pages/SubscriptionPage.jsx` | .jsx | 2 | 1 | 0 | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1-150 |
