# html-canvas codebase audit

Read-only audit of `wapManager/html-canvas`, written so a simplification decision can be made without re-reading the repo. Line ranges are from the files as of 15 Dec 2026. Where the code was not fully read, the note says **unclear**.

This file is a snapshot. If it disagrees with the code, trust the code. Detect, attribution, and redirect invariants still live in `docs/FLOW-ARCHITECTURE.md`.

## 1. Project overview

TemplateCraft is an operator-billing affiliate platform. Admins build a campaign per country and operator, assign vendors, and point partner URLs at checksub, subscribe, OTP, and header enrichment. Public traffic hits `/subscription` with no login. The backend mints a visit, resolves a phone, and either redirects out or paints an HTML page.

### Stack

- Frontend: React 19, Vite, Zustand, TanStack Query, GrapesJS, `@xyflow/react`, Tailwind 4 (`frontend/package.json` lines 24–37).
- Backend: Express 5, TypeORM, JWT, Axios. Postgres or MySQL. Redis, Elasticsearch, and BullMQ are dependencies (`backend/package.json` lines 21–43). The `dev.sh` header still says NestJS (`dev.sh` lines 1–3). The server is Express (`backend/src/server.js`).
- There is no role column. Admin is whoever matches `ADMIN_EMAIL` (`backend/src/common/admin.js` lines 11–26, `backend/src/config/configuration.js` lines 35–38).

### How to run

- `./dev.sh` starts backend `npm run start:dev` and frontend `npm run dev` (`dev.sh` lines 44–67).
- Backend: `npm run db:setup`, then `npm run start:dev` (`backend/package.json` lines 10–16). `db:tunnel` is an SSH tunnel to a hardcoded host (`backend/package.json` line 13).
- Default API port 3000 (`backend/src/config/configuration.js` line 10). Swagger is `/api/docs` outside production (`backend/src/server.js` lines 32–36).

### Folder shape

```
html-canvas/
  dev.sh
  frontend/src/          pages, editor (GrapesJS), subscription runtime
  backend/src/
    modules/             auth, campaigns, flow, otp, partners, markets, logs, test
    database/entities/   17 TypeORM models
    database/migrations/
  docs/
```

### Who owns what

- Frontend admin: markets, campaigns, GrapesJS page HTML, a flow graph, API config modal, vendor assignments, reports.
- Frontend public: `SubscriptionPage` loads HTML into a shadow DOM and wires clicks (`frontend/src/pages/subscription/SubscriptionPage.jsx`).
- Backend: campaign CRUD, visit creation, HE, partner HTTP, OTP, subscribe, callbacks, postbacks, stats. The graph JSON is only a lookup table for one condition at a time (`flow-engine.service.js` `nextPage`, lines 232–246). Most button behavior is decided in the browser (`useShadowInteractions.js` lines 26–30).

## 2. Database

Seventeen entities are registered (`backend/src/database/entities/index.js` lines 64–81).

| Table | Key columns | Relations |
|---|---|---|
| `users` | email unique, password (`select: false`), name, status | none declared (`user.entity.js` 6–46) |
| `countries` | name, code, user_id | operators (`country.entity.js` 6–40) |
| `operators` | name, code, country_id, user_id, zero_conv_alert_enabled | country, campaigns (`operator.entity.js` 6–51) |
| `campaigns` | name, country, operator, operator_id, service_id, active, user_id, verification_mode, **flow_config text**, cg/success redirect, funnel_layout, postback_register_at, capping_* | operator, user, pages, trackings (`campaign.entity.js` 6–168) |
| `campaign_pages` | campaign_id, page_type, template_id. Unique (campaign, page_type) | campaign, template (`campaign-page.entity.js` 75–131) |
| `templates` | name, **data json**, user_id, is_prebuilt | pages point here (`template.entity.js` 6–41) |
| `api_configs` | one per campaign. blocklist_api, subscription_api, subscribe_api, headers_json, otp_config_json, resolve_msisdn_url, he_provider, he_config_json, checksub_config_json, dcb_config_json | no TypeORM relation; unique campaign_id (`api-config.entity.js` 6–90) |
| `campaign_trackings` | campaign_id, vendor_id, affiliate_id nullable, active, payout_percent, allowed_callback_statuses, capping_* | campaign, vendor, affiliate (`campaign-tracking.entity.js` 6–107) |
| `vendors` | name, code, user_id, active, postback_url, allowed_callback_statuses | affiliates (`vendor.entity.js` 6–64) |
| `affiliates` | vendor_id, name, code, user_id, postback_url | vendor (`affiliate.entity.js` 6–68) |
| `visits` | campaign_id, phone, ip, landing_url, vendor_id, affiliate_id, click_id, rcid, campid, tracking_campid, visit_status, page_type, otp_verified_at, checksub_status/response | events (`visit.entity.js` 16–162) |
| `visit_events` | visit_id, event_type, metadata json | visit (`visit-event.entity.js` 5–67) |
| `api_call_logs` | visit_id, campaign_id, msisdn, rcid, click_id, call_type, request/response bodies | no FK relation (`api-call-log.entity.js` 50–131) |
| `conversion_postbacks` | unique msisdn, visit/campaign/vendor, click_id, rcid, campid, status, operator_status, charge_*, delayed_checksub_* | no FK relation (`conversion-postback.entity.js` 14–178) |
| `daily_stats` | stat_date, timezone, campaign_id, vendor_id, visit/OTP/subscribe/postback counters, operator_status_json | unique grain (`daily-stat.entity.js` 6–66) |
| `alert_settings` | user_id unique, channel, email_to, **telegram_bot_token**, telegram_chat_id, cooldown | (`alert-setting.entity.js` 12–31) |

