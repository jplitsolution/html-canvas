# Report 6: Database audit

## Access pattern

- TypeORM DataSource in `backend/src/database/index.js`
- `synchronize: false` (line 44) — good
- Postgres pool `max: 20` (lines 47–48)
- Services use `getRepository`, QueryBuilder, and raw `ds.query`
- No repository classes

Raw SQL is justified for:

- schema patches
- reporting aggregates
- MySQL/Postgres dialect branches

Raw SQL is not required for ordinary CRUD already expressed with repositories.

## Entities (17)

Registered in `entities/index.js` lines 64–81:

`users`, `templates`, `vendors`, `affiliates`, `countries`, `operators`, `campaigns`, `campaign_trackings`, `campaign_pages`, `api_configs`, `visits`, `visit_events`, `conversion_postbacks`, `api_call_logs`, `daily_stats`, `alert_settings`.

Design notes:

- Campaign behavior is stored as JSON/text: `flow_config`, `otp_config_json`, `he_config_json`, `checksub_config_json`, `dcb_config_json`. Flexible, weakly validated.
- `affiliates` exists; partner HTTP API is vendor-centric. Affiliate is weakly used.
- `alert_settings.telegram_bot_token` is stored in DB and returned by the settings API.
- `conversion_postbacks` unique index on `msisdn` globally (`conversion-postback.entity.js` 173–178). One conversion row per phone across all campaigns.

## Relationships and constraints

Initial migration `1730000000000-InitialSchema.js` **does** declare FKs for users, campaigns, pages, api_configs, visit_events (lines 40–54, 150–214).

Later high-volume tables were added **without** FKs:

- `conversion_postbacks` (`1820000000000-AddPostbacksAndHe.js` 51–70): `visit_id`, `campaign_id`, `vendor_id` are plain ints
- `api_call_logs` (`1830000000000-AddRcidAndApiCallLogs.js` 43–58): same

EntitySchema relations exist for some models (`campaign.entity.js`, `visit.entity.js`) but later log/postback entities store ids without ORM relations.

## Migrations vs runtime patches

30 migration files exist, from `1730000000000-InitialSchema.js` through `2000000000001-AddMarketZeroConvAlerts.js`.

`initDatabase()` then runs 20+ `ensure*` functions (`database/index.js` 53–78). Failures are `console.warn`’d, and startup continues. That can produce a running API against an incomplete schema.

This dual path is the main database maintainability issue (DB-001).

`otp_requests` was added in `1760000000001` and later cleanup left drop commented in `1810000000000`. Whether the live table still exists cannot be confirmed from code alone.

## Indexing

Present and useful:

- visits: campaign, rcid
- postbacks: visit, campid, click_id, delayed checksub, campaign+created_at, created_at+id
- api_call_logs: msisdn, rcid, click_id, visit_id

Gaps / risks:

- Unique MSISDN may be the wrong grain for multi-campaign traffic
- List endpoints without pagination (`GET /api/campaigns`) will scan more as data grows
- No evidence from this audit of missing indexes proven by `EXPLAIN`; that needs a live DB

## Transactions and races

- Visit creation uses a Redis lock `flow:vlock:{campaignId}:{rcid}` (`visit.js`)
- Callback idempotency uses Redis SET NX and fails open (`flow.controller.js` 531–533)
- Unique MSISDN insert races are possible under concurrent callbacks
- Delayed checksub lock is per MSISDN, not per postback (`delayed-checksub.worker.js` ~168)

## Query quality

Evident from code, not from profiling:

- `campaignsService.findAll` loads pages.template and trackings.vendor
- `analytics.getCampaignAnalytics` issues many separate counts
- `getCampaignActivityLogs` loads visit events relation per page
- `exportLogs` loads every campaign and vendor for labels
- `alerts.service.findZeroConversionMarkets` loops operators with per-operator counts

## Data-loss / consistency

- `synchronize: false` protects against accidental ORM drops
- Runtime `ensure*` is additive and mostly idempotent
- ES is a best-effort mirror of visit events; SQL remains source of truth for several log views
- Unique MSISDN + nullable MSISDN (migration 192) allows multiple NULL rows in Postgres

## Recommendation

1. Make migrations the only schema path; fail startup if migrations are pending.
2. Keep `ensure*` only as a documented emergency bridge, then delete.
3. Add FKs on postbacks and api_call_logs after orphan cleanup.
4. Revisit global unique MSISDN with product owners before changing conversion semantics.
