# PlantPulse — Design Document

**Date:** 2026-12-02
**Status:** Awaiting human approval
**Repository state:** Empty greenfield (`C:\Users\saran\my_project\PlantPulse`, 0 files, no git repo)

---

## 1. Intent and Why

PlantPulse is a production-ready Plant Maintenance Management System (PMMS) for industrial
organizations. It replaces scattered spreadsheets and paper work orders with a single platform
covering equipment registries, preventive/breakdown maintenance, work orders, spare-parts
inventory, calibration, downtime tracking, and reliability analytics.

The deliverable is a **production-quality system**, not a UI demo: real persisted data,
backend-enforced authorization, auditable transactions, migrations, tests, and documentation.

Audience: maintenance managers, planners, technicians (web + mobile), storekeepers, and
reliability engineers across multiple organizations and plants.

## 2. Goals

- Multi-tenant: organizations → plants → departments → work centres, with strict tenant isolation.
- Core maintenance lifecycle: breakdown report → work order → allocation → execution →
  checklist → verification → closure.
- Preventive maintenance plans with schedules and automatic work-order generation.
- Spare-parts inventory where **every stock movement is an auditable transaction**.
- Dashboards and reports computed from actual persisted data (no mock metrics).
- Technician-focused mobile app (Expo) consuming the **same backend APIs** as the web app.
- Modular, milestone-based delivery — each milestone verified before the next begins.
- Mandatory engineering quality: migrations for every schema change, backend permission
  enforcement, unit + integration + authorization tests, no fake responses, no dead buttons.

## 3. Non-Goals

- Milestone 9 advanced modules (Calibration, TPM, RCA, FMEA, RCM, condition monitoring,
  vendor/AMC, IoT, predictive maintenance) — only after the core system is stable.
- Redis, object storage, and background-job infrastructure — introduce only when justified
  (first real need: scheduled PM work-order generation may justify a scheduler).
- Real-time features (live technician tracking, WebSockets) in early milestones.
- Public/self-serve signup; organizations are provisioned by administrators.
- Any technology outside the approved stack without a written technical reason.

## 4. Anti-Goals (what would make this a failure)

