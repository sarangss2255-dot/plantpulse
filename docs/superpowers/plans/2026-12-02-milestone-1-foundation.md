# Milestone 1 — Project Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the PlantPulse monorepo foundation — pnpm/Turborepo workspace with Next.js web, Expo mobile, and FastAPI api apps, PostgreSQL via Docker, shared tooling/tokens/codegen, and green lint/type/test gates — so every application runs independently.

**Architecture:** pnpm workspaces + Turborepo orchestrate the two TypeScript apps and shared packages; `apps/api` is a standalone Python project driven by cross-platform commands (Python deps never touch pnpm). PostgreSQL runs in Docker Compose only; apps run natively. Shared contract flows one way: FastAPI OpenAPI → generated TS types/client → both frontends. Design tokens are platform-neutral CSS variables mapped separately into Tailwind/shadcn (web), Mantine theme (web), and NativeWind (mobile).

**Tech Stack:** Node 24 LTS, pnpm (exact version pinned via `packageManager`), Turborepo, Next.js 16 (App Router, TS strict, Tailwind v4, shadcn/ui), Mantine 8 (widgets only), Expo (current stable SDK targeting **Android API ≥36** — Play policy since 2026-08-31, TS strict, NativeWind), Python ≥3.12, FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic, psycopg3, pytest, ruff, mypy, PostgreSQL 17 (Docker), Vitest, Jest (jest-expo), openapi-typescript + openapi-fetch.

**Spec:** `docs/superpowers/specs/2026-12-02-plantpulse-design.md` (the plan argues from the spec; executors read both)

## Global Constraints

