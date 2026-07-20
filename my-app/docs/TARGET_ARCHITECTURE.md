# Target Architecture (Direction Under Consideration)

> **Status:** exploratory / not finally decided. This captures the *intended* scale architecture and
> the reasoning behind it, so future teammates inherit the "why" instead of re-litigating it.
> It complements [`ARCHITECTURE.md`](./ARCHITECTURE.md) (what exists **today**) — this file is where
> we are **heading**.
>
> Detailed component designs live in [`BACKEND_DESIGN.md`](./BACKEND_DESIGN.md) and
> [`WORKER_DESIGN.md`](./WORKER_DESIGN.md).
>
> _Last updated: 2026-07-20_

---

## 1. Goals & constraints

The platform must scale along three axes at once:

- **Many users**, mostly on mobile, arriving from **web (Next.js)** and a future **mobile app (Flutter)**.
- **Many features** over time, built by **multiple teams** working in parallel without stepping on
  each other.
- **Heavy, bursty background work** (video transcoding) that must not degrade the responsive API.

Design principles we commit to:

1. **One backend, many clients.** Web and mobile consume the *same* API. No divergent second API.
2. **Separate the responsive path from the heavy path.** API stays fast; transcoding runs elsewhere.
3. **Share code through packages.** The API (producer) and worker (consumer) share the Prisma schema,
   the queue job contract, and storage helpers via `packages/*`, so they can't drift.
4. **Modular structure before microservices.** Split services only when team/scale friction forces it.
5. **Stateless, containerized services.** Scale horizontally; portable across Railway/Render/k8s.
6. **TypeScript end-to-end** (web + backend + worker + shared packages). Flutter/Dart is its own island.

## 2. The system at a glance

```
        ┌──────────────┐         ┌──────────────────┐
        │  Web (Next.js)│         │ Mobile (Flutter) │
        └──────┬───────┘         └────────┬─────────┘
               │      HTTPS + JWT (bearer) │
               └────────────┬──────────────┘
                            ▼
            ┌───────────────────────────────────┐
            │      Backend API (Node + Express)   │
            │   auth · videos · categories · users│
            │   REST /api/v1  ·  OpenAPI/Swagger  │
            └───────┬───────────────┬─────────────┘
                    │ enqueue job    │ read/write (Prisma)
                    ▼                ▼
            ┌──────────────┐   ┌──────────────────┐
            │ Redis + BullMQ│   │ PostgreSQL        │
            │   (queue)     │   │ (via packages/    │
            └──────┬────────┘   │  database)        │
                   │ consume    └─────────▲────────┘
                   ▼                      │ read/write (same Prisma client)
            ┌──────────────────────────────┐
            │  Worker(s)  (Node + FFmpeg)   │
            │  transcode → HLS → thumbnails │◄────► Cloudflare R2 (originals, HLS, thumbs)
            │  writes status/renditions to DB
            └──────────────────────────────┘

  Client uploads go DIRECT to R2 via presigned URLs (never through the API body).
  Worker reads originals from R2, writes HLS to R2, and updates the DB directly.
```

## 3. Components & responsibilities

| Component | Tech | Responsibility | DB? | Scales on |
|---|---|---|---|---|
| **Web** | Next.js 16 (existing `my-app`) | Rendering, SSR/SEO, calls backend | no | CDN / requests |
| **Mobile** | Flutter | Native app, calls same backend | no | n/a (client) |
| **Backend API** | Node + **Express** + Prisma | Auth, business logic, REST API, enqueues jobs | **yes** | request volume |
| **Worker** | Node + BullMQ + FFmpeg + Prisma | Transcode, thumbnails, metadata; writes results to DB | **yes** | processing volume |
| **Queue** | Redis + BullMQ | Job hand-off, retries, priorities | — | — (managed) |
| **Database** | PostgreSQL | Source of truth for metadata | — | reads → replicas later |
| **Object storage** | Cloudflare R2 | Video files, HLS, thumbnails | — | — (managed) |