`trackingId` such as `BF-OBF-11` is not a column. It is built as `{COUNTRY}-{OPERATOR}-{id}` (`backend/src/modules/markets/helpers/tracking-id.util.js` lines 3–8) and attached in memory (`markets.service.js` line 16).

### Where canvas / graph JSON lives

- Page canvas (GrapesJS): `templates.data` JSON. A campaign page is only a pointer: `campaign_pages.template_id`.
- Flow graph: `campaigns.flow_config` text. Shape is `{ version, entryPage, startConfig, nodes[], edges[] }` (`flow-engine.service.js` lines 44–56). Node positions are editor-only. Runtime uses `pageType` and edge `condition`.
- Partner and HE config are more JSON columns on `api_configs`, not the graph.

### Core vs likely extra

- Core for a simpler product: `users`, `countries`, `operators`, `campaigns`, `campaign_pages` or a content JSON column, `api_configs`, `vendors`, `campaign_trackings`, `visits`, `api_call_logs`, `conversion_postbacks`.
- Useful but derived: `visit_events`, `daily_stats`.
- Weakly used: `affiliates`. The table and `campaign_trackings.affiliate_id` exist. Partner routes only CRUD vendors (`partners.routes.js` lines 9–22). No affiliate create route showed up in a search of `backend/src`.
- `otp_requests` was added in migration `1760000000001`. The drop in `1810000000000-SchemaCleanup.js` lines 27 and 76 is commented out. There is no current entity. Whether the table still exists in a live database is **unclear** from code.

## 3. Backend

Auth shorthand: **public** = no JWT. **user** = `authenticate`. **admin** = JWT plus `assertAdmin` (`users.controller.js` lines 16–79, `admin.controller.js` lines 7–27).

### Routes

| Method | Path | Purpose | Auth |
|---|---|---|---|
| POST | `/api/auth/register`, `/login` | Register, login | public |
| GET | `/api/auth/me` | Current user | user |
| POST | `/api/auth/change-password` | Change password | user |
| GET/POST/PATCH | `/api/users/profile`, `/admin`, `/admin/:id`, status, password | Profile and admin user CRUD | user; admin methods call `assertAdmin` |
| POST | `/api/uploads` | Image upload | user |
| GET | `/api/templates/prebuilt`, `/:id` | Read templates | public |
| GET/POST/DELETE | `/api/templates/user`, `/`, `/:id` | User templates | user |
| * | `/api/partners/vendors` | Vendor CRUD | user |
| GET/POST | `/api/partners/postbacks...` | List, summary, day report, fire, checksub-now | user |
| * | `/api/markets` | Country/operator markets and create campaign | user |
| * | `/api/campaigns` | CRUD, pages, `GET/PUT /:id/flow`, `GET/PATCH /:id/api-config` | user |
| GET/POST | `/api/flow/detect-msisdn` | Landing detect. POST is browser HE completion | public. POST is rate-limited |
| GET | `/api/flow/entry`, `/page` | Entry page and rendered HTML | public, no rate limit |
| POST | `/api/flow/transition`, `/priority-check` | Funnel step, priority-chain proxy | public, rate limit |
| * | `/api/flow/dcb/...` and `/dcb/:campaignId/:vendorId/...` | Universe DCB WAP and vendor expose | public, rate limit |
| GET/POST | `/api/flow/callback` | Operator billing callback | public, rate limit |
| POST | `/api/flow/register-postback` | Queue a pending conversion | public, rate limit |
| * | `/api/flow/orange-bf/check`, `otp/send`, `otp/verify`, `unsub` | Orange BF | public, rate limit |
| * | `/api/flow/asiacell/...` and `/:campaignId/:vendorId/...` | Beecell JS, send PIN, verify, info | public, rate limit |
| POST | `/api/otp/send`, `/verify` | WAP OTP | public, rate limit |
| POST | `/api/otp/test-send`, `test-verify`, `test-sync`, `health-check` | Admin OTP probes | user |
| GET/POST | `/api/otp/:campaignId/:vendorId/checksub\|send\|verify` and legacy without vendorId | OTP API expose | public, rate limit |
| GET | `/api/analytics/campaign/:id`, `vendor-stats`, `logs`, `/visits/:visitId` | Reports and session detail | user |
| GET | `/api/logs/...` | Elasticsearch search and export | user |
| GET/POST/DELETE | `/api/admin/cache/...` | Redis inspect and clear | user + admin |
| * | `/api/test/...` | Dummy partner APIs | **public, no auth** |
| GET/PUT/POST | `/api/alerts/settings`, `/test` | Zero-conversion alerts | user |