- Frontend-only authorization or permission checks without backend enforcement.
- Hardcoded operational business data (equipment, spares, metrics) in source.
- Fake/fixture API responses shipped as production functionality.
- Buttons or flows that look active but do nothing.
- Schema changes bypassing Alembic migrations.
- Claiming a milestone complete without running lint, type check, and tests.
- Two disconnected modules (e.g., work orders that can't reference equipment).

## 5. Constraints

- **Approved stack (fixed):**
  - Web: Next.js + TypeScript (strict) + Tailwind CSS + shadcn/ui + React Hook Form + Zod + TanStack Query
  - Mobile: React Native + Expo + TypeScript + NativeWind
  - Backend: Python + FastAPI + Pydantic + SQLAlchemy 2.x + Alembic
  - Database: PostgreSQL
  - Monorepo: pnpm workspaces + Turborepo
- **Component strategy (human decision):** shadcn/ui is the primary design system; Mantine is
  used only for complex widgets (date/time pickers, comboboxes, similar). One unified theme.
- **Environment:** Windows (win32) host; Docker for local PostgreSQL; apps run natively via
  pnpm/turbo for development.
- **Google Play compliance (human requirement):** the mobile app must ship Play-Store
  compliant under current (2026) rules — see §7.2. Public listing is the assumed
  distribution target (strictest superset of rules; a permanently-private listing would
  only relax requirements, never add them).
- **Git branching (human requirement):** `main` = stable protected line; `dev` =
  default integration branch; one branch per module/milestone (`module/m1-foundation`,
  `module/m2-auth`, `module/m3-equipment`, `module/m4-maintenance`,
  `module/m5-preventive`, `module/m6-inventory`, `module/m7-reports`,
  `module/m8-mobile`, `module/m9-advanced`), cut from `dev`. Tasks within a milestone
  commit directly to that module branch (no per-task branches). A module branch merges
  `module/*` → `dev` **only after its milestone gate is green**; `dev` → `main` happens
  at human-approved release points.
- **Target structure:**

  ```
  plantpulse/
  ├── apps/
  │   ├── web/          # Next.js
  │   ├── mobile/       # Expo
  │   └── api/          # FastAPI
  ├── packages/
  │   ├── api-client/   # generated/typed fetch client shared by web + mobile
  │   ├── types/        # shared TS types & API contracts
  │   ├── validations/  # shared Zod schemas
  │   ├── design-tokens/# centralized color/spacing/typography tokens
  │   ├── utils/
  │   ├── eslint-config/
  │   └── tsconfig/
  ├── infrastructure/   # docker-compose etc.
  ├── docs/
  ├── pnpm-workspace.yaml
  ├── turbo.json
  └── package.json
  ```

## 6. Approaches Considered

### A. Component library division (decided with human)

| Option | Trade-off | Verdict |
|---|---|---|
| **shadcn/ui primary + Mantine widgets only** | One Tailwind-token theme drives all screens; Mantine supplies only costly-to-build widgets (dates, comboboxes). Smallest CSS-conflict surface; matches spec's component list. | **CHOSEN** |
| Mantine primary + shadcn selective | Two visual languages competing; Tailwind still mandated by spec → fights Mantine theme. | Rejected |
| Both full-parallel | Duplicate component sets, theme drift, double bundle weight. | Rejected |

**Integration rule:** Mantine's theme is mapped onto the same design tokens as Tailwind/shadcn.
Mantine CSS reset is disabled or reconciled with Tailwind preflight so only one reset applies.
Allowed Mantine packages: `@mantine/core`, `@mantine/dates` (and `@mantine/form` only if a
widget genuinely needs it). shadcn/ui owns buttons, inputs, selects, dialogs, cards, tables,
badges, status indicators, form fields, navigation, page headers. Toasts/notifications follow
the shadcn-side pattern (no second notification system).

### B. API contract sharing (my call — builder may refine)

FastAPI emits an OpenAPI schema; a small workspace script generates TypeScript types into
`packages/types` and the typed client into `packages/api-client`. Zod schemas in
`packages/validations` remain hand-written as the runtime validation source of truth and are
type-compatible with the generated types. Rationale: prevents silent contract drift between
backend and both frontends without adding a runtime RPC framework.

### C. Authentication and authorization (my call + human decisions)

Self-implemented JWT authentication in FastAPI: access + refresh tokens, argon2 password
hashing, login/refresh/logout endpoints. Every tenant-scoped query filters by
`organization_id` (and `plant_id` where applicable) derived from the token/session, never
from client-supplied headers alone.
Rationale: spec mandates backend-enforced authorization and forbids extra technologies
without clear reason; an external auth service would also complicate tenant model fit.

**Role model (human decision — org-configurable roles):** the product ships a *fixed
permission catalog* (permission strings like `work_order:create`, `equipment:delete`,
`stock:adjust` — one per guarded capability, enumerated in code). Roles are
organization-defined named sets of those permissions; each org is seeded with default role
templates (Org Admin, Maintenance Manager, Planner, Technician, Storekeeper, Viewer) that
admins may edit, duplicate, or replace. Users hold one or more roles, optionally scoped to
plants. Backend authorization resolves user → roles → permission set → required permission
on every guarded endpoint; there is no frontend-only check anywhere. The fixed catalog keeps
the enforcement surface testable while giving organizations their flexibility.

**Transport (human decision):** web uses same-origin — the Next.js app rewrites `/api/*`
to FastAPI, so the browser sees a single origin; session pair travels in httpOnly cookies
with CSRF protection. The mobile app calls FastAPI directly with bearer tokens.

**Provisioning (human decision):** a one-time CLI seed command creates the platform admin
and first organization. Thereafter org admins create users directly in-app — no email
infrastructure in any milestone, no public signup.

**Google sign-in (human decision — added at approval):** Google OAuth 2.0 is an additional
login method alongside password login, for both web and mobile:

- **Web:** standard authorization-code flow via Authlib. Google redirects back to the
  Next.js origin's `/api/auth/google/callback` (rewritten to FastAPI); on success FastAPI
  issues the same httpOnly session pair as password login — one session model, one CSRF
  story.
- **Mobile:** `expo-auth-session` obtains a Google ID token; the app sends it to
  `/api/auth/google/mobile`, FastAPI verifies it against Google's JWKS and issues the
  normal bearer token pair.
- **Linking rule (my call):** Google sign-in only authenticates users that already exist —
  an identity row (`provider='google'`, `provider_subject`, verified email) is linked on
  first successful sign-in **iff** the Google-verified email exactly matches an existing
  org user's email. No match → clear rejection ("contact your administrator"). Google never
  auto-creates users, preserving the no-public-signup rule. Password and Google can coexist
  on one account (multiple identity rows per user).
- **Credentials:** Google client ID/secret are environment configuration
  (`.env.example` placeholders, `vercel env`/dotenv in deployment) — never in source.
  Environments without Google credentials simply don't show the Google button.

### D. Tenancy model (my call)

`organization` is the tenant root. `plant` belongs to an organization; departments and work
centres belong to plants; users belong to an organization and may be scoped to plants.
All business tables carry `organization_id` (+ `plant_id` where plant-scoped), enforced at
the ORM/query level via repository/service helpers, with authorization tests proving isolation.

### E. PM work-order generation (my call — flagged as risk)

Milestone 5 needs scheduled generation. Options: (1) FastAPI startup + daily sweep endpoint,
(2) external scheduler hitting an internal endpoint, (3) Redis/Celery later. Early choice:
**in-process scheduled sweep with an idempotent internal endpoint**, upgradeable to a proper
scheduler when justified. This is the one place a background-workload dependency may enter
sooner than the spec's "Redis when justified" line.

**Human decision — per-plan policy:** each PM plan stores a `catch_up_policy` (generate all
missed occurrences vs next occurrence only) and a timezone (defaulting to the plant's
timezone, overridable per plan). Occurrence identity for idempotency keys on
`(plan_id, scheduled_for)` so the uniqueness constraint and sweep behavior follow the
plan's own rules; restart catch-up behavior is explicit and test-covered.

### G. File storage (human decision)

A small storage abstraction (`put` / `get` / `delete`, content-addressed keys) ships with a
**local-disk driver** as the real default — not a stub. Equipment documents (Milestone 3)
and mobile photo attachments (Milestone 8) flow through this layer from day one, so uploads
work end-to-end. When private object storage is provisioned (spec's future-infrastructure
line), only the driver changes; call sites don't. Files are never stored in PostgreSQL.

### H. Mobile offline policy (human decision)

**Read-only offline.** Assigned work orders and equipment details are persisted locally
(TanStack Query cache backed by AsyncStorage) so technicians can *view* work without
connectivity. All writes — status transitions, checklist completion, photo submission —
require a connection and fail with a clear message when offline. No queued-write sync
engine, no conflict resolution, no local mutation replay: explicitly out of scope.

### I. Google Play Store compliance (human requirement; verified 2026-12-02 against official Play Console policy pages)

Distribution target: **public Google Play listing** (strictest case). Requirements and
where each lands:

| Requirement (official rule) | Lands in | How PlantPulse satisfies it |
|---|---|---|
| **Target API 36 (Android 16)** mandatory for new apps since 2026-08-31 | **Milestone 1** (scaffold) | Expo SDK chosen must compile/target API ≥36; `app.json` asserts `targetSdkVersion: 36`; verified by `expo config` check in M1 Task 10 and re-checked at M8 release gate |
| **Privacy policy** — public HTTPS URL, non-editable page, linked in store listing **and in-app** | Milestone 8 (page on web app at `/privacy`, linked from mobile settings/login) | Web app hosts it; must disclose: photos collected (work evidence), identifiers (email/name), app activity, **data shared with Google via Sign-In**, org-vs-personal data split, retention, deletion rights |
| **Data safety declaration** (Play Console form) | Milestone 8 release checklist | Declares: photos uploaded (not sold, encrypted in transit, deletable), identifiers (account), no location tracking, no third-party sharing beyond Google auth |
| **Account/data deletion** (2024+ rule) | Backend endpoint Milestone 2 (user management), in-app flow Milestone 8 | "Delete my account" in app → backend removes personal data (profile, auth identities, personal photos). **Call (my call):** org *operational records* (work orders, equipment history) the user authored remain as legitimate business records per the org's retention policy — disclosed in the privacy policy; personal data never retained without basis |
| **Sign-in details for reviewers** | Milestone 8 release checklist | CLI seed (M2) doubles as reviewer-access path: documented test credentials supplied in Play Console |
| **Ads / target audience / content ratings** declarations | Milestone 8 release checklist | Ads: No. Audience: enterprise, 18+. Content rating questionnaire via official authority |
| **Permission hygiene** | Milestone 8 (photo feature) | Photos via **system photo picker** (Android 13+ `READ_MEDIA_VISUAL_USER_SELECTED`) + `CAMERA` with runtime grant and a stated purpose — no broad storage permissions, so no Permissions Declaration Form needed (camera is not a sensitive/restricted permission) |
| **Play App Signing + organization developer account** | Milestone 8 release checklist | Enroll app in Play App Signing; org developer account (business verification) is a human-owned prerequisite — flagged in status doc, not code |
| **Review gating** (login-only app) | Milestone 8 | Reviewer test account + any feature flags needed to pass review, documented under Sign-in details |

Non-negotiable engineering consequences now: no permission is requested "just in case"
(every manifest permission must map to a feature that exists), and the privacy policy is a
real page early enough to link from the first mobile beta — not a launch-day scramble.

### F. Testing strategy (my call)

- API: pytest + FastAPI TestClient/httpx — unit, integration, validation, authorization
  (tenant/plant isolation) tests per module.
- Web: Vitest + Testing Library for critical interactions (forms, tables, auth flows).
- Mobile: Jest + React Native Testing Library for critical flows.
- Every milestone ends with: lint, type check, test suite green, migration replay from scratch.

## 7. Decisions Log

| # | Decision | Status |
|---|---|---|
| 1 | shadcn/ui primary, Mantine widgets only, unified token theme | **Human-approved** |
| 2 | OpenAPI → generated TS types/client; hand-written Zod as runtime truth | My call, builder may refine |
| 3 | Self-hosted JWT auth (access+refresh), argon2, RBAC + plant scope in backend | My call |
| 4 | Organization-rooted multi-tenancy with `organization_id`/`plant_id` on all tenant tables | My call |
| 5 | PM generation via in-process sweep first, scheduler later when justified | My call (risk-flagged) |
| 6 | Docker Compose = PostgreSQL only for local dev; apps run natively | My call |
| 7 | Milestone order fixed as spec'd (0→8, then 9); no skipping verification | Spec-mandated |
| 8 | Roles: organization-configurable roles built on a fixed permission catalog | **Human-approved** |
| 9 | File storage: abstraction layer + local-disk driver now; object storage driver later | **Human-approved** |
| 10 | Mobile: read-only offline (cached reads; all writes require connection) | **Human-approved** |
| 11 | Web auth transport: same-origin Next.js rewrite; mobile uses direct bearer tokens | **Human-approved** |
| 12 | Provisioning: one-time CLI seed; org admins create users directly (no email infra) | **Human-approved** |
| 13 | PM scheduling: catch-up policy + timezone configurable per PM plan | **Human-approved** |
| 14 | Hosting: deployment-neutral through core milestones; decide when stable | **Human-approved** |
| 15 | Google OAuth as additional login (web code flow + mobile ID token) | **Human-approved** |
| 16 | Google linking: existing-user-only via verified-email match; never auto-provisions | My call (stated at approval) |
| 17 | Google Play compliance: public listing, target API 36+, full App-content declarations | **Human-approved** |
| 18 | Account deletion: personal data removed; org operational records retained per policy | My call (disclosed in privacy policy) |
| 19 | Branching: main ← dev ← module/mN-* (one branch per milestone, gate-gated merges) | **Human-approved** |

### 7.1 Builder-check resolutions (minor items — my calls)

A fresh reviewer subagent audited this doc. Answered items stood as written. The following
minor gaps were settled here without changing scope:

1. **Python in the monorepo:** `apps/api` is a standalone Python project (own
   `pyproject.toml` + virtualenv). Turbo orchestrates it via cross-platform commands
   (e.g. `py`/`python` wrappers); Python deps are never pnpm packages.
2. **Version pinning:** pin Node, pnpm, and Python versions (`.node-version`,
   `.python-version`, `packageManager` field); all scripts PowerShell-compatible on the
   Windows host; document Docker Desktop as the only container prerequisite.
3. **Codegen tooling:** `openapi-typescript` + `openapi-fetch`; OpenAPI JSON exported
   directly from the FastAPI app (no running server); CI fails if committed generated
   output is stale.
4. **Contract authority:** OpenAPI/Pydantic is the API contract source of truth. Zod in
   `packages/validations` is client-side form/runtime validation, kept compile-time
   compatible with generated types; API contract tests guard the boundary. (Supersedes
   the earlier phrasing that called hand-written Zod the sole source of truth.)
5. **Theme plumbing:** design tokens are platform-neutral CSS variables; mapped
   separately into Tailwind/shadcn, Mantine theme, and NativeWind. Tailwind/NativeWind
   versions pinned mutually compatible. The single-CSS-reset rule is verified on a real
   screen during Milestone 1, not assumed.
6. **No duplicate types:** generated transport types live only in `packages/types`;
   the typed client lives only in `packages/api-client`. No parallel handwritten API
   type layer.
7. **Real-database tests:** API integration, authorization, and migration-replay tests
   run against PostgreSQL (isolated test DB with repeatable setup/teardown), never SQLite.
8. **Docker Compose:** pinned Postgres major version, healthcheck, persistent named
   volume, documented local credentials. API/web/mobile stay outside Compose (run
   natively), per spec.
9. **Token hygiene:** short-lived access JWTs; rotating refresh tokens, server-side
   revocable, stored hashed. Mobile keeps tokens in platform-secure storage
   (Expo SecureStore).
10. **Inventory audit semantics:** stock movement tables are append-only; corrections are
    compensating/reversing transactions. History is never edited or deleted.
11. **PM sweep concurrency:** database-backed lock/lease so concurrent API instances
    cannot double-generate; catch-up behavior on restart is explicit and test-covered.

## 8. Dependencies and Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Tailwind preflight vs Mantine CSS reset conflict | Visual regressions, specificity wars | Disable Mantine reset; map Mantine theme to tokens; visual check per screen |
| Windows dev environment (paths, scripts) | Tooling breakage | Cross-platform scripts; Docker only for DB; verify pnpm/node/python versions early |
| Generated types drift from hand-written Zod | Runtime/type mismatch | Single generation script in CI; contract tests on API responses |
| PM sweep idempotency | Duplicate work orders | Unique constraint on (plan, due-window) + idempotent sweep logic + tests |
| Google auth depends on external credentials + redirect URIs per env | Login broken in an env | Env-driven config with graceful "button hidden" fallback; redirect URIs documented per environment in setup docs |
| Google/email mismatch (user's Google email differs from account email) | Play/review confusion | Strict verified-email match with an explicit rejection message; password login always remains available |
| Play review rejection (declarations incomplete, wrong target SDK, permission scope) | Delayed launch | Compliance matrix in §7.2 with per-milestone owners; M8 release gate walks the full checklist before submission |
| Expo SDK lags API 36 requirement | Cannot submit | M1 Task 10 stops and reports if no stable Expo SDK targets API ≥36 (unlikely — verify first, never silently ship targetSdk 35) |
| Org-configurable roles expand Milestone 2 surface | Delayed milestone | Fixed permission catalog + seeded default roles keep enforcement testable; role CRUD is thin over that catalog |
| Read-only offline caching staleness on mobile | Technician views stale WOs | Cache tagged + refreshed on app foreground/return to online; writes always online so no data divergence |
| Scope creep across 10 milestones | Incomplete workflows | Strict milestone gate: lint + types + tests + docs before proceeding |
| Empty repo / no git history | No rollback safety net | Initialize git at Milestone 1; commit per milestone step |

## 9. Milestone Plan (execution order, per spec)

0. Repository inspection → **audit report (delivered: empty greenfield)**
1. Foundation: pnpm workspace, Turborepo, Next.js, Expo (target API ≥36), FastAPI,
   PostgreSQL + SQLAlchemy + Alembic, env config, Docker, ESLint/Prettier, TS strict,
   pytest — all apps run independently
2. Auth + organization/plant/department/work-centre management + RBAC (org-configurable
   roles over fixed permission catalog) + tenant isolation
3. Equipment management (categories, hierarchy, specs, locations, documents, history)
4. Maintenance management (breakdowns, requests, work orders, allocation, execution, closure)
5. Preventive maintenance (plans, schedules, auto-generation, compliance)
6. Inventory (catalogue, stores, stock, transactions, issue/return, low-stock alerts)
7. Dashboard + reports (all metrics from persisted data)
8. Mobile app (auth, assigned WOs, equipment, execution, checklists, breakdowns, photos;
   read-only offline caching — writes online-only) + **Play Store compliance gate**:
   privacy policy page, data-safety/sign-in/ads/ratings declarations, photo-picker
   permissions, account-deletion flow, Play App Signing submission (§7.2 matrix)
9. Advanced modules — only after core is stable

Each milestone: implement → lint → type check → tests → update `docs/IMPLEMENTATION_STATUS.md`
→ human checkpoint before the next.

## 10. Documentation Deliverables

`README.md`, architecture doc, database schema doc, API doc, environment setup, development
instructions, `docs/IMPLEMENTATION_STATUS.md` (completed/in-progress/pending, known issues,
test results, next milestone), technical decisions log.

## 11. What's Left to the Builder

- Implementation plan (task-by-task, via writing-plans skill) after this design is approved.
- All code, tests, migrations, and docs per milestone.
- Refinement of Decisions 2–5 where the builder finds a clearly better, spec-compliant way —
  surfaced back to the human rather than silently changed.
