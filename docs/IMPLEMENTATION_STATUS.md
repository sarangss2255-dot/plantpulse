# Implementation Status

## Summary

| Area | Status |
|---|---|
| Completed | Milestone 0 audit (empty repository); **Milestone 1 — Foundation (gate green, 2026-12-03)** |
| In-progress | None — Milestone 2 planning is the next checkpoint |
| Pending | Milestones 2+ (auth/organization, business features, apps) |
| Known issues | None blocking. Advisory: jsdom 30 wants Node ≥24.15 (host runs 24.11 — tests pass, warning only); M1 shell scripts are Windows PowerShell-only by plan; the dev host's native PostgreSQL 18 service is disabled so Docker owns port 5432 |
| Test results | **10/10 passing** — design-tokens 2 (Vitest), web 2 (Vitest), api-client 2 (Vitest), mobile 1 (Jest), api 3 (pytest vs real PostgreSQL); lint 3/3, typecheck 5/5, Next.js production build, Alembic replay, `check:types-stale` — all exit 0 |
| Next milestone | Milestone 2 — Auth & Organization (own plan written at that checkpoint) |

## Details

- **Milestone 0 — Audit:** Complete. Verified the repository baseline before foundation work began.
- **Milestone 1 — Foundation:** **Complete (2026-12-03).** All 12 tasks implemented, individually reviewed, and merged from three parallel track branches; whole-branch integration review passed. Gate evidence in the Task 12 section below.
- **Mobile (Task 10):** Expo SDK **58.0.0**, Android **targetSdkVersion 36** (and compileSdkVersion 36, minSdkVersion 24) — verified with `npx expo config --type public`; satisfies the Play target-API 36 gate. Pinned via `expo-build-properties`.
- **Mobile (Task 10) Metro:** Metro starts clean (`pnpm --filter mobile start`), and a full `expo export --platform android` bundle completes successfully. On-device render is Milestone 8 territory.

### Task 9 — Mantine integration + single-reset gate (2026-12-02)

Visual single-reset check on `/demo` (`pnpm --filter web dev`, served at `http://localhost:3001` — port 3000 is held by an unrelated local process):

- ✅ **Default paragraph margins appear once (not doubled):** computed `margin-block: 0px`, applied by Tailwind preflight alone. Body line-height is 24px (1.5 — Tailwind) rather than Mantine baseline's 1.55, and body text color is `rgb(9, 9, 11)` (token foreground) rather than Mantine baseline's `#000`.
- ✅ **Mantine reset disabled:** `@mantine/core/styles/baseline.css` is deliberately not imported (`apps/web/app/mantine.css` imports every other Mantine component stylesheet). The served CSS contains neither the baseline `body, :host` rule nor its `color-scheme: var(--mantine-color-scheme)` marker. Note: Mantine v9 has no `cssReset` prop — its reset is a static stylesheet, so "disabled" means "not imported".
- ✅ **Button/input vertical rhythm matches:** the shadcn Save button and the Mantine `DatePickerInput` sit on one row with their bottoms aligned (both 232.8px); label spacing and `gap-4` rhythm are consistent, with no doubled spacing.
- ✅ **No unstyled flash:** server-rendered HTML already includes the stylesheet link, Mantine CSS variables, and the date input markup; no console errors during load.

Theme mapping verified in the browser: `--mantine-font-family` = token sans stack, `--mantine-radius-default` = `0.5rem` (token `radius.md`), `--mantine-color-pp-6` = `#2563eb` (token `color.primary`), and the shadcn primary button renders `rgb(37, 99, 235)`.

### Task 11 — Environment configuration + documentation (2026-12-02)

- **Env template:** `.env.example` documents every key with comments — `PP_DATABASE_URL` (dev default matching the Compose stack) plus empty `PP_GOOGLE_CLIENT_ID` / `PP_GOOGLE_CLIENT_SECRET` placeholders (Google sign-in lands in Milestone 2). No real secrets; `.env` remains git-ignored.
- **Root dev scripts:** added `dev:web` (`pnpm --filter web dev`), `dev:mobile` (`pnpm --filter mobile start`), and `dev:api` (venv uvicorn with `app.main:create_app --factory --reload`). The factory flag is required because `app.main` exposes `create_app()` rather than a module-level `app`.
- **Docs:** `docs/SETUP.md` (PowerShell quickstart: prerequisites, install, API venv, Compose, migrations, the three dev servers, env overrides, quality gates, contract regeneration, troubleshooting) and `docs/ARCHITECTURE.md` (monorepo map, web → Next rewrite → FastAPI → Postgres request flow, OpenAPI → `gen:types` → `api-client` contract pipeline, design-tokens → Tailwind/Mantine/NativeWind pipeline, tenancy preview). `README.md` now links both docs and carries the quickstart.
- **Secrets gate:** `git grep -nE "(postgresql\+psycopg://[^p]|client_secret\s*=\s*[^\"']*[A-Za-z0-9]{8,})" -- "*.py" "*.ts" "*.tsx"` → exit 1, no matches.
- **Quickstart verification (fresh PowerShell, documented order):** `pnpm install` → exit 0 (`Already up to date`); `pnpm api:setup` → exit 0 (venv reused, editable install rebuilt); `docker compose -f infrastructure/docker-compose.yml up -d` → exit 0 (container already running); `pnpm api:migrate` → exit 0 (baseline `0001`, no-op); `pnpm dev:web` → **HTTP 200** on `http://localhost:3000` (`GET / 200`), server stopped afterwards.
- **Dev servers beyond the required check:** `pnpm dev:api` → `GET /health 200 {"status":"ok"}`; `pnpm dev:mobile` → Metro listening on `http://localhost:8081`. Both stopped after verification; no processes left on 8000/8081.

### Task 12 — Milestone 1 verification gate (2026-12-03)

- **Step 1 (full gate, in order, all exit 0):** `pnpm lint` → 3/3 · `pnpm typecheck` → 5/5 (web, mobile, api, api-client, types) · `pnpm test` → 10/10 · `pnpm check:types-stale` → contract output matches committed `packages/types` · `pnpm api:migrate` → `PostgresqlImpl`, baseline applied · `docker compose ps` → postgres **healthy**.
- **Step 2 (repeatability):** `pnpm api:test` run again immediately → 3 passed (health, DB integration, migration replay).
- **Step 3 (all three apps run independently):** `pnpm dev:web` → **HTTP 200** on `:3000`; `pnpm dev:api` → **`GET /health 200 {"status":"ok"}`** on `:8000`; `pnpm --filter mobile start` → **Metro listening on `:8081`**. All three stopped afterwards; every port verified free.
- **Build:** `pnpm exec turbo run build` → Next.js 16.4.6 production build ✓ (routes `/`, `/_not-found`, `/demo`).
- **Whole-branch integration review:** passed — 0 Critical; 1 Important (contract packages lacked typecheck gates) fixed in `d63ca0a`; Minors fixed: mobile README de-templated, root `.env.*` ignore hardened, Android-emulator host note added.
- **Environment note:** the first gate attempt failed on host state only (an overnight reboot left the native PostgreSQL 18 service on :5432 with Docker stopped); repaired by disabling the native service — Docker is the project's development database per spec decision 6. No code was affected.
- **Visual single-reset note (Task 9):** recorded with computed-style evidence in the Task 9 section above.
