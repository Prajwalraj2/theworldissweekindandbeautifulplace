# Documentation Index

Working docs for **TheWorldIsSweetKindAndBeautifulPlace**. Two describe *today*; three describe *where
we're heading*.

> Not to be confused with the root-level `../../docs/` folder — those are **pre-code planning docs**
> (2026-03-26) that no longer match the build. The files here are current.

## Current state
| Doc | What it covers |
|---|---|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | The system **as built today** — Next.js 16 monolith, Supabase, R2, inline FFmpeg. |
| [FIXES.md](./FIXES.md) | Prioritized list of known issues to fix (security, serverless processing, dead links, …). |
| [TESTING.md](./TESTING.md) | End-to-end testing runbook for the backend + worker (start services, Postman flows, inspect data). |

## Target (direction under consideration)
| Doc | What it covers |
|---|---|
| [TARGET_ARCHITECTURE.md](./TARGET_ARCHITECTURE.md) | The scale architecture: web + mobile clients, Express backend, worker, queue, shared packages. Start here. |
| [BACKEND_DESIGN.md](./BACKEND_DESIGN.md) | `apps/api` — Express + Prisma: tech, folder structure, full API surface, auth, DB schema. |
| [WORKER_DESIGN.md](./WORKER_DESIGN.md) | `apps/worker` — Node + FFmpeg + BullMQ: pipeline, reliability, scaling. |

## Suggested reading order
1. **ARCHITECTURE.md** — understand what exists.
2. **FIXES.md** — what's broken / to improve.
3. **TARGET_ARCHITECTURE.md** — the plan and its rationale.
4. **BACKEND_DESIGN.md** → **WORKER_DESIGN.md** — component deep-dives.

## Decisions locked so far
- Monorepo (`apps/{web,api,worker}` + `packages/*`), **npm or pnpm workspaces**.
- Backend: **Node + Express** + Prisma. Worker: Node + FFmpeg + BullMQ, **writes DB directly** via the
  shared Prisma client.
- Shared code lives in `packages/{database,shared,storage,queue}`.
- Auth: JWT access + rotating refresh (works for web *and* Flutter).
- Uploads: presigned **direct-to-R2** (never through the API body).

_Last updated: 2026-07-20_