Routers are mounted in `backend/src/routes/index.js` lines 26–40. Flow paths: `flow.routes.js` lines 7–100. OTP paths: `otp.routes.js` lines 9–32. Test paths: `test.routes.js` lines 6–26.

### Flow engine

`flow.service.js` does not contain the rules. It wires helpers (`flow.service.js` lines 1–75): `detectMsisdn`, `getPage`, `transition`.

**Landing (`detectMsisdn` in `helpers/detect.js`)**

1. `resolveCampaign` (`detect.js` line 35). API-expose campaigns throw (lines 38–42). Capping can redirect or stop (lines 45–83).
2. Load `api_configs` (lines 96–99). Return Redis `flow:detect:result:{visitId}` if present, TTL 60s (lines 102–116 and 565–570).
3. `ensureVisitForDetect` → `resolveOrCreateLandingVisit` (`visit.js` lines 33 and 197–201). This writes `visits` before any partner HTTP. Incoming `click_id` becomes `rcid`. A new internal `click_id` is minted.
4. Mode `NONE` and a CG URL: `maybeNullFlowCgRedirect`, log the CG hop, return `externalRedirect` (`detect.js` lines 128–179).
5. `shouldRunHeOnDetect` (line 198). `OTP_ONLY` and `NONE` skip HE. `heProvider=none` skips HE.
6. `heService.resolve` (`he.service.js` lines 591–651). Providers: `header` (trust header/query), `safaricom_masked`, `custom_http`/`custom` (always call the partner), `none`.
7. If a phone exists: `partnerApiService.checkSubscription` and `checkBlocked` run when those URLs are set (`partner-api.service.js` `checkSubscription` around lines 280–336, `checkBlocked` lines 339–395). Checksub result is stored on the visit (`checksub_status`, `checksub_response`, `checksub_executed_at`).
8. Decision (`detect.js` lines 400–484): blocklist → `BLOCKED`. Active → campaign success URL or `THANKYOU`. Status `new` → HE success URL, or HOME on `packs_on_home`. `pending` → `INPROGRESS`. `grace`/`parking` → `LOW_BALANCE` via `pageTypeForSubscriptionStatus` (`campaign-page.entity.js` lines 54–72). No phone and API HE → fail URL or CG URL. `packs_on_home` with no phone: HE-only goes to ERROR; OTP and BOTH go to OTP.
9. Writes an `api_call_logs` row `he_redirect` (`detect.js` lines 488–532).

**Page paint.** `GET /page` → `getPage` (`helpers/get-page.js`). It loads campaign HTML from `templates.data`, substitutes `{{phone}}`, `{{country}}`, `{{operator}}`, `{{service_id}}`, `{{plan}}` (`variable-resolver.service.js` lines 6–13), and returns it. `direct=1` skips some render guards. It is not a security bypass for `/transition`.

**Button (`POST /transition` → `helpers/transition.js` `transition`, lines 33–141)**

