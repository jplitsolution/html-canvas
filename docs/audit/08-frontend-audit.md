# Report 8: Frontend audit

## Stack in use

React 19 + Vite 8 + React Router 7. Admin state is split between TanStack Query and Zustand. HTTP is mostly `services/api/client.js` (`fetch`, 15s timeout, inflight GET dedupe). GrapesJS powers the canvas. Tailwind 4 is the styling system. There is no form library; `zod` is unused.

## Routing and auth

`App.jsx`:

- Public: `/login`, `/subscription`, `/flow/...` redirects
- Protected admin routes via `RequireAuth`
- Admin-only: `/users`, `/admin/cache`
- Unknown paths redirect to `/dashboard` (line 121) — no 404

JWT is stored in `localStorage` (`client.js` 7–16). `AuthContext` loads `/auth/me` once. Login succeeds then `window.location.reload()` (`LoginPage.jsx` 27) because context is not updated in place.

`apiClient` does not globally clear the token on 401.

## Component architecture

Reusable primitives exist under `components/ui`. Admin pages are route-level monoliths. The editor is a real feature module and should stay that way.

Public funnel code under `pages/subscription/` is the better-factored frontend area: page load, HE detect, shadow interactions, OTP/DCB bindings.

## Confirmed frontend defects

1. **BUG-002** `useShadowInteractions.js:287` calls `isExternalHttpRedirect` without importing it. Thank-you pages with an external success URL will throw.
2. **BUG-003** `FlowCampaignSettings.jsx:83` returns null, then `useMemo` at 156–167. Campaign detail can crash while loading.
3. Frontend lint: 57 errors / 78 warnings. Many are `set-state-in-effect`; the two above are functional bugs.
4. `npm test` fails: no test files. `vite.config.js` points at missing `tests/setup.js`. Playwright `testDir` `./tests/e2e` is missing.

## State management

- Query: Dashboard, Markets, Users, some campaign lists
- Zustand: editor, CampaignLogs, Postbacks, Vendors, Campaign Detail `loadCampaign`
- `useCampaignQueries.js` mutates Zustand after Query updates — dual cache

This is the main frontend maintainability issue, not a reason to rewrite the editor store.

## API integration

Central client is good. Gaps:

- No global 401 handling
- `CampaignDetailPage` uses raw `fetch` for a screen URL
- Legacy upload modal bypasses auth and hits the wrong path (currently unused)

## Public funnel XSS / HTML

`shadowDom.js` assigns campaign HTML into open shadow root after `sanitizeSavedPageHtml`. That function (`wysiwygContract.js` 112–139) only strips absolute layout. It does not remove scripts, inline handlers, or `javascript:` URLs. `innerHTML` does not execute `<script>` tags, but inline handlers and dangerous URLs remain a stored-HTML risk if an admin account or API is abused.

## Loading / error / empty states

Present but inconsistent. Several analytics effects have empty catches. `GlobalErrorBoundary` wraps the app; `setSafeMode` is not on the store, so Safe Mode is a no-op (`GlobalErrorBoundary.jsx` 43–52). Unused `ErrorBoundary.jsx` remains.

## Accessibility and responsive design

Positive: skip link in `App.jsx` 64–66, `ScreenReaderAnnouncer`.  
Gaps: `Modal.jsx` has no `role="dialog"`, focus trap, or Escape handling. Data tables are dense. Tailwind `sm:` is used in places; large report tables will overflow on small screens.

## Performance (code-level, not profiled)

- Route-level lazy loading is in place
- `starterTemplates.js` (2,549 LOC) is static HTML bundled with the editor
- GrapesJS and flow builder are heavy; Vite already splits grapesjs
- StrictMode double-fetch is mitigated by `apiClient` inflight dedupe

## What to split vs keep

Split when it improves ownership:

- `PropertyPanel.jsx` by trait group
- `CampaignApiConfigModal.jsx` by existing flow tabs
- Report pages’ shared table chrome

Keep together:

- `overlayStacking.js` if it is one WYSIWYG algorithm
- subscription hooks that already separate HE / pages / clicks

## Dead frontend code

- `FlowBuilderPage` redirect stub
- unused ErrorBoundary
- unused ImageContainer/ImageUploadModal
- unused `zod` and `react-resizable-panels`
- `pages/SubscriptionPage.jsx` shim is harmless
