# PlantPulse

PlantPulse is a plant care monitoring platform: a FastAPI backend, a Next.js web dashboard, and an Expo mobile app share a pnpm/Turborepo monorepo with common TypeScript and Python packages, so plant health data, watering schedules, and alerts flow consistently across every client.

See the `docs/` directory for design documents and implementation status. Full setup instructions will be added in Task 11.

## Database (local development)

The API talks to PostgreSQL. Start it with Docker Compose:

```powershell
docker compose -f infrastructure/docker-compose.yml up -d
```

This publishes PostgreSQL on `localhost:5432` with user/password/database `plantpulse`. Environment variables prefixed with `PP_` override the defaults (see `.env.example`; for example `PP_DATABASE_URL`). The API test suite creates and drops a separate `plantpulse_test` database, so it needs the server above to be running.