- Subscribe-like actions on `NONE` / `CG_HOME` return `externalRedirect` to the CG URL (lines 68–107).
- `SUBSCRIBE_ROUTE` → `handleSubscribeRoute` (`transition-subscribe-route.js`). Calls blocklist, checksub, subscribe, then returns an outcome the browser navigates.
- CONFIRM `OTP_SENT` or `ACTIVE_SUBSCRIBER` → `handleConfirmOtpSent`.
- `CONFIRM`, or `SUBSCRIBE` with a `planId` → `handleConfirm` (`transition-confirm.js`). Queues `conversion_postbacks` unless the button says otherwise, then subscribes.
- HOME + `SUBSCRIBE` → `handleHomeSubscribe` (`transition-home.js` lines 20–42). Logs `SUBSCRIBE_CLICK`, then `flow.resolveHomeSubscribeNext`. Header injection with a phone follows edge `HEADER_RESOLVED`. Without a phone it follows `HEADER_UNRESOLVED` (ERROR). BOTH with no phone follows `HEADER_UNRESOLVED` to OTP. OTP-only follows `DEFAULT` to OTP. The edge lookup is `flowEngineService.nextPage` (`flow-engine.service.js` lines 232–246): find the node, find an edge whose `condition` matches, else `DEFAULT`, return the target `pageType`.
- OTP + `CONTINUE` → `handleOtpContinue` (`transition-otp.js`). Requires a verified visit (`otp_verified_at`), then the `OTP_VERIFIED` edge (HOME, CONFIRM, or THANKYOU).
- Anything else is 400 `Invalid page transition` (`transition.js` lines 139–141).

**OTP send/verify** is not inside `/transition`. The shadow DOM calls `POST /api/otp/send` and `/verify` (`otp.service.js` `sendOtp` line 480, `verifyOtp` line 641). Success sets `visits.otp_verified_at`. A partner txn id is stored at `otp:pending:{visitId}:{phone}` for 15 minutes (`otp.service.js` lines 125–126 and 607–615).

**Thank you / already subscribed / blocked**

- Already active at detect: success URL or THANKYOU (`detect.js` lines 404–408).
- The subscribe path can also skip when checksub says `shouldSkipSubscribe` (`interpretChecksubResponse` in `helpers/checksub-rules.js`).
- Blocked: `checkBlocked` returns `{ blocked: true }`, detect sets `nextPage=BLOCKED` (`detect.js` lines 436–437). Phones starting with `999` are blocked without an HTTP call (`partner-api.service.js` lines 344–346).
- Subscribe with `999` or the substring `fail` does not call the partner. It logs `TEST_FAIL` (`partner-api.service.js` lines 448–452).

Six more modes sit beside classic HE and OTP, each a file under `backend/src/modules/flow/flows/`: `UNIVERSE_DCB`, `ORANGE_BF`, `ASIACELL_BEECELL`, `NONE`, `CG_HOME`. DCB, Orange, and Asiacell also have their own services and public APIs. They do not all go through `transition.js`.

### Partner API configuration

Stored on `api_configs` (`api-config.entity.js` lines 19–72).

- URLs: `subscription_api` (checksub), `subscribe_api`, `blocklist_api`, `resolve_msisdn_url`. Placeholders are filled by `buildVars` (`partner-api.service.js` lines 24–41): `{{msisdn}}`, `{{phone}}`, `{{serviceId}}`, `{{country}}`, `{{operator}}`, `{{planId}}`, `{{pack}}`, `{{subServiceId}}`, `{{txid}}`, `{{clickId}}`, `{{ip}}`, `{{ua}}`. `clickId` is in the URL template vars. The JSON body strips click, rcid, campid, and visitId (lines 44–57).
- Headers: `headers_json` parsed as JSON. Invalid JSON becomes `{}` (lines 12–18).
- Method: checksub is forced GET. Anything else is GET if the resolved URL contains `?`, otherwise POST. Timeout 5s (lines 137–149).
- Success is not one configured key. Subscribe treats HTTP 2xx as success and labels from `currentStatus`, `subscriptionStatus`, `responseCode === 0`, or `response` (lines 69–81). Checksub uses `checksub_config_json`: `{ statusField, rules: [{ value, go, page, url }], missGo, missPage, missUrl }` (`checksub-rules.js` lines 60–106). Empty config falls back to `pageTypeForSubscriptionStatus`. `go` is `continue`, `page`, or `external`.
- OTP partner settings live in `otp_config_json`. HE URLs and redirects live in `he_config_json`. DCB lives in `dcb_config_json`.

### Session, Redis, limits, special numbers

There is no server session cookie for the funnel. State is the `visits` row plus Redis.

