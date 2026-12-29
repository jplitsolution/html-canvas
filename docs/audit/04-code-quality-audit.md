# Report 4: Code quality audit

Evidence is from source reads plus ESLint runs on 29 Dec 2026.

## Size and responsibility

Files over 500 LOC are not automatically wrong. These files mix unrelated jobs:

| File | LOC | Mixed responsibilities |
|---|---:|---|
| `backend/src/modules/partners/helpers/postback-query.js` | 2060 | scope, list, summary, day report, CSV stream |
| `backend/src/modules/otp/otp.service.js` | 1664 | WAP OTP, expose OTP, rate limits, logging, Orange hooks |
| `backend/src/database/index.js` | 981 | DataSource + 20 schema patch functions |
| `frontend/src/editor/shell/PropertyPanel.jsx` | 2482 | typography, layout, click actions, OTP/DCB fields |
| `frontend/src/pages/CampaignLogsPage.jsx` | 2118 | helpers + charts + tables + filters |
| `frontend/src/components/dashboard/CampaignApiConfigModal.jsx` | 1747 | HE, OTP, DCB, checksub, vendor matrix |

## Lint results

Backend: **19 errors, 38 warnings**.  
Frontend: **57 errors, 78 warnings**.

Confirmed defect examples:

- `orange-bf.service.js:653` — `scheduleDelayedChecksub` is not defined (`no-undef`).
- `useShadowInteractions.js:287` — `isExternalHttpRedirect` is not defined (`no-undef`). The helper exists in `flowHelpers.js:83` and is imported by sibling hooks, but not by this file.
- `FlowCampaignSettings.jsx:83` returns null, then lines 156–167 call `useMemo` (rules-of-hooks).

## Empty catches and swallowed errors

Backend ESLint `no-empty` hits include:

- `analytics.service.js:521`
- `delayed-checksub.worker.js:360,364,435,591`
- `orange-bf.service.js` multiple lines including 255, 370, 433

`redis.service.js` get/set/del catch and ignore errors (lines 49–80). That is a deliberate cache fail-open, but it hides outages.

Frontend empty blocks include `dcbStageUi.js:226,293` and several editor utilities.

## Console logging

Backend src: 154 `console.*` calls. Startup, Redis, workers, and test controller all log to stdout. Access logs also write daily files (`app.js` 49–56). There is no structured logger.

## Dead / unused code

- Empty `backend/src/modules/api-config/`
- `frontend/src/components/common/ErrorBoundary.jsx` unused
- `ImageContainer.jsx` / `ImageUploadModal.jsx` unused by the rest of `src`
- `FlowBuilderPage.jsx` always redirects to campaign detail (`lines 32–36`)
- `zod` unused
- `react-resizable-panels` unused
- `backend/dist` NestJS leftovers
- `sms-provider.interface.js` is a 1-line stub
- Duplicate import of `runDelayedChecksubNow` in `partners.controller.js` (top-level unused, dynamic import used)

## Naming and consistency

- Backend files: `*.service.js` vs helpers vs `priority.controller.js` in helpers
- Frontend: `pages/SubscriptionPage.jsx` is a 1-line re-export of `pages/subscription/SubscriptionPage.jsx`
- Comments in `dev.sh`, `deploy.sh`, nginx still say NestJS or Fastify
- `maskPhone` does not mask

## Async / error handling

- `asyncHandler` is used widely — good.
- Some controllers still wrap their own try/catch (`analytics.controller.js` visitDetail).
- `server.js` has no SIGTERM handling.
- Tests that import Redis leave the process alive.

## Hardcoded configuration

- JWT fallback secret
- Dummy OTP/PIN `1234` in test module
- Default Orange BF test MSISDN `66649028` in `orange-bf.service.js` lines 31–32
- `db:tunnel` remote host in `package.json`
- CORS always allows localhost (`app.js` 32–36)

## SOLID / DRY / KISS

- SRP: violated by the god files above.
- DRY: operator expose stacks, report pages, capping modals, `resolveUserScope`.
- KISS: public funnel is inherently complex; extra complexity comes from three routing layers plus per-operator copies.
- Over-engineering: empty Swagger, unused Query/Zustand overlap, unused deps.
- Under-engineering: no env validation, no shared request schemas, no CI lint gate.

## Input validation

Admin controllers check presence of a few fields. There is no shared schema. Public flow endpoints accept `visitId`, `campaignId`, URLs, and MSISDN from the client with limited proof.

## Style

Backend uses semicolons; frontend often omits them. Both are consistent internally. Prettier configs exist. ESLint is not in `package.json` scripts for backend.
