# Report 5: Code reusability and duplication

Do not centralize logic that is operator-specific. The items below are the same job copied.

## Duplicate backend logic

### 1. User scope resolution

- Files: `partners/helpers/postback-query.js` ~99–116; `analytics/daily-stats.service.js` ~55–72
- Logic: load user’s campaigns and vendors, return id lists
- Justified? No
- Shared location: `modules/partners/helpers/user-scope.js` or `common/`
- Risk: low if the helper stays read-only

### 2. Phone masking stubs

- Files: `flow/api-call-log.service.js` 13–16; `search/search.service.js` 108–110
- Logic: both named `maskPhone` and both return the trimmed full number
- Shared location: `common/` after deciding the real mask policy

### 3. JSON boolean SQL helper

- Files: `search.service.js` ~618–627; `analytics.service.js` ~333–342
- Shared location: `database` or `common` SQL helper

### 4. Operator WAP vs expose stacks

- Universe DCB: `universe-dcb.service.js` (653) and `universe-dcb-expose.service.js` (1035)
- Orange BF: `orange-bf.service.js` (798) and `orange-bf-expose.service.js` (184)
- Asiacell: `asiacell-beecell.service.js` (496) and `asiacell-beecell-expose.service.js` (759)
- Duplicated: vendor resolution, visit minting, api_call_logs, postback queue, capping/approval
- Shared location: `flow/expose/vendor-auth.js`, `flow/expose/visit-factory.js`
- Risk: medium — expose auth currently differs by operator; a shared helper must not weaken the strictest rule
- Do **not** merge provider HTTP dialects; those are genuinely different

### 5. Delayed checksub scheduling

- `delayed-checksub.worker.js` exports `scheduleDelayedChecksub`
- `orange-bf.service.js:653` calls it without importing — duplication-by-omission / missing reuse

### 6. Logs controller filter blocks

- `logs.controller.js` ~62–186 repeats campaign/market filter assembly for search, export, aggregations
- Shared location: `logs/helpers/log-query.js`

## Duplicate frontend logic

### 7. Report pages

- `CampaignLogsPage.jsx` (2118), `PostbacksPage.jsx` (1293), `PostbackDayLogsPage.jsx` (1227), `SessionDetailPage.jsx` (1298)
- Shared: date filters, tables, export buttons, campaign/vendor pickers
- Shared location: `components/reports/` for table chrome only
- Do not merge the data models; postbacks and visit logs differ

### 8. Capping modals

- `CampaignCappingModal.jsx` (344) and `VendorCappingModal.jsx` (320)
- Shared location: `components/dashboard/CappingModal.jsx` with a scope prop
- Risk: low if save APIs stay separate

### 9. Date presets

- `DatePresetBar` + `useDateRangeFilter` used on Dashboard/Campaign Detail
- Log/postback pages reimplement similar presets
- Shared location: existing hook, adopted by remaining pages

### 10. Flow registries

- Backend `modules/flow/flows/index.js`
- Frontend `pages/campaignDetail/flows/index.js`
- Frontend `components/flow/verificationModes.js`
- These must stay in sync by convention. A shared JSON contract would help; a single runtime package is optional.

### 11. Upload clients

- Canonical: `services/api/upload.js` → `POST /api/uploads`, field `file`, bearer token
- Legacy: `ImageUploadModal.jsx` → `/api/upload/image`, field `image`, axios, no token
- Recommendation: delete the unused legacy pair (`ImageContainer` + `ImageUploadModal`)

## Shared component opportunities

Already reusable and should stay: `components/ui/*`, `Modal.jsx`, `apiClient`, `report-filters.js`.

Should become reusable: report table shell, capping form, date range, expose vendor auth.

Should **not** be forced into one generic component: GrapesJS PropertyPanel vs admin forms; operator provider payloads.

## Centralization risks

- Funnel behavior is production-critical. Extract helpers behind the current function names first; do not change detect/transition outcomes in the same change.
- Approval/payout fail-open behavior is product logic (`payout.js` 14–16). Do not “fix” it as duplication cleanup.