| Key | TTL | Where |
|---|---|---|
| `flow:detect:result:{visitId}` | 60s | `detect.js` 173–177, 566–569 |
| `flow:config:{campaignId}` | `FLOW_CACHE_TTL_SECONDS`, default 600 | `get-page.js` 124–134, `configuration.js` 70–73 |
| `flow:campaign:id:{id or trackingId}` | same | `helpers/campaign.js` 184–188 |
| `otp:pending:{visitId}:{phone}` | 15 min | `otp.service.js` 125–126, 607–615 |
| `otp:pending:expose:{campaign}:{vendor}:{phone}` | set on expose send | `otp.service.js` 128–129 |
| `ratelimit:ip:{ip}` / `ratelimit:visit:{id}` | 60s, block after 5 | `otp.service.js` 451–460 |
| `bruteforce:ip` / `bruteforce:visit` | 600s, block after 10 | `otp.service.js` 464–468 |
| `otp:{mobile}` | 5 min | dummy OTP only, `test.controller.js` 17–23 |
| `orange_bf:{visitId}` | 900s | `orange-bf.service.js` 413–416 |
| Asiacell dedup | 7 days | `asiacell-beecell.service.js` line 333 |
| DCB confirm lock | 30s | `universe-dcb.service.js` line 599 |

The public rate limit is an in-memory `Map`, 60s window, not Redis (`public-rate-limit.guard.js` lines 6–46). Limits: OTP send 5, OTP verify 10, transition 20, DCB status 60. It does not survive multiple processes. `GET /page` and `GET /detect-msisdn` are not rate-limited (`flow.routes.js` lines 7–11).

`999…` is a test MSISDN: blocklist hit, subscribe skipped (`partner-api.service.js` 344–346 and 448–452). Dummy OTP also accepts master code `1234` (`test.controller.js` lines 83–86).

Logs: Morgan access files `backend/logs/access/access-YYYY-MM-DD.log` (`access-log.js` lines 33–42). Business hops go to `api_call_logs` and are indexed in Elasticsearch when `ELASTICSEARCH_NODE` is set (`configuration.js` lines 57–60). Postback day files are separate (`configuration.js` lines 79–83).

### `/api/test`

No authentication (`test.routes.js`).

- `GET|POST /api/test` returns random success or failure (`test.controller.js` lines 38–46).
- `GET /api/test/otp` generates a 6-digit OTP, stores it in Redis, and returns the OTP in the JSON body. The log says master OTP `1234` also works (lines 49–66 and 83–86).
- `GET /api/test/otp/validate`.
- `GET /api/test/checksub` always returns `currentStatus: new` (lines 110–118).
- `GET /api/test/subscribe` always returns active/success (lines 125–138).
- `/api/test/dcb/...` and `/api/test/asiacell/api/v1/...` are local simulators, including `POST /api/test/dcb/proxy`.

## 4. Frontend

Admin routes are in `frontend/src/app/App.jsx` lines 70–120. Everything except login and `/subscription` requires auth. `/users` and `/admin/cache` require admin.

| Route | What it does |
|---|---|
| `/login` | JWT login |
| `/dashboard` | Overview |
| `/markets`, `/markets/:country/:operator` | Markets and their campaigns |
| `.../campaigns/:id` | Campaign detail: flow canvas tab, vendor stats, assignments, capping, API modal (`CampaignDetailPage.jsx` lines 566–613) |
| `.../edit/:pageType` | GrapesJS page editor (`CampaignBuilder` → `editor/TemplateEditor.jsx`) |
| `.../flow` | `FlowBuilderPage` redirects to campaign detail `#flow` (`FlowBuilderPage.jsx` lines 12–35) |
| `/analytics`, `/analytics/visits/:visitId` | Visit list and session detail (API log rows) |
| `/vendors` | Vendor postback URL and callback statuses |
| `/postbacks`, `/postbacks/day-logs`, `/postbacks/:id` | Conversion queue, fire, checksub-now |
| `/docs/callbacks` | Callback contract for operators |
| `/profile`, `/users`, `/admin/cache` | Profile, user admin, Redis admin |

Campaign detail is not a set of named “Integration & Settings” tabs. The studio toggle is **Flow Canvas** vs **Vendor Stats** (`CampaignDetailPage.jsx` lines 569–589). API config is a modal (`setShowApiConfig`, line 610). Capping is another modal (lines 597–608). Vendor assignment is the list under Vendor Stats: tracking link, payout percent, active toggle, allowed callback statuses (around lines 1012–1225).

### Public screens

