# Implementation Status

## Summary

| Area | Status |
|---|---|
| Completed | Milestone 0 audit (empty repository) |
| In-progress | Milestone 1 — Foundation |
| Pending | Milestones 2+ (apps, packages, features) |
| Known issues | None |
| Test results | `web` Vitest 2/2 passing; web typecheck, lint, and production build pass |
| Next milestone | Milestone 1 — Foundation |

## Details

- **Milestone 0 — Audit:** Complete. Verified the repository baseline before foundation work began.
- **Milestone 1 — Foundation:** In progress. Repository bootstrap, shared packages, backend, and frontend scaffolding are being added task by task.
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
