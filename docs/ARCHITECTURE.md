# html-canvas architecture

TemplateCraft (`wapManager/html-canvas`) builds and runs operator-billing subscription funnels. Admins design campaign pages. Public traffic lands on `/subscription`. The backend resolves the visit, then runs Header Enrichment, OTP, DCB PIN, or a partner billing API.

If this file and `docs/FLOW-ARCHITECTURE.md` disagree on detect, attribution, or redirects, trust **FLOW-ARCHITECTURE.md** and the code. This file is the map of the whole product: apps, the eight verification flows, and logs.

## System

Two apps, one database.

| Layer | Stack | Job |
|-------|-------|-----|
| Frontend | React 19, Vite, Zustand, GrapesJS | Admin dashboard and the public funnel |
| Backend | Express, TypeORM, JWT | Campaigns, detect, partner HTTP, postbacks |
| Data | PostgreSQL or MySQL, Redis, Elasticsearch | Visits, API logs, locks, log search |
| Access files | `backend/logs/access/access-YYYY-MM-DD.log` | Every HTTP request, one file per IST day |

Admin path: login → market (country + operator) → campaign → GrapesJS canvas.

Public path: `/subscription?...` with no login. `/flow/:campid` and `/flow/:country/:operator/:campid` redirect there.

Backend modules follow `*.routes.js` → `*.controller.js` → `*.service.js`. Routers are registered in `backend/src/routes/index.js`. The public funnel lives in `backend/src/modules/flow/` and is mounted at `/api/flow`.

Background workers start with the server (`backend/src/server.js`):

- Analytics scheduler — daily stats
- Delayed checksub — later subscription-status check, log type `delayed_checksub`
- Zero-conversion alert — fires when a market stops converting

Non-production Swagger is at `/api/docs`. Admin cache UI is `/admin/cache`.

## Three routing layers

“What happens next” is three systems. They are not substitutes for each other.

```mermaid
flowchart TD
  land[Affiliate URL] --> detect["A. Detect GET /api/flow/detect-msisdn"]
  detect --> leave[External redirect or status page]
  detect --> funnel[Show a funnel page]
  funnel --> cta{Button type}
  cta -->|Continue signup SUBSCRIBE| graph["B. Flow graph verificationMode"]
  cta -->|Go to page / URL / Priority chain| canvas["C. Canvas button"]
  graph --> next[OTP, CONFIRM, HOME, or an outcome page]
  canvas --> jump[Page jump, external URL, or checks in order]
```

| Layer | Where it is configured | When it runs |
|-------|------------------------|--------------|
| **A. Detect** | Campaign HE + `api_configs` + checksub | Landing. Leave the site, show a status page, or stay for the funnel |
| **B. Flow graph** | `verificationMode` + `flowConfig` | A `SUBSCRIBE` / `CONFIRM` / OTP-continue button → `POST /api/flow/transition` |
| **C. Canvas** | Property panel “When clicked” | Page jump, open a URL, scroll, or Priority Chain. This bypasses the graph |

The drag-drop Flow Builder page is hidden. `/flow` redirects to Campaign Detail. The mode picker plus a read-only path is the authoring UI. `flow-engine.service.js` still builds the default graph from the mode.

Registries (keep them in sync):

- Backend: `backend/src/modules/flow/flows/index.js`
- Frontend campaign detail: `frontend/src/pages/campaignDetail/flows/index.js`
- Mode labels and default graphs: `frontend/src/components/flow/verificationModes.js`

Unknown modes fall back to `BOTH`. `MSISDN_ONLY` is an alias of `HEADER_INJECTION`.

## Shared landing pipeline

Every WAP click follows this order. Visit creation happens before any partner HTTP.

1. Resolve the campaign from `country`, `operator`, and `tracking_campid` (our id, for example `BF-OBF-11`). The vendor `campid` stays separate and is only for the vendor postback template.
2. Mint one visit. An incoming affiliate `click_id` is stored as `rcid`. We mint a new internal `click_id` (UUID). Dedupe is `(campaignId, rcid)` inside about 120 seconds, with a Redis lock.
3. Run Header Enrichment only when the mode allows it (`he.service.js`).
4. If a phone was resolved and APIs are configured, run checksub and blocklist in parallel (`partner-api.service.js`).
5. Decide: external redirect, a status page (`BLOCKED`, `THANKYOU`, `INPROGRESS`, `LOW_BALANCE`), or a funnel page.
6. Every partner call is one `api_call_logs` row sharing that visit’s `visitId`, `clickId`, and `rcid`.