One route, `/subscription` (`App.jsx` line 119). Page types rendered from campaign HTML: `HOME`, `OTP`, `CONFIRM`, `THANKYOU`, `INPROGRESS`, `LOW_BALANCE`, `BLOCKED`, `ERROR` (`campaign-page.entity.js` lines 5–14). Which ones exist depends on `verification_mode`. `API_EXPOSE` has no pages.

### Two editors

1. **Page canvas** is GrapesJS in `frontend/src/editor/`. Saved HTML/JSON goes to `templates.data` via `PATCH /api/campaigns/:id/pages/:pageType`. Buttons get `data-action`, `href`, or `data-actions` in the property panel (`editor/shell/PropertyPanel.jsx`, `PriorityChainModal.jsx`).
2. **Flow graph** is `@xyflow/react` in `frontend/src/components/flow/CampaignFlowBuilder.jsx`. Saved to `campaigns.flow_config` via `PUT /api/campaigns/:id/flow`. Node types are page types plus `entryPage=API_EXPOSE` (no nodes). Edge labels are conditions such as `HEADER_RESOLVED`, `OTP_VERIFIED`, `SUBSCRIBED`, `PIN_REQUESTED` (`frontend/src/components/flow/verificationModes.js` lines 495–513).

### Runtime coupling

The saved graph is not the source of truth for what a click does. The HTML attributes are. The graph matters for the default SUBSCRIBE path and for the admin display.

- The backend graph is consulted only for `SUBSCRIBE` / `CONFIRM` / OTP `CONTINUE`, and only as “given this condition, which pageType?” (`nextPage`, lines 232–246). It does not execute nodes.
- Canvas `href=OTP` calls `loadPage(page, { direct: true })` and skips the graph (`useShadowInteractions.js` lines 28 and 139–145).
- `data-action=SUBSCRIBE` calls `transitionFlow` → `POST /transition` (same file, lines 26–27).
- `data-actions` runs `runPriorityChain` in the browser, proxied by `POST /priority-check` (lines 30 and 193–207).
- DCB, Orange, and Asiacell bind their own click handlers (`setupDcbBindings.js`, `setupAsiacellBindings.js`) and often `loadPage` directly.

## 5. End-to-end trace

Classic layout, not `packs_on_home`, not API expose. Both journeys start the same.

### Shared open

1. Browser opens `/subscription?country&operator&tracking_campid&campid&click_id`. `SubscriptionPage` splits vendor `campid` from our tracking id (`SubscriptionPage.jsx` lines 39–53).
2. `useHeDetect` calls `detectMsisdnApi` (`frontend/src/services/api/flow.js` line 177) → `GET /api/flow/detect-msisdn`.
3. `flowController.detectMsisdn` (`flow.controller.js` line 44) → `flowService.detectMsisdn` → `createDetectMsisdn` (`detect.js` line 33).
4. DB write: `visits` via `resolveOrCreateLandingVisit` (`visit.js` line 33). Redis: `flow:detect:result:{id}` for 60s.

### (a) HE flow (`HEADER_INJECTION`)

5. `heService.resolve` (`he.service.js` line 591). Header provider uses the carrier header or query phone (lines 607–613). API HE calls token then MSISDN and writes `he_token` / `he_msisdn` or `he_resolve`.
6. Phone present: `checkSubscription` and `checkBlocked`. DB: `api_call_logs` rows `checksub` and `blocklist`. Visit columns `checksub_*` updated. `999…` returns blocked with no HTTP (`partner-api.service.js` 344–346).
7. `he_redirect` log (`detect.js` 488–532).
8. Frontend (`useHeDetect.js`): success URL → `location` replace. `nextPage` → `loadPage(nextPage, { direct: true })` (lines 263, 347, 513). No phone and a fail URL → leave. Otherwise `useFlowPages.loadPage` (`useFlowPages.js` line 230) calls `GET /api/flow/page`.
9. `getPage` returns HOME HTML. User clicks Subscribe. `useShadowInteractions` → `transitionFlow` (`flow.js` line 119) → `POST /api/flow/transition`.
10. `handleHomeSubscribe` (`transition-home.js` line 20). Event `SUBSCRIBE_CLICK`. If the header resolved, `nextPage(HOME, HEADER_RESOLVED)`. The default graph has no CONFIRM target for that condition. It stays toward HOME unless an edge says otherwise (`flows/HeaderInjection.js` lines 44–49). Unresolved → ERROR.
11. A pack button (`SUBSCRIBE` + `planId`, or `CONFIRM`) goes to `handleConfirm` (`transition.js` lines 121–122): pending postback row, blocklist, checksub reuse, `partnerApiService.subscribe`. DB: `conversion_postbacks` pending, `api_call_logs` `subscribe`, visit status. Response page is THANKYOU, ERROR, or a status page from checksub rules.
12. Later `GET|POST /api/flow/callback` matches the MSISDN and fires the vendor URL. Logs `billing_callback` and `vendor_postback`.