- Never hardcode operational business data; never expose secrets in source — env only, with `.env.example` placeholders.
- Never bypass Alembic migrations for schema changes; never fake API responses; no non-functional buttons.
- TypeScript `strict: true` everywhere; never import web-only shadcn components into React Native.
- Every command in this plan must run in **Windows PowerShell** (no bash-only syntax, no `&&` chaining).
- `apps/api` is Python-only: its commands are `python`/`py`, orchestrated by Turbo task scripts — never `pnpm install` inside it.
- Backend tests run against **real PostgreSQL** (isolated test DB), never SQLite.
- Design tokens are single-sourced CSS variables; Tailwind, Mantine, and NativeWind each map from them — no duplicated color literals in components.
- **Play Store compliance (spec §7.2):** the Expo app must target **Android API level ≥36** (mandatory for new Play submissions since 2026-08-31); no Android manifest permission may exist unless a shipped feature requires it (privacy-policy page and Play declarations land in Milestone 8 — out of this plan's scope except target SDK).
- Allowed Mantine packages: `@mantine/core`, `@mantine/dates` only.
- Milestone gate before completion: lint + type check + tests + migration replay + `docs/IMPLEMENTATION_STATUS.md` updated.
- Commit after every task; repo starts as a fresh `git init`.
- **Branching (spec §5):** init on `main`, immediately create `dev` and cut `module/m1-foundation` from it — all M1 work commits to `module/m1-foundation`; merge to `dev` only in Task 12 after the gate is green (no-ff merge). Never commit M1 work directly to `main`.

## Review Focus

Five failure modes this spec implies but no single task naturally exercises — each pinned to its owning task:

1. **Tailwind preflight vs Mantine CSS reset double-application** (spacing/typography visually broken where both meet) → pinned to Task 9 (`test_mantine_and_shadcn_coexist` + documented visual check of the combined screen).
2. **A command that works in bash but fails in PowerShell**, breaking the Windows gate → pinned to Task 12 (the full verification gate is itself run in PowerShell; any failing command must be fixed in the task that introduced it).
3. **Generated OpenAPI types drifting from the FastAPI contract** → pinned to Task 7 (`check:types-stale` script; Task 12 re-runs it as a gate).
4. **Test database state leaking between runs** (dirty DB masks failures or flakes) → pinned to Task 5 (`test_db_connection` fixture creates/drops the test DB; Task 12 runs the integration suite twice to prove repeatability).
5. **Turbo treating `apps/api` as a pnpm package** (pipeline skips or errors on Python tasks) → pinned to Task 4 (api pytest runs through a Turbo-declared task) and re-proven in Task 12's `turbo run lint test` output.

---

### Task 1: Repository bootstrap

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.gitignore`, `.node-version`, `README.md`, `docs/IMPLEMENTATION_STATUS.md`

**Interfaces:**
- Consumes: nothing (first task).
- Produces: workspace globs (`apps/*`, `packages/*`), root scripts `lint`, `typecheck`, `test` (Turbo entry points every later task plugs into), git repository with initial commit.

- [ ] **Step 1: Initialize git and verify toolchain**

Run: `git init -b main`
Expected: `Initialized empty Git repository in ...` with initial branch `main`

Run: `node --version`
Expected: `v24.x` (if absent, install Node 24 LTS first — stop and report)

Run: `python --version`
Expected: `Python 3.12+` (if absent, stop and report; record the exact version in `.python-version` in Step 2)

Run: `git config user.name`
Expected: a value; if it errors, set local identity: `git config user.name "PlantPulse Dev"` and `git config user.email "dev@plantpulse.local"`

After Step 4's verification (but before the Step 5 commit), create the branch structure: `git checkout -b dev` then `git checkout -b module/m1-foundation` — the initial commit and every subsequent M1 commit lands on `module/m1-foundation`.

- [ ] **Step 2: Create root workspace files**

`package.json` — private, `packageManager: "pnpm@<exact-version-from-"pnpm --version">"`, scripts:
- `"lint": "turbo run lint"`
- `"typecheck": "turbo run typecheck"`
- `"test": "turbo run test"`

`pnpm-workspace.yaml`: `packages: ["apps/*", "packages/*"]` — note `apps/api` matches the glob but has no `package.json`, so pnpm ignores it; Turbo tasks for api are declared explicitly (Task 4).

`.node-version`: `24`. `.python-version`: exact version from Step 1.

`.gitignore`: `node_modules/`, `.next/`, `dist/`, `build/`, `.turbo/`, `__pycache__/`, `.venv/`, `.pytest_cache/`, `.mypy_cache/`, `.ruff_cache/`, `*.env` (but NOT `.env.example`), `coverage/`, `.expo/`.

`turbo.json`: tasks `lint`, `typecheck`, `test`, `build`, `dev` with `"outputs": ["dist/**", ".next/**", "!.next/cache/**"]` for build.

`README.md`: project title PlantPulse, one-paragraph description, pointer to `docs/` (full setup instructions land in Task 11).

`docs/IMPLEMENTATION_STATUS.md`: header + table with Completed / In-progress / Pending / Known issues / Test results / Next milestone — Milestone 0 audit noted as complete (empty repo), Milestone 1 in-progress.

- [ ] **Step 3: Verify workspace installs**

Run: `pnpm install`
Expected: completes with no errors (creates lockfile `pnpm-lock.yaml`)

- [ ] **Step 4: Verify Turbo runs with no tasks yet**

Run: `pnpm lint`
Expected: Turbo completes successfully (no-op or "no tasks" is fine)

- [ ] **Step 5: Commit**

```powershell
git add .
git commit -m "chore: bootstrap pnpm/turborepo workspace skeleton"
```

---

### Task 2: Shared TypeScript tooling packages

**Files:**
- Create: `packages/tsconfig/base.json`, `packages/tsconfig/nextjs.json`, `packages/tsconfig/react-native.json`
- Create: `packages/eslint-config/package.json`, `packages/eslint-config/index.js` (flat config base)
- Create: `packages/utils/package.json`, `packages/utils/src/index.ts` (empty barrel `export {}` for now)
- Create: `packages/validations/package.json`, `packages/validations/src/index.ts` (empty barrel; first Zod schema lands in Milestone 2)
- Create: `packages/api-client/package.json`, `packages/api-client/src/index.ts` (empty barrel; filled in Task 7)
- Create: `packages/types/package.json`, `packages/types/src/index.ts` (empty barrel; filled in Task 7)

**Interfaces:**
- Consumes: Task 1 workspace.
- Produces: `@plantpulse/tsconfig` (presets `base.json`/`nextjs.json`/`react-native.json`), `@plantpulse/eslint-config` (default export flat-config array), `@plantpulse/utils`, `@plantpulse/validations`, `@plantpulse/api-client`, `@plantpulse/types` — all consumable via workspace protocol (`"@plantpulse/utils": "workspace:*"`).

- [ ] **Step 1: Write the failing check — package manifests resolve**

Run: `pnpm ls -r --depth -1`
Expected: FAIL — none of the `@plantpulse/*` packages listed yet.

- [ ] **Step 2: Create the packages**

Each package: `"name": "@plantpulse/<name>"`, `"version": "0.0.0"`, `"private": true`, `"main`/`"exports"` pointing at `src/index.ts` (TS source consumed directly via transpile — no build step for these leaf packages), `pnpm` workspace protocol for internal deps.

`packages/tsconfig/base.json`: `compilerOptions` with `"strict": true`, `"esModuleInterop": true`, `"skipLibCheck": true`, `"moduleResolution": "bundler"`, `"target": "ES2022"`, `"isolatedModules": true`.
`nextjs.json`: extends base, adds `"jsx": "preserve"`, `"lib": ["dom", "dom.iterable", "esnext"]`, `"allowJs": true`, `"noEmit": true`.
`react-native.json`: extends base, adds `"lib": ["ES2022"]`, `"jsx": "react-native"`, `"noEmit": true`.

`packages/eslint-config/index.js`: flat config exporting an array with `typescript-eslint` recommended rules + `eslint-config-prettier` turn-off conflicts. Dependencies: `eslint`, `typescript-eslint`, `eslint-config-prettier` (pinned current majors).

- [ ] **Step 3: Verify packages resolve**

Run: `pnpm ls -r --depth -1`
Expected: all six `@plantpulse/*` packages listed.

Run: `pnpm lint`
Expected: passes (root Turbo no-op until apps declare lint tasks — confirms nothing broke).

- [ ] **Step 4: Commit**

```powershell
git add .
git commit -m "chore: add shared tsconfig, eslint-config, and package scaffolds"
```

---

### Task 3: Design tokens package

**Files:**
- Create: `packages/design-tokens/package.json`, `packages/design-tokens/src/tokens.css`, `packages/design-tokens/src/tokens.ts`, `packages/design-tokens/src/index.ts`
- Test: `packages/design-tokens/src/tokens.test.ts`

**Interfaces:**
- Consumes: Task 2 package conventions.
- Produces: `@plantpulse/design-tokens` exporting (a) `tokens.css` — a `:root` block of CSS custom properties (`--pp-color-*`, `--pp-space-*`, `--pp-radius-*`, `--pp-font-*`), and (b) `tokens.ts` — a `tokens` object mirroring those values for programmatic use (Mantine theme mapping, tests). Consumers: Task 8 (Tailwind), Task 9 (Mantine), Task 10 (NativeWind).

Token set (exact — the spec's "centralized color system"): colors `background, foreground, primary, primary-foreground, secondary, secondary-foreground, muted, muted-foreground, accent, destructive, border, input, ring, success, warning, chart-1..chart-4`; space `1..12` (4px scale: 0.25rem…3rem); radius `sm, md, lg, full`; font `sans, mono` with sizes `xs, sm, base, lg, xl, 2xl`.

- [ ] **Step 1: Write the failing test**

```typescript
import { tokens } from "./tokens";

test("every token category is populated", () => {
  expect(Object.keys(tokens.color).length).toBeGreaterThanOrEqual(18);
  expect(Object.keys(tokens.space).length).toBe(12);
  expect(Object.keys(tokens.radius)).toBe("sm,md,lg,full".split(","));
  expect(Object.keys(tokens.font.size)).toBe("xs,sm,base,lg,xl,2xl".split(","));
});

test("no token value is empty", () => {
  const flat = { ...tokens.color, ...tokens.space, ...tokens.radius };
  for (const [k, v] of Object.entries(flat)) expect(v, k).not.toBe("");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @plantpulse/design-tokens test`
Expected: FAIL — module not found / no test script

- [ ] **Step 3: Implement tokens**

`tokens.ts` exports `tokens` per the token set above (space values `4px`→`3rem` step-4; color values: neutral-based palette where `background`/`foreground` are near-white/near-black, `primary` a industrial blue `#2563eb`, `success` `#16a34a`, `warning` `#d97706`, `destructive` `#dc2626`). `tokens.css` writes the same values as `:root { --pp-...: ... }` custom properties (generated from the same source of truth: `tokens.css` is authored to match `tokens.ts`; the test guards `tokens.ts`, the visual gates guard the CSS).

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @plantpulse/design-tokens test`
Expected: PASS (2 tests). Add `"test": "vitest run"` to the package first if missing.

- [ ] **Step 5: Commit**

```powershell
git add .
git commit -m "feat(design-tokens): centralized color/spacing/radius/typography tokens"
```

---

### Task 4: FastAPI application skeleton with pytest

**Files:**
- Create: `apps/api/pyproject.toml`, `apps/api/.python-version` (symlink-free copy of root value), `apps/api/app/__init__.py`, `apps/api/app/main.py`, `apps/api/app/config.py`, `apps/api/app/db.py`, `apps/api/tests/__init__.py`, `apps/api/tests/conftest.py`, `apps/api/tests/test_health.py`
- Modify: `turbo.json` (add api lint/test tasks), root `package.json` (add `api:setup` script)

**Interfaces:**
- Consumes: Task 1 (Python version, Turbo).
- Produces: `create_app() -> FastAPI` in `apps/api/app/main.py`; `GET /health` → `200 {"status": "ok"}`; `Settings` (pydantic-settings) + `get_settings()` in `app/config.py` with field `database_url: str`; `Base(DeclarativeBase)`, `engine`, `SessionLocal`, `get_db()` generator in `app/db.py`. Turbo tasks `lint`/`typecheck`/`test` under `apps/api` that shell to `python -m ...`. Consumed by Tasks 5, 6, 7.

- [ ] **Step 1: Write the failing test**

```python
from fastapi.testclient import TestClient
from app.main import create_app

def test_health_returns_ok():
    client = TestClient(create_app())
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api; python -m pytest tests/test_health.py -v`
Expected: FAIL — `ModuleNotFoundError: No module named 'app'` (or pytest not installed)

- [ ] **Step 3: Implement the app**

`pyproject.toml`: `requires-python = ">=3.12"`, deps `fastapi`, `uvicorn[standard]`, `pydantic-settings`, `sqlalchemy>=2.0`, `alembic`, `psycopg[binary]`; dev deps `pytest`, `httpx`, `ruff`, `mypy`. `[tool.ruff]` (line-length 100), `[tool.mypy]` (`plugins = ["pydantic.mypy"]`, `strict = true` on `app/`), `[tool.pytest.ini_options]` (`testpaths = ["tests"]`).

Venv + install: `cd apps/api; python -m venv .venv; .venv\Scripts\python -m pip install -e ".[dev]"` (use `.\.venv\Scripts\python` for all subsequent api commands on Windows).

`app/config.py`: `class Settings(BaseSettings)` with `database_url: str = "postgresql+psycopg://plantpulse:plantpulse@localhost:5432/plantpulse"`, `env_prefix = "PP_"`, plus cached `get_settings() -> Settings`.

`app/db.py`: `engine = create_engine(get_settings().database_url)` created **lazily inside a function** `get_engine()` so importing the app never requires a live DB; `SessionLocal = sessionmaker(bind=..., autoflush=False)`; `class Base(DeclarativeBase): pass`; `def get_db() -> Generator[Session, None, None]` yielding a session and closing it.

`app/main.py`: `def create_app() -> FastAPI` registering `GET /health` returning `{"status": "ok"}`.

Root `package.json` adds: `"api:setup": "cd apps/api && python -m venv .venv && .venv\\Scripts\\python -m pip install -e \".[dev]\""`, `"api:test": "cd apps/api && .venv\\Scripts\\python -m pytest -v"`, `"api:lint": "cd apps/api && .venv\\Scripts\\python -m ruff check . && .venv\\Scripts\\python -m mypy app"`.
`turbo.json` declares `apps/api` tasks mapping to those scripts (task `lint`, `test` with `"cache": false` for now; `typecheck` maps to mypy for api).

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter . api:test` (or `pnpm api:test`)
Expected: PASS `test_health_returns_ok`

Run: `pnpm api:lint`
Expected: ruff + mypy clean.

- [ ] **Step 5: Prove Turbo drives the Python tasks (Review Focus #5)**

Run: `pnpm test`
Expected: Turbo output includes the api pytest task executing and passing — not skipped as "not a pnpm package".

- [ ] **Step 6: Commit**

```powershell
git add .
git commit -m "feat(api): FastAPI skeleton with health endpoint, settings, pytest/ruff/mypy"
```

---

### Task 5: PostgreSQL via Docker + real-database integration test

**Files:**
- Create: `infrastructure/docker-compose.yml`, `.env.example`, `apps/api/tests/test_db_integration.py`
- Modify: `apps/api/app/db.py` (expose `get_engine()` used by tests), `README.md` (DB section pointer)

**Interfaces:**
- Consumes: Task 4 `Settings.database_url`, `get_engine()`.
- Produces: Compose service `postgres` (image `postgres:17-alpine`, user/pass/db `plantpulse`, port `5432:5432`, healthcheck `pg_isready`, volume `pgdata`); root `.env.example` with `PP_DATABASE_URL=postgresql+psycopg://plantpulse:plantpulse@localhost:5432/plantpulse`; pytest fixture `test_engine` yielding an engine against a **separate** `plantpulse_test` database that it creates on setup and drops on teardown. Consumed by Task 6 (migration replay).

- [ ] **Step 1: Write the failing test**

```python
import sqlalchemy as sa
from app.db import get_engine

def test_database_connection(test_engine):
    with test_engine.connect() as conn:
        assert conn.execute(sa.text("SELECT 1")).scalar() == 1
```

(`test_engine` fixture in `conftest.py`: connects to the maintenance `postgres` DB via `Settings`, `DROP DATABASE IF EXISTS plantpulse_test`, `CREATE DATABASE plantpulse_test`, yields engine to it, then disposes + drops the DB in teardown. Skip-with-reason is NOT allowed — if Compose isn't up, the test must FAIL with a clear connection error, enforcing the real-PostgreSQL rule.)

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm api:test`
Expected: FAIL — connection refused (Compose not yet created)

- [ ] **Step 3: Implement Compose + fixture + env**

Write `infrastructure/docker-compose.yml` per Interfaces (add `restart: unless-stopped`). Write `.env.example` (PP_ prefixed vars only; no real secrets). Implement `test_engine` in `apps/api/tests/conftest.py`.

- [ ] **Step 4: Start the database and verify**

Run: `docker compose -f infrastructure/docker-compose.yml up -d`
Expected: container starts; `docker compose -f infrastructure/docker-compose.yml ps` shows `healthy` within 30s (healthcheck green).

- [ ] **Step 5: Run test to verify it passes**

Run: `pnpm api:test`
Expected: PASS — both `test_health_returns_ok` and `test_database_connection`.

Run the suite a second time immediately.
Expected: PASS again — proves fixture teardown left no dirty state (Review Focus #4).

- [ ] **Step 6: Commit**

```powershell
git add .
git commit -m "feat(infra): postgres 17 compose with healthcheck; real-PG integration fixture"
```

---

### Task 6: Alembic wired to SQLAlchemy metadata

**Files:**
- Create: `apps/api/alembic.ini`, `apps/api/alembic/env.py`, `apps/api/alembic/script.py.mako`, `apps/api/alembic/versions/0001_baseline.py`
- Modify: `apps/api/pyproject.toml` (alembic dep already present), root `package.json` (`api:migrate` script)

**Interfaces:**
- Consumes: Task 4 `Base.metadata`, `Settings`; Task 5 `test_engine`.
- Produces: `pnpm api:migrate` → `alembic upgrade head` against `PP_DATABASE_URL`; baseline revision `0001` (empty `Base` upgrade — creates nothing yet, proves the pipeline); pytest `test_migration_replay` that runs upgrade→downgrade→upgrade on the test DB via subprocess. All later schema tasks add revisions under `alembic/versions/`.

- [ ] **Step 1: Write the failing test**

```python
import subprocess, sys
from pathlib import Path

def test_migration_replay(test_engine, monkeypatch):
    api_dir = Path(__file__).resolve().parents[1]
    py = sys.executable
    for args in (["upgrade", "head"], ["downgrade", "base"], ["upgrade", "head"]):
        r = subprocess.run([py, "-m", "alembic", "-c", "alembic.ini", *args],
                           cwd=api_dir, capture_output=True, text=True,
                           env={"PP_DATABASE_URL": str(test_engine.url), "PATH": os.environ["PATH"]})
        assert r.returncode == 0, r.stderr
```

(Import `os`; env passes through PATH so the `alembic` module resolves.)

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm api:test`
Expected: FAIL — no `alembic.ini`.

- [ ] **Step 3: Implement Alembic wiring**

`alembic.ini` with `script_location = alembic`, `sqlalchemy.url` left blank (env supplies it). `alembic/env.py`: reads `PP_DATABASE_URL` from `get_settings()`, sets `target_metadata = Base.metadata`, and — matching design decision — runs `connection.execute` in online mode with `render_as_batch = True` (SQLite-free, but batch mode keeps future PG ALTERs simple). Baseline revision `0001` with empty `upgrade()`/`downgrade()` guarded by `revision = "0001"`, `down_revision = None`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm api:test`
Expected: PASS — replay test green alongside prior tests.

- [ ] **Step 5: Commit**

```powershell
git add .
git commit -m "feat(api): alembic wired to SQLAlchemy metadata with replay test"
```

---

### Task 7: OpenAPI codegen pipeline + typed api-client

**Files:**
- Create: `scripts/export_openapi.py`, `packages/types/openapi.json`, `packages/types/src/gen/schema.d.ts`, `packages/api-client/src/client.ts`, `packages/api-client/src/client.test.ts`
- Modify: `packages/types/package.json`, `packages/api-client/package.json`, root `package.json` (`gen:types`, `check:types-stale` scripts)

**Interfaces:**
- Consumes: Task 4 `create_app()` (imported directly — no server needed).
- Produces: `pnpm gen:types` → runs `python scripts/export_openapi.py` (writes `packages/types/openapi.json` by importing `create_app().openapi()`), then `openapi-typescript packages/types/openapi.json -o packages/types/src/gen/schema.d.ts`, then re-exports `export type { paths, components } from "./gen/schema"`. `packages/api-client` exports `createClient(opts: { baseUrl: string; fetchImpl?: typeof fetch })` built on `openapi-fetch` typed with `paths`. `pnpm check:types-stale` runs `gen:types` then `git diff --exit-code packages/types` (fails if stale — Review Focus #3).

- [ ] **Step 1: Write the failing test**

```typescript
import { createClient } from "./client";

test("client issues typed GET and parses JSON", async () => {
  const fetchImpl = jest.fn(async () =>
    new Response(JSON.stringify({ status: "ok" }), { status: 200 }));
  const client = createClient({ baseUrl: "http://x", fetchImpl: fetchImpl as unknown as typeof fetch });
  const { data, error } = await client.GET("/health");
  expect(fetchImpl).toHaveBeenCalledWith("http://x/health", expect.anything());
  expect(data).toEqual({ status: "ok" });
  expect(error).toBeUndefined();
});

test("client surfaces non-2xx as error", async () => {
  const fetchImpl = jest.fn(async () =>
    new Response(JSON.stringify({ detail: "nope" }), { status: 404 }));
  const client = createClient({ baseUrl: "http://x", fetchImpl: fetchImpl as unknown as typeof fetch });
  const { data, error } = await client.GET("/health");
  expect(data).toBeUndefined();
  expect(error).toBeDefined();
});
```

(Place under Vitest if the package's test script is vitest — match Task 3's runner; adapt `jest.fn`→`vi.fn` accordingly. Runner choice: **Vitest everywhere in TS packages** for one consistent runner.)

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @plantpulse/api-client test`
Expected: FAIL — `./client` not found.

- [ ] **Step 3: Implement export script + codegen + client**

`scripts/export_openapi.py`: adds `apps/api` to `sys.path`, imports `create_app`, writes JSON to `packages/types/openapi.json` (path relative to script, Windows-safe via `pathlib`).
Root scripts: `"gen:types": "python scripts/export_openapi.py && openapi-typescript packages/types/openapi.json -o packages/types/src/gen/schema.d.ts"`, `"check:types-stale": "pnpm gen:types && git diff --exit-code packages/types"`.
`client.ts`: `createClient` wrapping `openapi-fetch<paths>` with `baseUrl` + `fetch: fetchImpl ?? fetch`. Add `openapi-fetch` + `openapi-typescript` (dev) pinned current majors.

- [ ] **Step 4: Run tests + staleness check**

Run: `pnpm --filter @plantpulse/api-client test`
Expected: PASS (2 tests).

Run: `pnpm check:types-stale`
Expected: exit 0 (generated output committed and current).

- [ ] **Step 5: Commit**

```powershell
git add .
git commit -m "feat(contracts): openapi export + typescript codegen + typed api-client"
```

---

### Task 8: Next.js web application

**Files:**
- Create: `apps/web/` (via `create-next-app`), `apps/web/app/page.tsx`, `apps/web/app/layout.tsx`, `apps/web/tailwind.config.ts` (or CSS-first v4 setup), `apps/web/app/globals.css` (imports `@plantpulse/design-tokens/tokens.css`), `apps/web/app/page.test.tsx`, `apps/web/vitest.config.ts`
- Modify: `apps/web` package.json — deps `@plantpulse/tsconfig`, `@plantpulse/eslint-config`, `@plantpulse/design-tokens`

**Interfaces:**
- Consumes: Task 2 (tsconfig/eslint), Task 3 (`tokens.css` variables `--pp-color-*` etc.).
- Produces: runnable web app (`pnpm --filter web dev`), Tailwind theme reading `--pp-*` variables (shadcn color slots mapped: `--background: var(--pp-color-background)` etc.), Vitest smoke test, strict TS. Consumed by Task 9 (Mantine) and Milestone 2+ UI.

- [ ] **Step 1: Write the failing test**

```tsx
import { render, screen } from "@testing-library/react";
import Page from "./page";

test("home page renders PlantPulse heading", () => {
  render(<Page />);
  expect(screen.getByRole("heading", { name: /plantpulse/i })).toBeInTheDocument();
});
```

- [ ] **Step 2: Scaffold the app and run the test to verify it fails**

Run: `pnpm dlx create-next-app@latest apps/web --ts --tailwind --eslint --app --src-dir=false --import-alias "@/*" --use-pnpm --yes`
Expected: scaffolded; then `pnpm --filter web test` → FAIL (no test script/config yet).

- [ ] **Step 3: Implement web wiring**

Wire `tsconfig.json` to extend `@plantpulse/tsconfig/nextjs`, ESLint to `@plantpulse/eslint-config`. Import `tokens.css` in `layout.tsx`. Map shadcn color slots in `globals.css` to `--pp-*` variables (no literal hex in components). Add Vitest + Testing Library + jsdom config. Home `page.tsx` renders `<h1>PlantPulse</h1>` plus a shadcn `Button` labeled "Get started" (initializes shadcn via `npx shadcn@latest init` with neutral base — tokens already exist; components.json points at `@/components/ui`). Ensure `"strict": true` inherited.

- [ ] **Step 4: Run test, lint, typecheck, build**

Run: `pnpm --filter web test` → PASS.
Run: `pnpm --filter web lint` → clean.
Run: `pnpm --filter web typecheck` → clean.
Run: `pnpm --filter web build` → succeeds.

- [ ] **Step 5: Verify independent run (spec requirement)**

Run: `pnpm --filter web dev` (background), then `Invoke-WebRequest http://localhost:3000 -UseBasicParsing`
Expected: HTTP 200 containing `PlantPulse`.

- [ ] **Step 6: Commit**

```powershell
git add .
git commit -m "feat(web): Next.js app with strict TS, tailwind tokens, shadcn base, vitest"
```

---

### Task 9: Mantine integration + single-reset verification (Review Focus #1)

**Files:**
- Create: `apps/web/components/mantine-provider.tsx`, `apps/web/app/demo/page.tsx`, `apps/web/app/demo/page.test.tsx`
- Modify: `apps/web/app/layout.tsx` (wrap children), `apps/web/app/globals.css` (Mantine CSS reset handling)

**Interfaces:**
- Consumes: Task 3 `tokens`, Task 8 shadcn setup.
- Produces: `MantineProvider` whose theme colors/fonts/radii derive from `@plantpulse/design-tokens` `tokens` (one source — no literals); exactly one CSS reset active (Mantine's `cssReset` disabled via `MantineProvider` `cssReset={false}`, Tailwind preflight remains); `demo` page rendering a shadcn `Button` beside a Mantine `DatePickerInput` for the visual gate.

- [ ] **Step 1: Write the failing test**

```tsx
import { render, screen } from "@testing-library/react";
import AppProvider from "../components/mantine-provider";
import DemoPage from "./page";

test("mantine and shadcn components coexist on one screen", () => {
  render(<AppProvider><DemoPage /></AppProvider>);
  expect(screen.getByRole("button", { name: /save/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/due date/i)).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter web test`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement provider + demo page**

Install `@mantine/core` `@mantine/dates` `dayjs` (allowed set only). `mantine-provider.tsx`: `<MantineProvider theme={{ ... mapped from tokens: primaryColor→"pp", colors: { pp: [...] derived from tokens.color.primary ], defaultRadius: tokens.radius.md, fontFamily: tokens.font.sans }} cssReset={false}>`. Demo page: shadcn `Button` "Save" + Mantine `DatePickerInput label="Due date"`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter web test`
Expected: PASS — `test_mantine_and_shadcn_coexist`.

- [ ] **Step 5: Visual single-reset check (Review Focus #1 — manual, documented)**

Run: `pnpm --filter web dev`, open `http://localhost:3000/demo`.
Checklist (record result in `docs/IMPLEMENTATION_STATUS.md`): default paragraph margins appear **once** (not doubled); button/input vertical rhythm matches; no unstyled flash. If doubled margins found → adjust `globals.css`/Mantine reset handling and re-check before proceeding.

- [ ] **Step 6: Commit**

```powershell
git add .
git commit -m "feat(web): Mantine provider mapped to design tokens; single-reset demo gate"
```

---

### Task 10: Expo mobile application

**Files:**
- Create: `apps/mobile/` (via `create-expo-app`), `apps/mobile/app/index.tsx` (or `App.tsx` per template), `apps/mobile/tailwind.config.js` (NativeWind, mapping `--pp-*` values from `@plantpulse/design-tokens`), `apps/mobile/babel.config.js`, `apps/mobile/__tests__/index.test.tsx`, `apps/mobile/jest.config.js`
- Modify: `apps/mobile/package.json` — dep `@plantpulse/design-tokens`

**Interfaces:**
- Consumes: Task 2 (react-native tsconfig preset), Task 3 (tokens).
- Produces: runnable Expo app (`pnpm --filter mobile start`), NativeWind classes themed from the same token values, Jest+RTL smoke test, strict TS. Consumed by Milestone 8.

- [ ] **Step 1: Write the failing test**

```tsx
import { render, screen } from "@testing-library/react-native";
import App from "../app/index";

test("mobile home renders PlantPulse", () => {
  render(<App />);
  expect(screen.getByText("PlantPulse")).toBeTruthy();
});
```

- [ ] **Step 2: Scaffold and run test to verify it fails**

Run: `pnpm dlx create-expo-app@latest apps/mobile --template default`
Expected: scaffolded; `pnpm --filter mobile test` → FAIL (no jest config yet).

- [ ] **Step 3: Implement mobile wiring**

NativeWind v4 + Tailwind (pin mutually compatible versions — mobile may pin Tailwind 3.x while web uses v4; tokens map separately per design decision #5, which is exactly why they're platform-neutral). `tsconfig` extends `@plantpulse/tsconfig/react-native`. Jest via `jest-expo` preset + RTL Native. Home screen renders `PlantPulse` text styled with a NativeWind class whose color derives from tokens (`primary` color value referenced from `tokens.color.primary` in style — no literals).

- [ ] **Step 3b: Verify Play target API level ≥36 (spec §7.2 — compliance gate)**

Run: `npx expo config --type public | Select-String targetSdkVersion`
Expected: `targetSdkVersion: 36` (or higher). If the template ships 35: upgrade to the current stable Expo SDK that targets API 36, re-scaffold if needed, re-run this check. If **no stable Expo SDK targets ≥36**, STOP and report — never silently ship targetSdk 35 (it would fail Play submission after the 2026-08-31 deadline). Record the verified SDK version + targetSdkVersion in `docs/IMPLEMENTATION_STATUS.md`.

- [ ] **Step 4: Run test, lint, typecheck**

Run: `pnpm --filter mobile test` → PASS.
Run: `pnpm --filter mobile typecheck` → clean (`tsc --noEmit`).
Run: `pnpm --filter mobile lint` → clean.

- [ ] **Step 5: Verify independent run (spec requirement)**

Run: `pnpm --filter mobile start` (background).
Expected: Metro bundler starts without errors (record "Metro starts clean" in IMPLEMENTATION_STATUS; on-device render is Milestone 8 territory).

- [ ] **Step 6: Commit**

```powershell
git add .
git commit -m "feat(mobile): Expo app with NativeWind tokens, strict TS, jest smoke test"
```

---

### Task 11: Environment configuration + documentation

**Files:**
- Create: `.env.example` (complete: `PP_DATABASE_URL`, `PP_GOOGLE_CLIENT_ID=""`, `PP_GOOGLE_CLIENT_SECRET=""` — empty placeholders, Google auth lands Milestone 2), `docs/SETUP.md`, `docs/ARCHITECTURE.md`
- Modify: `README.md` (link docs, quickstart), `docs/IMPLEMENTATION_STATUS.md`

**Interfaces:**
- Consumes: Tasks 4–10 (all real config keys that exist today).
- Produces: single source of env truth (`.env.example` documents every key with comments; apps read env via pydantic-settings / Next `process.env` — no secret in source, verified by grep gate below); `docs/SETUP.md` (Windows PowerShell quickstart: prerequisites, `pnpm install`, `pnpm api:setup`, `docker compose up -d`, `pnpm api:migrate`, `pnpm dev:web|mobile|api` commands); `docs/ARCHITECTURE.md` (monorepo map, request flow web→rewrite→api, contract pipeline, token pipeline, tenancy preview).

- [ ] **Step 1: Write env + docs**

As specified in Interfaces. Every script documented must be an actual root script that exists.

- [ ] **Step 2: Verify no secrets in source (spec gate)**

Run: `git grep -nE "(postgresql\+psycopg://[^p]|client_secret\s*=\s*[^\"']*[A-Za-z0-9]{8,})" -- "*.py" "*.ts" "*.tsx"`
Expected: no matches (placeholders in `.env.example` only).

- [ ] **Step 3: Verify docs commands work**

Run each documented quickstart command in order in a fresh PowerShell session (install → api:setup → compose up → migrate → dev:web responds 200).
Expected: all succeed; any failure fixes the doc or the script, not the other way around.

- [ ] **Step 4: Commit**

```powershell
git add .
git commit -m "docs: env template, setup guide, architecture overview"
```

---

### Task 12: Milestone 1 verification gate

**Files:**
- Modify: `docs/IMPLEMENTATION_STATUS.md` (milestone results), any task's files that the gate exposes as broken.

**Interfaces:**
- Consumes: all prior tasks.
- Produces: recorded green gate — the evidence that unlocks Milestone 2 planning.

- [ ] **Step 1: Full gate, PowerShell, in order**

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm check:types-stale
pnpm api:migrate
docker compose -f infrastructure/docker-compose.yml ps
```

Expected: lint/typecheck/test all exit 0 (web + mobile + api + packages); stale check exit 0; migrate reports `alembic upgrade head` OK; compose `postgres` healthy.

- [ ] **Step 2: Repeat integration suite (Review Focus #4)**

Run: `pnpm api:test` again immediately after Step 1.
Expected: PASS — repeatability proven.

- [ ] **Step 3: All three apps run independently (spec requirement)**

For each of `pnpm dev:web`, `pnpm dev:api` (uvicorn via `pnpm api:dev` — add if missing), `pnpm --filter mobile start`: start, hit its health/page endpoint (`/`, `/health`, Metro banner), stop. Record each result.

- [ ] **Step 5: Update status doc + merge to dev (branching gate)**

`docs/IMPLEMENTATION_STATUS.md`: Milestone 1 → Completed (with date, test counts, gate output summary, visual-check note from Task 9); Known issues (if any); Next milestone = 2 (Auth & Organization — own plan to be written at that checkpoint).

```powershell
git add .
git commit -m "chore: milestone 1 foundation gate green; update implementation status"
git checkout dev
git merge --no-ff module/m1-foundation -m "merge: milestone 1 foundation (gate green)"
git log --oneline --graph -5
```

Expected: merge commit on `dev` joining `module/m1-foundation`; `main` untouched (releases are human-approved `dev` → `main` events).

---

## Self-Review Notes (recorded at plan time)

- **Spec coverage (M1 items):** pnpm workspace (T1) ✓ · Turborepo (T1) ✓ · Next.js (T8) ✓ · Expo (T10) ✓ · FastAPI (T4) ✓ · PostgreSQL (T5) ✓ · SQLAlchemy (T4) ✓ · Alembic (T6) ✓ · env config (T11) ✓ · Docker (T5) ✓ · ESLint/formatting (T2, T4) ✓ · TS strict (T2 presets, verified T8/T10) ✓ · backend testing framework (T4) ✓ · apps run independently (T8/T10/T12) ✓ · design tokens (T3) ✓ · single-reset verification (T9) ✓ · codegen contract (T7) ✓ · docs (T11) ✓ · git + commits (every task) ✓.
- **Deferred by design (later-milestone plans):** auth/roles/Google (M2), business tables + first real migrations (M2), Zod schemas with content (M2), Mantine widgets beyond the demo (M2+), object-storage driver swap (M3), mobile offline caching (M8).
- **Type consistency:** `create_app()`, `get_settings()`, `get_engine()`, `Base`, `tokens`, `createClient` names fixed in Interfaces blocks and reused verbatim downstream.
- **Play compliance coverage (spec §7.2):** target API 36 → Task 10 Step 3b ✓; permission hygiene → enforced by Global Constraint (no permissions exist yet in M1; photo-picker rule binds the M8 plan); privacy policy page, data-safety/sign-in/ads/ratings declarations, account deletion flow, Play App Signing → Milestone 8 plan (each with an owner in the §7.2 matrix).
