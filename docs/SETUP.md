# Setup — PlantPulse

Windows PowerShell quickstart for running PlantPulse locally. All commands below are
PowerShell and assume the repository root:

```powershell
cd <your clone of the repository>   # e.g. C:\path\to\PlantPulse
```

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | 24 (`.node-version`) | Includes `corepack`; `package.json` pins `pnpm@12.25.1` |
| pnpm | 12.25.1 | `corepack enable` then `corepack prepare pnpm@12.25.1 --activate` if missing |
| Python | 3.13 (`.python-version`) | Must be available as `py` (the Windows launcher) |
| Docker Desktop | current | Only PostgreSQL runs in a container; the apps run natively |

## First-time setup

Run these four commands once, in this order, from the repository root:

```powershell
pnpm install
pnpm api:setup
docker compose -f infrastructure/docker-compose.yml up -d
pnpm api:migrate
```

- `pnpm install` installs JavaScript/TypeScript dependencies for every workspace package.
- `pnpm api:setup` creates `apps/api/.venv` and installs the FastAPI project with its dev
  extras. It is safe to re-run (for example after backend dependency changes).
- `docker compose ... up -d` starts PostgreSQL 17 on `localhost:5432` with the
  `plantpulse` user, password, and database. Check it with
  `docker compose -f infrastructure/docker-compose.yml ps` — the service should be
  `healthy`.
- `pnpm api:migrate` applies Alembic migrations (`upgrade head`). Milestone 1 has only the
  empty baseline revision `0001`, so this creates the `alembic_version` table and nothing
  else.

## Run the apps

Each command is a long-running foreground process; run them in separate PowerShell
terminals.

```powershell
pnpm dev:web
```

Starts the Next.js dashboard at `http://localhost:3000`. If port 3000 is already in use,
Next selects the next free port (for example 3001) and prints the URL it chose — open the
printed URL.

```powershell
pnpm dev:api
```

Starts the FastAPI backend at `http://localhost:8000` with auto-reload. Verify it:

```powershell
Invoke-WebRequest http://localhost:8000/health -UseBasicParsing | Select-Object -ExpandProperty Content
```

Expected output: `{"status":"ok"}`.

```powershell
pnpm dev:mobile
```

Starts the Expo/Metro dev server. Press `a` for the Android emulator, `i` for the iOS
simulator (macOS only), or `w` for the web build. A device or emulator with Expo Go (or a
development build) is needed for on-device rendering.

## Environment variables

`.env.example` lists every configuration key with comments. Defaults match
`infrastructure/docker-compose.yml`, so the quickstart above needs no overrides.

The API reads `PP_*` variables from the process environment (pydantic-settings,
`apps/api/app/config.py`). To override a value for one PowerShell session, set it before
starting the process:

```powershell
$env:PP_DATABASE_URL = "postgresql+psycopg://plantpulse:plantpulse@localhost:5432/plantpulse"
pnpm dev:api
```

The web app reads configuration through `process.env` at build/run time (Next.js loads
`.env` files placed in `apps/web` automatically); Milestone 1 has no web-only keys.

`PP_GOOGLE_CLIENT_ID` and `PP_GOOGLE_CLIENT_SECRET` are empty placeholders — Google
sign-in arrives in Milestone 2. Never commit real credentials; `.env` files are ignored by
git.

## Quality gates

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm api:lint
pnpm api:test
pnpm check:types-stale
```

- `pnpm api:test` requires the PostgreSQL container (and `pnpm api:setup`) to be present.
  The suite creates and drops a disposable `plantpulse_test` database on that server.
- `pnpm check:types-stale` regenerates the OpenAPI schema and TypeScript types, then fails
  if the committed generated files differ. See [ARCHITECTURE.md](./ARCHITECTURE.md).

## Regenerate the API contract

After changing backend request/response models:

```powershell
pnpm gen:types
```

This exports the OpenAPI schema from the FastAPI app (no running server needed) and
regenerates `packages/types/src/gen/schema.d.ts`. Commit the regenerated files with the
API change.

## Troubleshooting

- **Port already in use.** Next.js picks the next free port automatically. For the API,
  run uvicorn with an explicit port:
  ```powershell
  cd apps/api
  .venv\Scripts\python -m uvicorn app.main:create_app --factory --reload --port 8001
  ```
- **`pnpm api:*` cannot find Python or the venv.** Recreate it:
  ```powershell
  Remove-Item -Recurse -Force apps/api/.venv
  pnpm api:setup
  ```
- **Database connection refused.** Docker Desktop must be running; check
  `docker compose -f infrastructure/docker-compose.yml ps` and start the stack again.
- **Stale Python environment after dependency changes.** Re-run `pnpm api:setup`.
