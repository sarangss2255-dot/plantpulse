# PlantPulse

PlantPulse is a plant care monitoring platform: a FastAPI backend, a Next.js web dashboard, and an Expo mobile app share a pnpm/Turborepo monorepo with common TypeScript and Python packages, so plant health data, watering schedules, and alerts flow consistently across every client.

## Documentation

- [Setup (Windows PowerShell quickstart)](docs/SETUP.md) — prerequisites, install, database, run commands, quality gates.
- [Architecture](docs/ARCHITECTURE.md) — monorepo map, request flow, contract and design-token pipelines, tenancy model.
- [Implementation status](docs/IMPLEMENTATION_STATUS.md) — what is complete, in progress, and next.
- [Design document](docs/superpowers/specs/2026-12-02-plantpulse-design.md) — approved product and technical design.

## Quickstart

Prerequisites: Node.js 24, pnpm 12.25.1, Python 3.13 (via `py`), and Docker Desktop. From the repository root:

```powershell
pnpm install
pnpm api:setup
docker compose -f infrastructure/docker-compose.yml up -d
pnpm api:migrate
```

Then start each app in its own terminal:

```powershell
pnpm dev:web     # Next.js dashboard — http://localhost:3000 (Next picks a free port if 3000 is busy)
pnpm dev:api     # FastAPI — http://localhost:8000 (health: /health)
pnpm dev:mobile  # Expo/Metro — press a (Android), i (iOS), or w (web)
```

Everything is copy-pasteable in PowerShell; full details and troubleshooting live in [docs/SETUP.md](docs/SETUP.md).

## Database (local development)

The API talks to PostgreSQL. Start it with Docker Compose:

```powershell
docker compose -f infrastructure/docker-compose.yml up -d
```

This publishes PostgreSQL on `localhost:5432` with user/password/database `plantpulse`. Environment variables prefixed with `PP_` override the defaults (see `.env.example`; for example `PP_DATABASE_URL`). The API test suite creates and drops a separate `plantpulse_test` database, so it needs the server above to be running.