`SubscriptionPage` calls detect first (`resolvePhoneNumber` → `/api/flow/detect-msisdn`), then `GET /api/flow/page`. For API HE (`safaricom_masked`, `custom_http`, `custom`) the HOME/OTP pages stay hidden until detect chooses a redirect or an allowed page.

Privacy: HE redirects and partner bodies do not carry `click_id`, `rcid`, `campid`, or `visitId`. They may carry phone, country, operator, and service id. Vendor CPA postbacks do expand `{{click_id}}`, `{{rcid}}`, and `{{campid}}`. That hop is ours → vendor, after billing.

`funnel_layout=packs_on_home` runs identity and checksub before HOME. HOME is a free canvas; a pack button can subscribe from any page. Classic layout is HOME → OTP or CONFIRM → subscribe.

### Detect outcomes

| Partner result | What the user sees |
|----------------|--------------------|
| Blocklist hit | `BLOCKED` |
| Already active | Campaign success URL, otherwise `THANKYOU` |
| Status `new` | HE success URL, and a pending postback. On `packs_on_home`, pending is queued on the pack click, not on detect |
| `pending` | `INPROGRESS` |
| `grace` / `parking` | `LOW_BALANCE` |
| No phone + API HE | Fail URL, else the campaign CG URL. If neither is set, HOME (funnel mode) |
| No phone + `packs_on_home` + header-only | `ERROR` |
| No phone + `OTP_ONLY` or `BOTH` | `OTP` |

Subscribe path: `registerPending` → blocklist → checksub (once per visit + MSISDN; later steps reuse it) → partner subscribe → thank-you, error, or a status page. `data-postback="0"` skips the pending row for that button.

Canvas Priority Chain does not call partners from the browser. `POST /api/flow/priority-check` proxies the GET and logs `priority`.

### Page types

`HOME`, `OTP`, `CONFIRM`, `THANKYOU`, `INPROGRESS`, `LOW_BALANCE`, `BLOCKED`, `ERROR`.

`entryPage=API_EXPOSE` means no WAP pages. The vendor calls public APIs instead.

## Verification flows

### 1. Header Injection — `HEADER_INJECTION`

Landing resolves the number from the carrier header or ISP. A hit opens HOME (packs). A miss opens ERROR, or leaves via the fail URL / CG URL. There is no OTP page.

Conversion rule: `subscribe_or_callback` (subscribe success or operator callback, whichever is higher).

### 2. OTP only — `OTP_ONLY`

No landing HE. The user enters a number, OTP is verified, then HOME packs — or THANKYOU when Skip HOME is on. Entry can be `OTP` or `HOME`.

`entryPage=API_EXPOSE` has no pages. Vendors call the public OTP send and verify APIs (`/api/otp`). WAP conversion is `subscribe_or_callback`. API-expose conversion is `api_expose` (PIN/OTP verify).

### 3. Header Injection + OTP — `BOTH`

Default mode. HE runs first. A hit opens HOME. A miss opens OTP, then HOME after verify. On `packs_on_home`, an HE miss goes to OTP and does not take the fail redirect.

Conversion rule: `subscribe_or_callback`.

### 4. Universe Telecom DCB — `UNIVERSE_DCB`

PIN billing. Two variants, chosen by `flowConfig.entryPage`.

**WAP.** On Wi-Fi: number → choose a pack → PIN (the OTP page is reused) → `INPROGRESS` polling → `THANKYOU`, low balance, or error. An HE hit skips the number step and opens packs.

**API expose** (no pages). Vendor URLs include campaign id and vendor id:

| Method | Path |
|--------|------|
| GET | `/api/flow/dcb/:campaignId/:vendorId/config` |
| POST | `/api/flow/dcb/:campaignId/:vendorId/pincode` |
| POST | `/api/flow/dcb/:campaignId/:vendorId/confirm` |
| GET, POST | `/api/flow/dcb/:campaignId/:vendorId/status` |
| GET | `/api/flow/dcb/:campaignId/:vendorId/screen` |