### (b) OTP flow (`OTP_ONLY`)

5. Detect does not run HE (`detect.js` lines 195–198). No `he_redirect` row. The visit is still created.
6. Frontend loads OTP or HOME from `flowConfig.entryPage` (`useFlowPages.js` lines 337–380).
7. User submits the number. `setupOtpBindings.js` calls `POST /api/otp/send` → `otpService.sendOtp` (line 480). Partner HTTP comes from `otp_config_json`. Redis `otp:pending:...` lasts 15 minutes if the partner returned a txn id (lines 607–615). Event `OTP_SEND`. Log `otp_send`. Redis `ratelimit:*` increments.
8. User submits the code. `POST /api/otp/verify` → `verifyOtp` (line 641). On success, `visits.otp_verified_at` is set and the pending key is deleted (line 765).
9. UI then `POST /transition` with `fromPage=OTP`, `action=CONTINUE` → `handleOtpContinue` (`transition.js` lines 132–136). `nextPage(OTP, OTP_VERIFIED)` is HOME or THANKYOU depending on the saved edge (`verificationModes.js` OTP_ONLY graph, lines 148–156).
10. Pack click on HOME is the same subscribe path as HE step 11: `handleConfirm` → subscribe → THANKYOU, then callback → vendor postback.

DCB, Orange BF, and Asiacell do not follow this trace. They use `setupDcbBindings` / the Orange service / `setupAsiacellBindings` and their own `/api/flow/dcb|orange-bf|asiacell` routes.

## 6. Problems and complexity

### What makes the canvas fragile

- Three authorities for “next step”: detect (`detect.js`, about 540 lines), the graph (`nextPage`), and HTML attributes (`useShadowInteractions.js`). A button can ignore the graph.
- Eight verification modes, and three of them have a second product (WAP pages vs `API_EXPOSE`) with separate services: `universe-dcb*.js`, `orange-bf*.js`, `asiacell-beecell*.js`, and the expose methods in `otp.service.js`. Each reimplements visit lookup, logging, and postback queueing.
- `flow_config` stores x/y positions and edges that runtime mostly does not walk. `applyFunnelLayoutToFlowConfig` rewrites those edges again (`flow-engine.service.js` lines 96–179), so the saved graph and the executed graph can differ.
- The public UI is a shadow DOM over raw HTML, with separate binders for OTP, DCB, and Asiacell. A template that omits `data-action` does nothing, or navigates with `href` and skips checks.
- `FlowBuilderPage` still mounts `CampaignFlowBuilder` after scheduling a redirect (`FlowBuilderPage.jsx` lines 32–36). The drag-drop page is leftover.

### Duplication and hardcoding

- Frontend `verificationModes.js` and backend `flows/*.js` both define default graphs. They can drift.
- `dev.sh` line 3 says NestJS. The app is Express.
- The `999` prefix and the subscribe `fail` substring are hardcoded (`partner-api.service.js` 344 and 448). Dummy master OTP `1234` is hardcoded (`test.controller.js` 83).
- JWT fallback secret `'fallback_secret_key'` if `JWT_SECRET` is unset (`configuration.js` line 32).
- Checksub and subscribe have no single success schema. Mapping is heuristic plus optional rules. A new partner needs a new rule row or a new provider file.
- `affiliates` has a schema and foreign keys and no admin API. Whether anything still inserts rows is **unclear**.
- The public rate limit is process-local (`public-rate-limit.guard.js` line 6). OTP has a second Redis limiter (`otp.service.js` 451). They do not match.
- `GET /detect-msisdn` and `GET /page` are unthrottled (`flow.routes.js` 7–11).
- Invalid `headers_json` is swallowed (`partner-api.service.js` 12–18). Partner failures often return a soft status. `checkBlocked` returns `{ blocked: false }` on error (lines 380–395), so a blocklist outage lets the user through.

### Security

