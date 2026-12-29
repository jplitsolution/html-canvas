# Report 1: Repository overview

## What this system is

TemplateCraft / WAP Manager builds operator-billing subscription funnels. Admins design campaign pages in a GrapesJS canvas. Public traffic hits `/subscription` with no login. The backend creates a visit, resolves MSISDN via Header Enrichment or user input, talks to partner billing APIs, and records conversions/postbacks.

Workspace root contains only this app plus `CURRENT-FLOWS-AND-APIS.md`.

## Actual technology stack

Verified from manifests **and** imports. Installed is not the same as used.

### Backend (`backend/package.json`)

| Technology | Installed | Actively used | Notes |
|---|---|---|---|
| Node.js ESM | yes | yes | `"type": "module"` |
| Express 5.2 | yes | yes | `app.js`, routers |
| TypeORM 0.3 | yes | yes | EntitySchema, QueryBuilder, raw SQL |
| PostgreSQL / `pg` | yes | yes | Default `DB_TYPE` |
| MySQL / `mysql2` | yes | partial | TypeORM driver if `DB_TYPE=mysql`; no direct `mysql2` import |
| Redis / ioredis | yes | yes | cache, OTP, capping, locks |
| BullMQ | yes | partial | only `zero-conversion-alert.worker.js` |
| Elasticsearch | yes | yes | `search.service.js`, optional if node unset |
| JWT / bcrypt | yes | yes | auth |
| AWS S3 | yes | yes | upload path if configured |
| Cloudinary | yes | yes | upload fallback |
| Multer | yes | yes | memory upload |
| cron | yes | yes | analytics + delayed checksub |
| nodemailer | yes | yes | alert emails |
| exceljs | yes | yes | log export + scripts |
| pdfkit | yes | scripts only | `scripts/generate-zain-pdf.mjs` |
| swagger-ui-express | yes | partial | UI mounted, `paths: {}` empty |
| axios | yes | yes | partner HTTP |
| morgan | yes | yes | access logs |
| helmet | no | no | missing |
| express-rate-limit | no | no | custom in-memory guard instead |

### Frontend (`frontend/package.json`)

| Technology | Installed | Actively used | Notes |
|---|---|---|---|
| React 19.2 | yes | yes | |
| Vite 8 | yes | yes | build tool |
| React Router 7 | yes | yes | `App.jsx` |
| Zustand 5 | yes | yes | editor, partners, some analytics |
| TanStack Query 5 | yes | yes | dashboard/markets/users/campaigns |
| Axios | yes | partial | only legacy `ImageUploadModal.jsx` |
| fetch `apiClient` | n/a | yes | primary HTTP client |
| GrapesJS | yes | yes | editor |
| `@xyflow/react` | yes | yes | flow builder |
| Recharts | yes | yes | dashboard + campaign logs |
| Tailwind CSS 4 | yes | yes | `@tailwindcss/vite` |
| lucide-react | yes | yes | 47 files |
| zod | yes | **unused** | zero imports |
| react-resizable-panels | yes | **unused** | zero imports |
| serve | yes | yes | `frontend/start.sh` production static server |
| Vitest / Playwright | yes | configured, unused | no `frontend/tests` |
| Form library | no | no | HTML5 + manual checks |
| UI kit | no | no | in-house `components/ui` |

## Folder structure

```
html-canvas/
  backend/
    src/
      app.js, server.js
      config/configuration.js
      common/          middleware, redis, admin, rate limit, access log
      database/        DataSource, entities, migrations, seed
      modules/         feature modules
      routes/index.js
    tests/             6 node:test files
    scripts/           setup, e2e, inspect, excel/pdf
    logs/, uploads/    runtime
    dist/              leftover NestJS build artifacts
  frontend/
    src/
      app/             router + bootstrap
      pages/           route screens
      pages/subscription/  public funnel runtime
      editor/          GrapesJS canvas
      components/      ui, dashboard, flow, partners
      services/api/    HTTP
      store/           Zustand
      hooks/queries/   TanStack Query
    dist/              Vite build
  docs/
  deploy/nginx/
```

### Backend directories

| Directory | Responsibility | Organization |
|---|---|---|
| `src/common` | Cross-cutting auth, errors, Redis, rate limit | Small and coherent |
| `src/config` | Env mapping | No validation |
| `src/database` | ORM, migrations, seed, runtime schema patches | `index.js` is oversized (981 LOC) |
| `src/modules/*` | Feature routes/controllers/services | Mostly consistent; `flow` is much larger than others |
| `src/modules/api-config` | Empty leftover directory | Should be removed or implemented |
| `src/modules/flow` | Public funnel, partner integrations, workers | Mixed controller/helper/service styles |
| `src/routes` | Mount table | Clear |
| `tests` | Unit tests | Narrow coverage |
| `scripts` | Ops/e2e | Not wired as `npm test` |
| `dist` | Stale NestJS output | Dead artifact |

### Frontend directories

| Directory | Responsibility | Organization |
|---|---|---|
| `app` | Router, providers | Clear |
| `pages` | Screens | Several 1,200–2,100 LOC pages |
| `pages/subscription` | Public runtime | Reasonable split into hooks/bindings |
| `editor` | Canvas | Feature-based and appropriate |
| `components/ui` | Primitives | Reusable |
| `components/dashboard` | Admin modals | `CampaignApiConfigModal` is 1,747 LOC |
| `services/api` | HTTP | Mostly centralized; some raw fetch/axios remain |
| `store` | Zustand | Overlaps Query |
| `hooks/queries` | Query hooks | Incomplete coverage vs Zustand |
| `context` | Auth + theme | Thin |

Naming is mostly kebab-case on the backend and PascalCase for React components. Exceptions: `priority.controller.js` lives under `flow/helpers`, seed scripts sit at backend root (`seed_dummy.js`), and docs still mention NestJS/Fastify.

## Runtime topology

- Dev: `./dev.sh` starts backend `:3000` and Vite.
- Prod: PM2 `templatecraft-api` + `templatecraft-web` (`serve` on 8080), nginx proxies `/api` to `:3000`.
- GitHub Actions SSHs and runs `deploy.sh`.
- Deploy comments still say NestJS/MySQL/Fastify; runtime is Express + Postgres-capable TypeORM.

## Metrics snapshot

| Area | Files | LOC | >150 | >250 | >400 | >500 |
|---|---:|---:|---:|---:|---:|---:|
| Backend src | 203 | 41,684 | 71 | 51 | 28 | 21 |
| Frontend src | 223 | 53,824 | 86 | 65 | 39 | 29 |
| Backend tests | 6 | 1,205 | 3 | 2 | 1 | 0 |
| Backend scripts | 17 | 4,098 | 9 | 5 | 2 | 2 |

Largest backend file: `postback-query.js` (2,060).  
Largest frontend file: `starterTemplates.js` (2,549), then `PropertyPanel.jsx` (2,482).