Partner HTTP is `universe-dcb.provider.js`. Log types: `dcb_config`, `dcb_subscriptions`, `dcb_pincode`, `dcb_confirm`, and inbound `dcb_expose_config_in`, `dcb_expose_pincode_in`, `dcb_expose_confirm_in`, `dcb_expose_status_in`.

WAP conversion: `subscribe_or_callback`. API expose: `api_expose`.

### 5. Orange Burkina Faso — `ORANGE_BF`

Locked French VAS for `+226`. No HE.

`HOME` (number) → checksub → `CONFIRM` (plan + send OTP) → `OTP` (4-digit verify) → `THANKYOU`. An already-active subscriber goes from CONFIRM straight to THANKYOU. Blocked and error leave from OTP.

Conversion rule: `otp_payout`. A conversion is the vendor CPA fired after OTP success and the payout percent. The operator billing callback is not the conversion.

Public expose (also available beside the WAP pages):

| Method | Path |
|--------|------|
| GET, POST | `/api/flow/orange-bf/check` |
| GET, POST | `/api/flow/orange-bf/otp/send` |
| GET, POST | `/api/flow/orange-bf/otp/verify` |
| GET, POST | `/api/flow/orange-bf/unsub` |

Log types: `orange_bf_checksub`, `orange_bf_otp_send`, `orange_bf_otp_verify`, `orange_bf_unsub`, `orange_bf_sync`, and inbound `orange_bf_expose_check_in`, `orange_bf_expose_send_in`, `orange_bf_expose_verify_in`, `orange_bf_expose_unsub_in`.

### 6. Asiacell Iraq (Beecell) — `ASIACELL_BEECELL`

No HE. Anti-fraud JS, then PIN. Gateway calls go through `asiacell-beecell.provider.js`.

`HOME` → get JS → send PIN → `OTP` → verify PIN → `INPROGRESS` or `THANKYOU`. An already-subscribed user goes from HOME to THANKYOU.

Conversion rule: `callback` (operator callback). API expose uses `api_expose`.

Page-funnel routes:

| Method | Path |
|--------|------|
| GET | `/api/flow/asiacell/js` |
| POST | `/api/flow/asiacell/send-pin` |
| POST | `/api/flow/asiacell/verify-pin` |
| GET | `/api/flow/asiacell/info` |

API expose (no pages), with campaign id and vendor id in the path:

| Method | Path |
|--------|------|
| GET, POST | `/api/flow/asiacell/:campaignId/:vendorId/js` |
| POST | `/api/flow/asiacell/:campaignId/:vendorId/send-pin` |
| POST | `/api/flow/asiacell/:campaignId/:vendorId/verify-pin` |
| GET, POST | `/api/flow/asiacell/:campaignId/:vendorId/info` |

Log types: `asiacell_get_js`, `asiacell_send_pin`, `asiacell_verify_pin`, `asiacell_user_info`, and inbound `asiacell_expose_js_in`, `asiacell_expose_send_in`, `asiacell_expose_verify_in`, `asiacell_expose_info_in`.

### 7. None — `NONE`

HE, OTP, blocklist, and checksub are off. If a CG URL is set, landing returns `externalRedirect` and the browser leaves immediately. A known phone queues a pending postback before that redirect. With no CG URL the user stays on HOME.

Conversion rule: `operator_callback`.

### 8. CG via HOME — `CG_HOME`

Same identity model as None, but HOME renders first. The Subscribe click redirects to the CG URL and carries `click_id`. Conversion is the operator callback.

## Logs

Three layers. They answer different questions.

### 1. Access log — every HTTP request

Morgan writes `backend/logs/access/access-YYYY-MM-DD.log`. The file rolls at IST midnight (`backend/src/common/access-log.js`).

Each line: ISO time, method, full URL, status, response time, client IP, response size, user-agent.

This is traffic, not a business decision. A detect redirect’s reason is not in this file.

### 2. `api_call_logs` — one row per partner hop

Written by `backend/src/modules/flow/api-call-log.service.js`. The database is the source of truth. The same row is indexed in Elasticsearch for Session Detail and `/api/logs` search.

Columns: `visit_id`, `campaign_id`, `msisdn`, `rcid`, `click_id`, `call_type`, request URL, request body, response status, response body (truncated at 8000 characters), success, error message.