- `/api/test/*` is mounted with no auth (`routes/index.js` line 39, `test.routes.js`). It returns live OTPs and accepts `1234`. `POST /api/test/dcb/proxy` can relay a request. If this is reachable in production, it is an open partner simulator.
- Public flow, OTP, DCB, Orange, and Asiacell endpoints have no shared secret. Anyone who knows a campaign id and vendor id can call the expose APIs. That may be intentional for vendors. There is no signature check in the route files.
- `alert_settings.telegram_bot_token` is a plain text column (`alert-setting.entity.js`).
- HE debug logs keep full partner responses, including bearer tokens. `api-call-log.service.js` `maskPhone` returns the raw phone (lines 13–16).
- `db:tunnel` pins a root SSH host and port in `package.json` line 13.
- Rate-limit identity trusts `x-forwarded-for` (`public-rate-limit.guard.js` lines 30–34).
- `templates` GET by id and the prebuilt list are unauthenticated (`templates.routes.js` lines 7–9). Campaign HTML can be fetched if the id is known. Whether that includes unpublished pages is **unclear** without a full read of `templates.controller.js`.

## 7. Refactor estimate

Target: one code module per flow (`flows/otp-flow`, `flows/he-flow`), fixed screens, campaigns store `flow_key` + API config + content JSON. Drop the free graph and the free button runtime.

### Reuse as-is

| Piece | Effort to keep |
|---|---|
| Auth, users, markets, vendors, campaign CRUD shell | small |
| `visits`, `api_call_logs`, `conversion_postbacks`, callback fire | small, keep the schema |
| `partner-api.service.js` URL fill, headers, checksub rules | small |
| `he.service.js` providers | small |
| `otp.service.js` send/verify and the expose routes, if API-expose stays | small |
| Capping, daily stats, analytics/session detail UI | small |
| Redis campaign cache | small |

### Rewrite

| Piece | Why | Effort |
|---|---|---|
| `SubscriptionPage` plus shadow binders (`useShadowInteractions`, `setupOtpBindings`, `setupDcbBindings`, `setupAsiacellBindings`, `runPriorityChain`) | This is the fragile runtime. Fixed screens replace it | large |
| `helpers/detect.js` + `transition*.js` | Collapse into per-flow functions with one decision table each | large |
| GrapesJS editor, if content becomes a schema (texts, images, pack list) instead of arbitrary HTML | The editor is the product surface today | large |
| Campaign detail “Flow Canvas” tab | Replace with a flow picker and a content form | medium |
| DCB, Orange, and Asiacell services | Keep the HTTP providers. Delete their private page-routing and call the shared flow module | medium each |
| Frontend and backend duplicate graph builders (`verificationModes.js` and `flows/*.js`) | One `flow_key` definition | medium |

### Delete after the rewrite

| Piece | Effort |
|---|---|
| `@xyflow` `CampaignFlowBuilder`, `FlowBuilderPage`, `flow_config` nodes/edges/positions | small once nothing reads edges |
| `flow-engine.service.js` graph walk (`nextPage`, `applyFunnelLayoutToFlowConfig`, reachability) | medium. `startConfig` flags must move onto the flow module first |
| Priority Chain modal and `POST /priority-check` | medium if any live campaign uses it. How many do is **unclear** |
| `funnel_layout` rewriting edges | small, once each flow module has one layout |
| GrapesJS, `templates`, and `campaign_pages` | large only if the page editor is also replaced. If HTML pages stay and only the graph is deleted, this stays |

Removing the graph only, and keeping GrapesJS pages plus the eight partner integrations, is a medium project. Replacing both the graph and the freeform HTML runtime with fixed screens is large, mostly because DCB, Orange, and Asiacell each have a second public API and their own click binder.

## 10 files to read first

1. `backend/src/modules/flow/helpers/detect.js` — landing decision.
2. `backend/src/modules/flow/helpers/transition.js` — which action calls which handler.
3. `backend/src/modules/flow/partner-api.service.js` — how partner URLs are called, including `999`.
4. `backend/src/modules/flow/flow-engine.service.js` — what the graph JSON actually does.
5. `backend/src/modules/flow/he.service.js` — HE providers, from `resolve` at line 591.
6. `backend/src/modules/otp/otp.service.js` — `sendOtp` / `verifyOtp`.
7. `frontend/src/pages/subscription/SubscriptionPage.jsx` — public boot.
8. `frontend/src/pages/subscription/useShadowInteractions.js` — canvas clicks vs the graph.
9. `backend/src/database/entities/campaign.entity.js` and `api-config.entity.js` — what a campaign stores.
10. `docs/FLOW-ARCHITECTURE.md` — invariants for detect, attribution, and redirects. Where it disagrees with code, trust the code.