**Backend vs. Worker — the crucial distinction:** the backend answers many *short* requests and must
stay responsive; the worker grinds through *few long* CPU-bound jobs. They are **separate runtimes**
(so a 5-minute transcode never blocks the API, and each scales independently) but the **same monorepo**,
sharing the Prisma schema, queue contract, and storage helpers via `packages/*`. Both read/write the
database through the *same* shared Prisma client — so there's no duplicated schema and no
API-callback hop. See [`WORKER_DESIGN.md`](./WORKER_DESIGN.md) §1.

## 4. Monorepo layout (shared packages)

We move from a single `my-app/` to a workspace so backend + worker + web share typed code.

```
repo/
├── apps/
│   ├── web/            # Next.js frontend (today's my-app, slimmed to a client of the API)
│   ├── api/            # Express backend  → BACKEND_DESIGN.md
│   └── worker/         # transcoding worker → WORKER_DESIGN.md
├── packages/
│   ├── database/       # Prisma schema + generated client (shared by api + worker)
│   ├── shared/         # zod schemas, DTO types, enums, constants
│   ├── storage/        # R2 / S3 client + key helpers
│   └── queue/          # BullMQ queue names + job payload types (producer & consumer agree here)
├── docker/             # Dockerfiles + docker-compose for local (postgres, redis, minio)
├── docs/               # this folder
├── .github/            # CI workflows
├── turbo.json          # Turborepo pipeline
└── pnpm-workspace.yaml # pnpm workspaces  (npm workspaces is a fine alternative)
```

- **Package manager / build:** pnpm workspaces + Turborepo (fast, cache-friendly, standard for TS
  monorepos). npm workspaces works too if preferred.
- **Why shared packages:** the API enqueues jobs the worker consumes, and both write the same tables.
  Sharing `packages/database` + `packages/queue` makes the schema and job contract a **compile-time
  guarantee**, not a copy-paste hope.

## 5. Cross-cutting decisions

- **Auth:** JWT **access token (short-lived) + refresh token (rotating)**, bearer in `Authorization`
  header — works identically for web and Flutter. Details in [`BACKEND_DESIGN.md`](./BACKEND_DESIGN.md) §5.
- **Uploads:** client → presigned R2 URL → notify API → API enqueues processing. No large bodies ever
  hit the API.
- **API style:** REST, versioned `/api/v1`, documented with OpenAPI/Swagger, typed client for web.
- **Validation:** Zod schemas in `packages/shared`, used by the API's validation middleware and web.
- **Observability:** structured JSON logs (Pino), health endpoints, metrics; ready for Grafana/Sentry.
- **Config:** 12-factor — everything via env vars, validated at boot.

## 6. Deployment & scaling

- **Start:** each `app` is a Docker container. Deploy on **Railway/Render/Fly.io**; managed Postgres
  + managed Redis (Upstash). This comfortably serves early-to-mid scale.
- **Scale:** run **N worker containers** for transcoding throughput, **M API containers** behind a
  load balancer for request volume — independently. Add Postgres read replicas and a CDN in front of
  R2 as reads grow.
- **k8s:** only when multiple services + autoscaling + a platform owner justify it. Clean containers
  migrate into k8s with no code changes, so we defer this deliberately.

## 7. Phased roadmap (don't build it all at once)

1. **Presigned direct-to-R2 uploads** (small change, unblocks mobile + removes API bottleneck).
2. **Stand up `apps/api` (Express)** as a structured monolith; move business logic out of Next.js.
3. **Add Redis + BullMQ + `apps/worker`**; move transcoding off the request path.
4. **Point Flutter + web at the same API**; finalize JWT auth.
5. **Scale workers/API horizontally**; add replicas/CDN; revisit k8s only if warranted.

Each step ships independently. Build steps 2–3 *aware* of 4–5 (stateless, queue-ready) so nothing
needs rewriting later.

## 8. What we explicitly are NOT doing (yet)

- ❌ Microservices — a structured monolith backend covers multi-team work for a long time.
- ❌ Kubernetes — premature until traffic + ops capacity exist.
- ❌ GraphQL — REST + OpenAPI is simpler for web + mobile now.
- ❌ A second/divergent API inside Next.js — Next.js is a *client* of the backend.
