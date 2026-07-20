# Backend Design — `apps/api`

> The dedicated backend API service: single source of truth for business logic, consumed by the web
> (Next.js) and mobile (Flutter) clients. Companion to [`TARGET_ARCHITECTURE.md`](./TARGET_ARCHITECTURE.md)
> and [`WORKER_DESIGN.md`](./WORKER_DESIGN.md).
>
> **Status:** design / direction under consideration. _Last updated: 2026-07-20_

---

## 1. Responsibilities

- Authentication & authorization (JWT, RBAC) for web + mobile.
- CRUD + query APIs: users, categories (nested), videos, video interactions.
- Upload orchestration: issue presigned R2 URLs, register uploads, **enqueue** processing jobs.
- Serve read APIs for the public feed, category browsing, search, and playback metadata.
- Moderation / admin surface for user-generated content.
- Emit background work to the queue; **never** run heavy transcoding itself. (The worker consumes the
  queue and updates the DB directly via the shared Prisma client — see [`WORKER_DESIGN.md`](./WORKER_DESIGN.md).)

## 2. Tech stack

Plain **Express** (team is most familiar with it). Express gives no structure by default, so §3
imposes a clear layered structure to keep it professional and scalable.

| Concern | Choice | Why |
|---|---|---|
| Runtime | **Node + TypeScript** | Type safety; same language as web + worker |
| Framework | **Express** | Familiar, minimal, huge ecosystem |
| ORM | **Prisma** via `packages/database` | Type-safe, migrations; schema shared with the worker |
| Database | **PostgreSQL** | Already in use (Supabase); fits nested categories + joins |
| Cache / queue | **Redis** + **BullMQ** via `packages/queue` | Enqueue jobs for the worker; caching; rate-limit store |
| Auth | **JWT** access+refresh via **`jsonwebtoken`** (+ optional `passport`) | Stateless, mobile-friendly |
| Validation | **Zod** (`packages/shared`) + a small `validate(schema)` middleware | Runtime-safe DTOs; schemas shared with web |
| Object storage | **Cloudflare R2** via `packages/storage` (S3 SDK) | Presigned uploads; existing bucket |
| API docs | **OpenAPI/Swagger** (`swagger-ui-express` + `zod-to-openapi`) | Auto docs; typed client for clients |
| Logging | **Pino** (`pino-http`) | Structured JSON logs + request ids |
| Config | **`dotenv`** + Zod-validated env | 12-factor, fail-fast at boot |
| Security | **helmet**, **cors** (allow-list), **express-rate-limit** | Standard hardening |
| Testing | **Vitest/Jest** (unit) + **Supertest** (e2e) | Fast; HTTP-level tests |

> **Keeping Express clean at scale:** enforce the layering in §3, one router per feature, a single
> error-handling middleware, `async` handlers wrapped so rejections reach it, and services that never
> import each other's route/controller layer. Structure is convention here, not framework-provided —
> so it's documented and code-reviewed.

## 3. Folder & layered structure

Organize **by feature module**, and within each feature keep a strict layering:
**route → controller → service → (prisma)**. Controllers do HTTP; services do business logic; only
services touch Prisma. Prisma itself lives in the shared `packages/database`.