A healthy API-HE visit, in order:

1. Visit row
2. `he_token` then `he_msisdn` (Safaricom), or `he_resolve` (custom HTTP)
3. `checksub`, and `blocklist` when configured
4. `he_redirect` — the final decision: `fail`, `he_success`, `campaign_success`, `blocked`, a status page name, or `stay`

Shared call types: `subscribe`, `otp_send`, `otp_verify`, `otp_expose_send_in`, `otp_expose_verify_in`, `resolve_msisdn`, `priority`, `cg_redirect`, `billing_callback`, `vendor_postback`, `delayed_checksub`. Operator-specific types are listed under each flow above.

Admin UI:

- `/analytics` — campaign visits (`CampaignLogsPage`)
- `/analytics/visits/:visitId` — Session Detail, every API row for that visit

Authenticated search API (`backend/src/modules/logs/logs.routes.js`):

- `GET /api/logs/status`
- `GET /api/logs/campaign/:campaignId` and `.../aggregations` and `.../export`
- `GET /api/logs/all` and `.../aggregations` and `.../export`

### 3. `conversion_postbacks` — vendor CPA queue

One row per normalized MSISDN globally (`UQ_conversion_postbacks_msisdn`). `registerPending` sets status `pending` and refreshes attribution.

`GET|POST /api/flow/callback` finds the pending row and fires the vendor URL. That writes `billing_callback`, then `vendor_postback`.

Postback macros: `{{msisdn}}`, `{{click_id}}`, `{{rcid}}`, `{{campid}}`, `{{tracking_campid}}`, `{{offer_code}}`, `{{visit_id}}`.

Admin UI: `/postbacks`, `/postbacks/day-logs`, `/postbacks/:postbackId`.

### How a conversion is counted

`backend/src/modules/flow/flows/conversion-rule.js`. Dashboard totals sum each campaign by its own rule. Rules are not mixed.

| Rule | Flows | Count |
|------|-------|-------|
| `subscribe_or_callback` | Header Injection, OTP only, Both, DCB WAP | Higher of subscribe success and billing callback |
| `operator_callback` | None, CG via HOME, Asiacell WAP | Billing callbacks received |
| `otp_payout` | Orange BF | Vendor CPA fired after payout percent |
| `api_expose` | OTP, DCB, and Asiacell API expose | Higher of vendor sent and subscribe success |

## Public flow API

Base path `/api/flow`. Full handler map: `docs/ROUTES.md`.

| Method | Path | Role |
|--------|------|------|
| GET, POST | `/detect-msisdn` | Visit-first detect and routing. POST is the browser Safaricom HE completion |
| GET | `/entry` | Entry page from the flow graph |
| GET | `/page` | Render one campaign page |
| POST | `/transition` | Advance the funnel (`SUBSCRIBE`, `CONTINUE`, `CONFIRM`, …) |
| POST | `/priority-check` | Server proxy for Priority Chain |
| GET, POST | `/callback` | Operator billing → us → vendor CPA |
| POST | `/register-postback` | Pre-register a pending conversion row |
| * | `/dcb/...` | Universe DCB WAP and vendor expose |
| * | `/orange-bf/...` | Orange BF check, OTP, unsub |
| * | `/asiacell/...` | Beecell JS, send PIN, verify PIN, info |

## Key files

| Area | Path |
|------|------|
| Public routes | `backend/src/modules/flow/flow.routes.js` |
| Detect, page, transition | `backend/src/modules/flow/flow.service.js` and `helpers/` |
| Flow registry | `backend/src/modules/flow/flows/` |
| HE providers | `backend/src/modules/flow/he.service.js` |
| Partner checksub / subscribe | `backend/src/modules/flow/partner-api.service.js` |
| API call logs | `backend/src/modules/flow/api-call-log.service.js` |
| Vendor postbacks | `backend/src/modules/partners/postback.service.js` |
| Access log stream | `backend/src/common/access-log.js` |
| Public funnel UI | `frontend/src/pages/SubscriptionPage.jsx` |
| App routes | `frontend/src/app/App.jsx` |
| Detect / HE / attribution invariants | `docs/FLOW-ARCHITECTURE.md` |
