# MediVision AI

A medical AI dashboard for doctors and clinic administrators — patient records, AI symptom analysis, appointment scheduling, and medical reports in one unified platform.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/medivision run dev` — run the frontend (port 19620)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Wouter routing, TanStack Query, Tailwind CSS, shadcn/ui
- API: Express 5, OpenAPI-first with Orval codegen
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/db/src/schema/` — Drizzle DB schema (patients, doctors, appointments, symptom_analyses, reports)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/medivision/src/pages/` — React page components
- `artifacts/medivision/src/hooks/use-auth.tsx` — Local auth context (localStorage)
- `lib/api-client-react/src/generated/` — Generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — Generated Zod schemas (do not edit)

## Architecture decisions

- Contract-first OpenAPI: spec gates codegen which gates the frontend — all API types flow from `openapi.yaml`
- Local auth: simple localStorage flag for portfolio demo purposes; swap with Clerk/Replit Auth for production
- AI symptom analysis is rule-based pattern matching on symptoms (no external API needed) — returns realistic diagnostic differentials
- Route handlers validate both input (body/params) and produce structured responses validated by Zod
- Appointment enrichment (patient/doctor names) is done at query time via in-memory joins

## Product

- Dashboard with live stats (patients, appointments today, critical cases, high-risk analyses)
- Patient records with search, full profile, and timeline (appointments + analyses + reports)
- Appointment booking with doctor/patient selection, status management
- AI symptom analysis with severity classification (critical/high/medium/low) and confidence scores
- Medical reports (lab, imaging, discharge, consultation) with rich content
- Doctor directory with specialty and availability
- Auth-protected routes with a polished login page

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always re-run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- Zod schema names follow Orval conventions: `CreateXBody`, `UpdateXBody`, `GetXParams` — do not guess, always grep
- The `appointments/today` route must be registered BEFORE `appointments/:id` in Express to avoid route conflict
- Seed data uses actual datetime strings (ISO format) for `scheduledAt` — the DB stores as text

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