```
apps/api/
├── src/
│   ├── server.ts                    # create Express app, mount middleware + routers
│   ├── index.ts                     # bootstrap: validate env, connect, listen, graceful shutdown
│   │
│   ├── config/                      # env.ts (Zod-validated), constants
│   ├── lib/
│   │   ├── db.ts                    # re-exports the Prisma client from packages/database
│   │   ├── redis.ts                 # Redis connection
│   │   ├── queue.ts                 # BullMQ producer (enqueue video-processing jobs) via packages/queue
│   │   ├── storage.ts               # R2 presign/helpers via packages/storage
│   │   └── logger.ts                # Pino
│   │
│   ├── middleware/
│   │   ├── auth.ts                  # requireAuth (verify JWT) → req.user
│   │   ├── rbac.ts                  # requireRole('ADMIN'|'MODERATOR'|…)
│   │   ├── validate.ts              # validate(zodSchema) for body/query/params
│   │   ├── error-handler.ts         # central error → ApiError envelope
│   │   └── async-handler.ts         # wrap async routes so errors hit the handler
│   │
│   ├── modules/
│   │   ├── auth/       { auth.routes.ts, auth.controller.ts, auth.service.ts }
│   │   ├── users/      { …routes, controller, service }
│   │   ├── categories/ { … }
│   │   ├── videos/     { videos.routes.ts, videos.controller.ts, uploads.controller.ts,
│   │   │                 videos.service.ts }
│   │   ├── interactions/ { … }         # likes / saves / views (future-ready)
│   │   └── moderation/   { … }         # review queue for user uploads
│   │
│   └── types/                       # express Request augmentation (req.user)
│
├── test/                            # e2e (Supertest)
├── Dockerfile
└── package.json                     # depends on packages/{database,shared,storage,queue}
```

Rule: **a module's service is its only public surface** to other modules; nothing imports another
module's routes/controllers. Cross-cutting logic lives in `middleware/` and `lib/`. DTO/validation
schemas live in `packages/shared` so web can reuse them.

## 4. API surface (REST, versioned `/api/v1`)

Conventions: JSON only; cursor pagination (`?cursor=&limit=`); consistent envelope; bearer auth;
public routes explicitly public.

### Auth — `/api/v1/auth`
| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/register` | public | Create account (email + password) |
| POST | `/login` | public | → `{ accessToken, refreshToken }` |
| POST | `/refresh` | refresh token | Rotate tokens |
| POST | `/logout` | bearer | Revoke refresh token |
| GET | `/me` | bearer | Current user profile |

### Users — `/api/v1/users`
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/me` | bearer | Own profile |
| PATCH | `/me` | bearer | Update own profile |
| GET | `/` | admin | List users (paginated, filter by role) |
| PATCH | `/:id/role` | admin | Change role |
| DELETE | `/:id` | admin | Deactivate/delete |

### Categories — `/api/v1/categories`
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/` | public | Root categories / full tree (`?tree=true`) |
| GET | `/:slug` | public | Category + children + breadcrumb |
| POST | `/` | admin | Create |
| PATCH | `/:id` | admin | Update (slug/parent/order, circular guard) |
| DELETE | `/:id` | admin | Delete (blocked if children/videos exist) |

### Videos — `/api/v1/videos`
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/` | public | Feed (latest/ready), cursor-paginated |
| GET | `/search?q=` | public | Full-text search |
| GET | `/category/:slug` | public | Videos in a category subtree |
| GET | `/:slug` | public | Video detail + playback URLs + categories |
| POST | `/uploads/presign` | bearer | → `{ uploadUrl, key, videoId }` (creates PENDING row) |
| POST | `/uploads/:id/complete` | bearer | Mark uploaded → **enqueue processing job** |
| PATCH | `/:id` | owner/admin | Edit title/description/categories (Zod-validated) |
| POST | `/:id/publish` | owner/admin | Publish / unpublish |
| DELETE | `/:id` | owner/admin | Delete (removes R2 objects by prefix + row) |

### Interactions (future) — `/api/v1/videos/:id`
| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/like` · `/save` | bearer | Toggle like/save |
| POST | `/view` | public | Record a view (debounced, analytics) |

### Moderation — `/api/v1/moderation`
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/queue` | moderator | Pending user uploads |
| POST | `/:id/approve` · `/:id/reject` | moderator | Decision (+ reason) |

### Ops — `/api/v1`
| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | liveness |
| GET | `/ready` | readiness (DB + Redis reachable) |
| GET | `/metrics` | Prometheus metrics |

### Standard response envelope
```jsonc
// success
{ "success": true, "data": { /* ... */ }, "meta": { "nextCursor": "...", "hasMore": true } }
// error
{ "success": false, "error": { "code": "VIDEO_NOT_FOUND", "message": "…", "details": {} } }
```

