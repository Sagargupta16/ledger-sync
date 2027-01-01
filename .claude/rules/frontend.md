---
paths:
  - "frontend/**"
  - "pnpm-lock.yaml"
  - "pnpm-workspace.yaml"
  - ".sonarcloud.properties"
---

# Frontend

Paths and links below are relative to the repo root.

## Contracts the code does not announce

- **Session boundaries**: `lib/session.ts` aborts old work, advances its generation, cancels and clears query caches and resets the preferences store. Request dispatch and publication keep and check the original signal; queued user mutations include the generation in their keys. The authenticated layout is keyed by identity to discard local drafts on account or demo changes. Token refresh within the same identity keeps the generation. Transaction-only resets keep the settings stores; full resets clear them. Theme and motion stay device preferences.
- **Queries**: `hooks/api/` uses `staleTime: Infinity`. A figure that depends on preferences or classifications takes a `calculations` key so `invalidatePreferenceDependents` refreshes it; an upload clears the whole cache.
- **API client**: OAuth uses an isolated client without cookies or demo interception. Demo mode answers every GET from `DEMO_ROUTES` in `services/api/client.ts` (first substring match wins); feature resolvers in `lib/demo/` load through `lazyDemo(...)` to stay out of the first-load bundle.
- **Stores**: `preferencesStore` is the public import path for preference types, defaults and hydration.
- **Tax data**: `lib/tax-config/` holds versioned fiscal-year rules with newest-first fallback (from Tax Year 2026-27 the Income-tax Act 2025 applies). The AIS modules in `lib/tax/` run in the browser: the PAN, date of birth and file never leave the tab.
- **Settings links**: link to a section with `settingsLink('<section title>')` (`constants/settingsSections.ts`), which opens it and scrolls to it, never to bare `ROUTES.SETTINGS`.
- **Settings save**: ordinary preferences and salary, RSU and growth inputs batch into one preferences request; classification and rule writes stay separate. Save waits for the affected writes before final rehydration and keeps drafts on partial failure.
- **Workers** are bundled from an inline `new Worker(new URL(...), { type: 'module' })`; the CSP allows `worker-src 'self'`.
- **SheetJS** comes from the vendor CDN tarball in `package.json`, not npm; keep that pin.

## PWA and phones

- **PWA**: config is the `VitePWA` plugin in `frontend/vite.config.ts`; manifest `start_url` and `scope` are relative for `/ledger-sync/`. API data has no service-worker cache. `public/push-sw.js` is imported into the generated worker for Web Push, and the worker is off under `pnpm run dev`. Icons come from `frontend/public/pwa-icon-source.svg` via `pnpm run generate:icons`; `pwa-assets.config.ts` overrides the apple transform (`padding: 0`, transparent) so iOS applies its own mask. Do not pass `--preset` to that generator, it overrides the config file. An update deletes the previous build's chunks, so `main.tsx` reloads once on `vite:preloadError`; a second failure within 60 seconds falls through to `ChunkErrorBoundary`, so it never loops.
- **Installed-app orientation (iOS Home Screen)**: manifest `orientation` stays `any`. iOS ignores it and `screen.orientation.lock()`, and a `portrait` lock on Android breaks WCAG 2.1 SC 1.3.4, so every layout must work in landscape. Do not re-add `apple-mobile-web-app-status-bar-style`: `black-translucent` is called deprecated on webkit.org/b/317153, and Home Screen apps do not draw below the status bar anyway. Keep `viewport-fit=cover`; anything fixed to a screen edge pads `env(safe-area-inset-*)` on that edge plus the sides (the notch moves left or right in landscape). The `short-landscape:` variant (`index.css`) compacts phone chrome. Toasts take offsets from the `--toast-offset-*` variables. Desktop Chromium cannot reproduce WebKit standalone bugs: verify those on a real iPhone after deleting and re-adding the Home Screen icon.
- **Mobile navigation**: below `lg` a bottom tab bar (Dashboard, Transactions, Cash Flow, More) replaces the sidebar, and `/more` mirrors all desktop navigation groups. `AppLayout` reserves tab-bar and home-indicator space. Use `h-dvh`, not `h-screen`, in layout primitives.

## Toolchain Gotchas

- **Two TypeScripts: 7 compiles, 6 lints.** In `frontend/package.json`, `typescript` is an npm alias for `@typescript/typescript6` (command `tsc6`), so typescript-eslint, whose peer range stops below 6.1.0, gets the TypeScript 6 API; `typescript7` is an alias for TypeScript 7, which owns the `tsc` that `type-check` and `build` run. Do not replace the aliases with a `.pnpmfile.cjs` hook (Renovate runs pnpm with `--ignore-pnpmfile`, so its lockfiles then fail CI), and do not name the TS 7 alias `@typescript/native` (typescript-estree takes that name as an optional peer). Go back to one `typescript` once a stable typescript-eslint accepts TS 7.
- **The router is `react-router` 8**: import from `react-router`, never `react-router-dom`. It needs Node 22.22 or later.
- **Vitest 5 and jest-dom**: `frontend/src/test/jest-dom-vitest.d.ts` re-declares the matchers because the pinned jest-dom 7.0.1 does not type Vitest 5. jest-dom 8.0.0 does (checked 2026-12-29), and majors are paused in `renovate.json`: bump it by hand, then delete the shim.
- **`!important` lives only in `frontend/src/styles/overrides.css`**, for overrides that must beat inline styles (theme cross-fade, Reduced motion, print). `index.css` has none. SonarCloud no longer analyses the repo, so `.sonarcloud.properties` is a leftover.

## New Feature Patterns

- **New page**: a single file `<PageName>Page.tsx` in `pages/` while it stays under 250 lines; past that a kebab-case directory with a thin `<PageName>Page.tsx`, `use<Page>.ts`, `types.ts`, `<page>Utils.ts` and `components/`. Add the lazy import in `App.tsx` (import the page file itself, not a barrel) and the sidebar entry. Only Home, Dashboard, OAuth Callback and Demo Entry are eager; document the reason before adding one.
- **New hook**: API hooks go in `hooks/api/` (TanStack Query, `staleTime: Infinity`), UI hooks in `hooks/`. Mutation hooks capture `getSessionSignal()` during render, include `getSessionGeneration()` in their key, assert the captured session before service dispatch and carry the signal through `onMutate` context; check it with `isCurrentSession()` before publishing results or invalidating caches.
- **New store**: Zustand only for truly global state (auth, preferences). Page state is local or in URL params.

## Code conventions

- Import order: React, third-party, `@/components`, `@/hooks`, `@/lib`, `@/types`, `@/constants`, relative. Use `@/` for non-relative imports, never `../../`.
- No `index.ts` barrels in `pages/`, and no new barrels elsewhere; delete a barrel line once nothing imports that name through it.
- Data comes through TanStack Query, never a raw `useEffect` plus `fetch`.
