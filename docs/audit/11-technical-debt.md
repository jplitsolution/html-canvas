# Report 11: Technical debt report

## Debt that currently creates production risk

- Public test module and SSRF proxies
- JWT fallback secret
- IDOR on checksub-now
- Unsigned template token decode
- Undefined symbols in Orange BF delayed checksub and thank-you redirect
- Debug headers and unredacted HE tokens
- Optional vendor API keys on expose routes

These are defects, not style debt.

## Structural debt

| Item | Why it accumulated | Cost if left |
|---|---|---|
| God files (50 files >500 LOC) | Features landed in the nearest service/page | Slow, risky changes |
| Dual schema (`migrations` + `ensure*`) | Production hotfixes without a migrate step | Drift and silent startup warnings |
| Operator copy-paste | Each new telco copied the last | Triple bugfixes |
| Zustand + React Query | Incremental admin rewrite | Stale screens |
| Three funnel routing layers | Canvas actions vs graph vs detect | Hard to reason about “what happens next” |
| FlowBuilderPage stub | UI moved into Campaign Detail | Dead route |
| NestJS/Fastify comments | Incomplete migration | Deploy mistakes |
| Empty `api-config` module dir | Logic moved into campaigns | Noise |
| `backend/dist` Nest artifacts | Old build leftover | Confusion |
| Affiliates table without CRUD | Partial partner model | Schema clutter |

## Quality-process debt

- Backend has no `lint` or `test` npm script
- Frontend lint fails
- Frontend tests configured but absent
- Backend tests hang because Redis stays connected
- CI deploy workflow does not run lint or tests (`.github/workflows/deploy.yml` only SSHs and deploys)
- Swagger mounted with empty paths

## Dependency debt

Unused or weakly used:

- frontend `zod`
- frontend `react-resizable-panels`
- backend `pdfkit` only in a one-off script
- backend BullMQ only for one worker
- backend `mysql2` only if MySQL mode is used

`serve` **is** used by `frontend/start.sh`. Do not remove it.

## Documentation debt

Existing docs (`FLOW-ARCHITECTURE.md`, `ARCHITECTURE.md`, `ROUTES.md`) are useful. `ROUTES.md` is incomplete versus actual flow/otp/dcb/asiacell routes. Deploy comments are stale. `docs/CODEBASE-AUDIT.md` is a 15 Dec snapshot and should not be treated as current.

## Debt that should not be “cleaned” casually

- Public unauthenticated funnel APIs — required for WAP traffic
- JSON config columns — match current campaign editor
- Payout hold / approval Redis logic — product behavior
- Raw SQL in reports — justified for aggregates
- GrapesJS HTML storage — core product