## 5. Authentication & authorization

- **Tokens:** short-lived **access JWT** (~15 min) + long-lived **rotating refresh token** (~30 days,
  stored hashed in DB, revocable). Bearer header for web *and* Flutter — no cookies required, so mobile
  works identically.
- **Refresh rotation:** each refresh issues a new pair and invalidates the old refresh token (detects
  reuse/theft).
- **RBAC:** roles `USER | CREATOR | MODERATOR | ADMIN`. `requireRole(...)` middleware on routes;
  ownership checks for creator-owned videos. **This fixes the current "any logged-in user is admin"
  gap** (`FIXES.md` #1).
- **Password hashing:** bcrypt/argon2. **OAuth** (Google/Apple) can slot in later.

## 6. Database schema (target, Prisma) — in `packages/database`, shared with the worker

Extends today's schema. New/changed models are noted. Adaptive streaming, user uploads + moderation,
RBAC, and analytics are all first-classed. Both the API and the worker import the generated client
from `packages/database`.

```prisma
enum UserRole { USER  CREATOR  MODERATOR  ADMIN }
enum VideoStatus { PENDING  UPLOADED  PROCESSING  READY  FAILED  ARCHIVED }
enum ModerationStatus { NONE  PENDING  APPROVED  REJECTED }
enum VideoVisibility { PUBLIC  UNLISTED  PRIVATE }

model User {
  id             String    @id @default(cuid())
  email          String    @unique
  name           String?
  hashedPassword String?
  role           UserRole  @default(USER)
  image          String?
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt
  videos         Video[]        @relation("CreatedVideos")
  refreshTokens  RefreshToken[]
  interactions   Interaction[]
  @@index([role])
  @@map("users")
}

// NEW: revocable refresh tokens (rotation + reuse detection)
model RefreshToken {
  id         String   @id @default(cuid())
  userId     String
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  tokenHash  String   @unique          // store hash, never the raw token
  expiresAt  DateTime
  revokedAt  DateTime?
  createdAt  DateTime @default(now())
  @@index([userId])
  @@map("refresh_tokens")
}

model Category {
  id          String     @id @default(cuid())
  name        String
  slug        String     @unique
  description String?
  parentId    String?
  parent      Category?  @relation("CategoryHierarchy", fields: [parentId], references: [id], onDelete: SetNull)
  children    Category[] @relation("CategoryHierarchy")
  order       Int        @default(0)
  isActive    Boolean    @default(true)
  videos      VideoCategory[]
  @@index([parentId]); @@index([slug]); @@index([isActive])
  @@map("categories")
}

model Video {
  id               String           @id @default(cuid())
  title            String
  slug             String           @unique
  description      String?
  status           VideoStatus      @default(PENDING)
  visibility       VideoVisibility  @default(PUBLIC)     // NEW
  moderation       ModerationStatus @default(NONE)       // NEW (user uploads)
  moderationReason String?                               // NEW
  // storage
  originalKey      String?
  thumbnailUrl     String?
  hlsMasterUrl     String?          // NEW: master playlist (adaptive)
  duration         Int?
  fileSize         BigInt?
  processingError  String?
  // ownership & audit
  createdById      String?
  createdBy        User?            @relation("CreatedVideos", fields: [createdById], references: [id], onDelete: SetNull)
  createdAt        DateTime         @default(now())
  updatedAt        DateTime         @updatedAt
  publishedAt      DateTime?
  // relations
  categories       VideoCategory[]
  renditions       VideoRendition[] // NEW
  interactions     Interaction[]
  viewCount        Int              @default(0)          // denormalized counter
  @@index([status]); @@index([visibility]); @@index([moderation])
  @@index([publishedAt]); @@index([createdById]); @@index([slug])
  @@map("videos")
}

// NEW: one row per quality level (adaptive streaming) — written by the worker
model VideoRendition {
  id          String  @id @default(cuid())
  videoId     String
  video       Video   @relation(fields: [videoId], references: [id], onDelete: Cascade)
  height      Int      // 360, 480, 720, 1080
  bitrate     Int
  playlistKey String   // R2 key of this rendition's m3u8
  @@unique([videoId, height])
  @@index([videoId])
  @@map("video_renditions")
}

model VideoCategory {
  videoId    String
  categoryId String
  video      Video    @relation(fields: [videoId], references: [id], onDelete: Cascade)
  category   Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  @@id([videoId, categoryId])
  @@index([videoId]); @@index([categoryId])
  @@map("video_categories")
}

// NEW: likes / saves (views can be aggregated separately)
enum InteractionType { LIKE  SAVE }
model Interaction {
  id        String          @id @default(cuid())
  userId    String
  videoId   String
  type      InteractionType
  createdAt DateTime        @default(now())
  user      User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  video     Video @relation(fields: [videoId], references: [id], onDelete: Cascade)
  @@unique([userId, videoId, type])
  @@index([videoId, type])
  @@map("interactions")
}
```

Notes:
- **Job state lives in the queue (BullMQ)**, not a DB table. The `Video.status` column is the
  DB-visible reflection: the API sets `UPLOADED` on enqueue; the **worker** writes `PROCESSING` →
  `READY`/`FAILED` and inserts `VideoRendition` rows directly. (A `ProcessingJob` audit table can be
  added if we want history/retry analytics.)
- **Search:** start with Postgres full-text (`fullTextSearchPostgres` preview already enabled); move
  to Meilisearch/Typesense only if needed.
- **Migrations** are owned here (`packages/database`) via `prisma migrate` (requires `DIRECT_URL` —
  see `FIXES.md` #7). Both apps consume the generated client; only this package runs migrations.

## 7. Upload & processing lifecycle (API's role)

```
1. Client → POST /videos/uploads/presign          (bearer)
   API: create Video(PENDING); return { videoId, uploadUrl(presigned PUT), key }
2. Client → PUT file DIRECTLY to R2 uploadUrl      (no API involvement, no size limit)
3. Client → POST /videos/uploads/:id/complete      (bearer)
   API: set status=UPLOADED; ENQUEUE BullMQ job { videoId, originalKey }; return 202
4. Worker (WORKER_DESIGN.md) processes and writes the DB directly:
     PROCESSING → READY (+ renditions, urls, duration)  or  FAILED (+ processingError)
5. Client polls GET /videos/:id  (or push/websocket later)
```

The API never touches the video bytes; the worker never handles HTTP requests. Their only shared
surfaces are the **queue** (`packages/queue`) and the **database** (`packages/database`).

## 8. Non-functional concerns

- **Errors:** central error-handling middleware → the `ApiError` envelope; typed error `code`s.
- **Validation:** `validate(zodSchema)` on every route; env validated at boot.
- **Security:** helmet, CORS allow-list (web + app origins), rate limiting, argon2/bcrypt, refresh
  rotation, no secrets in logs.
- **Observability:** Pino request logs w/ correlation id, `/health` + `/ready`, Prometheus `/metrics`,
  Sentry for exceptions.
- **Testing:** unit tests per service; e2e per module via Supertest against a test DB; CI runs both.
- **Docs:** Swagger UI at `/api/docs`; OpenAPI JSON exported to generate a typed client for web/Flutter.

## 9. Dockerization (sketch)

```dockerfile
# multi-stage: install → build → slim runtime
FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY pnpm-lock.yaml package.json ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @app/database prisma:generate && pnpm --filter @app/api build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/node_modules ./node_modules
EXPOSE 3001
CMD ["node", "dist/index.js"]
```

Deploy as a container on Railway/Render; scale replicas behind a load balancer. Config entirely via
env vars (`DATABASE_URL`, `DIRECT_URL`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`,
`R2_*`, `CORS_ORIGINS`).
