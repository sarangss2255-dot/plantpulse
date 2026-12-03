# Architecture — PlantPulse

PlantPulse is a pnpm/Turborepo monorepo with three applications (Next.js web, Expo mobile,
FastAPI API) and shared TypeScript packages. Milestone 1 lays the foundation: the apps run
independently, share design tokens and API contract types, and talk to a local PostgreSQL
container. Product schemas and routes arrive in later milestones.

## Monorepo map

```
PlantPulse/
├── apps/
│   ├── web/               Next.js 16 App Router dashboard (React 19, Tailwind CSS 4,
│   │                      shadcn/ui primary, Mantine v9 widgets)
│   ├── mobile/            Expo SDK 58 app (Expo Router routes in src/app, NativeWind)
│   └── api/               FastAPI service (Python 3.13, pydantic-settings,
│                          SQLAlchemy 2, Alembic; own pyproject.toml and .venv)
├── packages/
│   ├── design-tokens/     Single source of colour/spacing/radius/type tokens
│   ├── types/             Generated OpenAPI schema types + the exported openapi.json
│   ├── api-client/        Typed openapi-fetch client shared by web and mobile
│   ├── validations/       Shared Zod schemas (placeholder until the first forms land)
│   ├── utils/             Shared TypeScript helpers (placeholder)
│   ├── eslint-config/     Shared ESLint configuration
│   └── tsconfig/          Shared TypeScript base configs
├── infrastructure/
│   └── docker-compose.yml PostgreSQL 17 only (apps run natively)
├── scripts/
│   └── export_openapi.py  Exports the FastAPI OpenAPI document without a server
├── docs/                  Setup, architecture, design spec, implementation status
├── turbo.json             Task graph (lint, typecheck, test, build, dev)
└── pnpm-workspace.yaml    Workspace globs, hoisting for NativeWind
```

Turborepo orchestrates the JavaScript tasks (`lint`, `typecheck`, `test`); the Python
project is a standalone package orchestrated through root `api:*` scripts that call its
virtualenv interpreter. See [SETUP.md](./SETUP.md) for commands.

## Runtime topology

- PostgreSQL runs in Docker Compose, published on `localhost:5432`.
- Web, mobile, and API run natively during development (`pnpm dev:web`, `pnpm dev:mobile`,
  `pnpm dev:api`).
- The API is stateless apart from PostgreSQL; configuration is read from `PP_*`
  environment variables through pydantic-settings (`apps/api/app/config.py`).

## Request flow (web → rewrite → API)

The web app uses same-origin requests; the browser never calls the API host directly.

```
Browser
  │  GET /api/...            same origin as the web app
  ▼
Next.js (apps/web)
  │  rewrite /api/* → http://localhost:8000/api/*
  ▼
FastAPI (apps/api)
  │  route handler → SQLAlchemy session → PostgreSQL
  ▼
PostgreSQL (infrastructure/docker-compose.yml)
```

Auth transport follows the same split: the web app keeps its session pair in httpOnly
cookies behind the rewrite and CSRF protection, while the mobile app calls FastAPI
directly at `http://<host>:8000` with bearer tokens. Note the host differs per mobile
target: the Android emulator reaches the host machine at `10.0.2.2` (never `localhost`,
which is the emulator itself), while the iOS simulator and web share the host's
`localhost`. Milestone 1 contains only the API
health endpoint and no web API routes, so the rewrite rule is added together with the
first API-backed screen in Milestone 2; the typed client below is what those screens will
use on both platforms.

## Contract pipeline (OpenAPI → types → client)

Pydantic models and FastAPI routes are the contract source of truth. Generated transport
types live only in `packages/types`; no parallel handwritten API type layer exists.

```
FastAPI route + Pydantic models (apps/api/app)
  │  scripts/export_openapi.py — create_app().openapi(), no server, no DB
  ▼
packages/types/openapi.json
  │  openapi-typescript
  ▼
packages/types/src/gen/schema.d.ts        (exported as paths / components)
  │  openapi-fetch
  ▼
packages/api-client/src/client.ts         createClient({ baseUrl, fetchImpl })
  │
  ├── apps/web        (same-origin /api base URL)
  └── apps/mobile     (direct API base URL, bearer tokens)
```

Regenerate after any API contract change:

```powershell
pnpm gen:types
```

`pnpm check:types-stale` reruns generation and fails if the committed output differs, which
is how CI prevents silent contract drift. Zod schemas in `packages/validations` (currently
an empty placeholder package) will be hand-written as client-side runtime validation and
kept type-compatible with the generated types when forms arrive.

## Token pipeline (design tokens → Tailwind / Mantine / NativeWind)

`packages/design-tokens` is the single source of truth for visual values. It ships two
mirrored representations that must be kept in sync:

- `src/tokens.ts` — typed token objects consumed at build time by JavaScript tooling.
- `src/tokens.css` — the same values as `--pp-*` CSS custom properties.

```
packages/design-tokens
  ├── tokens.css ──► apps/web/app/globals.css
  │                    ├── @theme inline maps --pp-* into Tailwind utilities
  │                    ├── :root maps --pp-* into shadcn CSS slots
  │                    └── Mantine theme (apps/web/components/mantine-provider.tsx)
  │                         derives its colour scale, radius, and font from tokens.ts
  └── tokens.ts ───► apps/mobile/tailwind.config.js (NativeWind theme)
```

Web rules: shadcn/ui is the primary component layer; Mantine supplies complex widgets
(dates, comboboxes) under one token-mapped theme. Tailwind preflight is the single CSS
reset — `apps/web/app/mantine.css` imports every Mantine component stylesheet except
`baseline.css`, so Mantine's reset never competes with preflight.

Mobile rules: Expo Router owns navigation; NativeWind consumes the same token objects, so
colours and spacing match the web without literal values in components. The mobile theme
config reads tokens directly, keeping platform parity.

Change a visual value once in `packages/design-tokens`; do not add literal colours,
spacing, or radii in app code.

## Tenancy preview

The tenant root is `organization`. A `plant` belongs to an organization; departments and
work centres belong to plants; users belong to an organization and may be scoped to
specific plants. All business tables carry `organization_id` and, where plant-scoped,
`plant_id`.

Authorization is enforced in the backend, never only in the UI:

- A fixed permission catalog (for example `work_order:create`, `equipment:delete`) is
  enumerated in code.
- Roles are organization-defined named permission sets, seeded with default templates
  (Org Admin, Maintenance Manager, Planner, Technician, Storekeeper, Viewer).
- User → roles → permission set is resolved on every guarded endpoint, and tenant-scoped
  queries filter by the organization/plant derived from the authenticated session — never
  from client-supplied headers alone.

Milestone 1 does not create these tables yet; the first tenancy schema and enforcement land
in Milestone 2, with authorization tests proving cross-tenant isolation. This section is
the design contract those tasks must follow.

## Testing and quality gates

- API: pytest against real PostgreSQL (the suite creates and drops a disposable
  `plantpulse_test` database), ruff, and strict mypy.
- Web: Vitest + Testing Library, ESLint, and `next typegen` + `tsc --noEmit`.
- Mobile: Jest + React Native Testing Library, Expo lint, and `tsc --noEmit`.
- Contract: `pnpm check:types-stale` guards generated types.
- Every milestone ends with lint, typecheck, tests, and a migration replay green before
  merging to `dev`.
