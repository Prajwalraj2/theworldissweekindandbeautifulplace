# Worker Design — `apps/worker`

> The dedicated background-processing service: it turns uploaded originals into streamable HLS with
> thumbnails and metadata, off the request path, and writes the results to the database directly via
> the shared Prisma client. Companion to [`TARGET_ARCHITECTURE.md`](./TARGET_ARCHITECTURE.md) and
> [`BACKEND_DESIGN.md`](./BACKEND_DESIGN.md).
>
> **Status:** design / direction under consideration. _Last updated: 2026-07-20_

---

## 1. Why a separate worker (and when it's "just a mode")

The API must answer many short requests fast. Transcoding is the opposite: a few **long, CPU- and
memory-heavy** jobs. Running them in the API would block requests, blow past HTTP timeouts, and let a
single big upload OOM the box serving your homepage.

So the worker is a **separate runtime** — but shares code with the API through the monorepo:

- Lives in the **same monorepo**, sharing `packages/{database,queue,storage,shared}` with the API.
- Deployed as its **own container**, started as a queue consumer, so it **scales independently**.
- The API is the **producer** (enqueues jobs); the worker is the **consumer** (processes them) and
  **writes results straight to the database** using the shared Prisma client — no API callback needed.

```
API  ──enqueue──►  Redis (BullMQ)  ──consume──►  Worker(s)
                                                   │  read original / write HLS
                                                   ▼
                                                Cloudflare R2
                                                   │  write status + renditions (Prisma)
                                                   ▼
                                                PostgreSQL  (shared packages/database)
```

Run **1..N** worker containers; BullMQ distributes jobs across them. Scale up during upload spikes,
down when idle — without touching the API tier. Because the schema and job contract come from shared
packages, the producer and consumer **can't drift** (compile-time guarantee).

## 2. Tech stack

| Concern | Choice | Why |
|---|---|---|
| Runtime | **Node + TypeScript** | Shares packages/types with API |
| Queue consumer | **BullMQ `Worker`** (Redis) | Same queue the API produces to; retries, concurrency, priorities |
| Media | **FFmpeg / ffprobe** (system binaries) | Transcode, thumbnails, probe metadata |
| FFmpeg driver | raw `child_process.spawn` (or **fluent-ffmpeg**) | Streaming + progress parsing |
| DB | **Prisma** via `packages/database` | Update `Video` status/renditions directly |
| Storage | **Cloudflare R2** via `packages/storage` | Read original, write HLS + thumbs |
| Job contract | `packages/queue` | Shared queue name + payload types (no duplication) |
| Logging | **Pino** | Structured logs w/ job id |
| Metrics | **prom-client** | Queue depth, durations, success/fail |
| Config | **dotenv** + Zod-validated env | 12-factor, fail-fast |
| Container | **Docker** with FFmpeg baked in | Reproducible; FFmpeg guaranteed present |

> `child_process.spawn` (streaming) is preferred over `exec` for FFmpeg so we can read progress and
> avoid buffering large output — an improvement over the current inline `exec`-based
> [`video-processor.ts`](../src/lib/video-processor.ts).

## 3. Folder structure

```
apps/worker/
├── src/
│   ├── index.ts                   # bootstrap: validate env, connect Redis+DB, start Worker(s), graceful shutdown
│   ├── config/                    # env.ts (REDIS_URL, DATABASE_URL, R2_*, concurrency)
│   ├── queue/
│   │   └── video-processing.worker.ts   # BullMQ Worker: routes jobs to the pipeline
│   ├── pipeline/
│   │   ├── process-video.ts       # orchestrates the full flow (steps in §5)
│   │   ├── probe.ts               # ffprobe → metadata
│   │   ├── thumbnail.ts           # extract thumbnail frame(s)
│   │   ├── transcode-hls.ts       # per-rendition HLS + master playlist
│   │   └── ladder.ts              # decide rendition ladder from source height
│   ├── storage/                   # download original / upload outputs (wraps packages/storage)
│   ├── db/                        # status/rendition updates (wraps packages/database Prisma client)
│   ├── lib/
│   │   ├── ffmpeg.ts              # spawn helpers + progress parsing
│   │   ├── tempdir.ts             # scratch dir lifecycle
│   │   └── logger.ts
│   └── health/                    # tiny HTTP server for /health (container liveness)
├── Dockerfile                     # node + ffmpeg
└── package.json                   # depends on packages/{database,queue,storage,shared}
```

## 4. Job contract (shared via `packages/queue`)

Defined **once** in `packages/queue` so producer (API) and consumer (worker) can't drift — no
duplication.

```ts
// packages/queue/src/video-processing.ts
export const VIDEO_PROCESSING_QUEUE = 'video-processing';

export interface VideoProcessingJob {
  videoId: string;      // DB id
  originalKey: string;  // R2 key of the uploaded original
  requestedBy: string;  // user id (audit)
  priority?: number;    // lower = sooner
}
```

BullMQ options (set by the API when enqueuing):
- `attempts: 3`, `backoff: { type: 'exponential', delay: 30_000 }`
- `removeOnComplete: { age: 86_400 }`, `removeOnFail: false` (keep failures for inspection)
- Optional **priority** and **dead-letter** handling (failed jobs kept in the `failed` set / DLQ).

## 5. Processing pipeline (step by step)

```
Job received { videoId, originalKey }
        │
        ▼
1. DB: set Video.status = PROCESSING   (idempotent: skip if already READY)
2. Create isolated temp dir (scratch)
3. Download original from R2 → temp   (or stream)
4. ffprobe → { duration, width, height, bitrate, codec }
5. Build rendition ladder from source height (never upscale):
        source ≥1080 → [1080,720,480,360]
        source  720  → [720,480,360]
        source  480  → [480,360] …
6. Generate thumbnail (frame ~duration/2) → thumbnail.jpg
7. For each rung: FFmpeg → HLS variant playlist + .ts segments
8. Write HLS master playlist (references all variants)  ← adaptive streaming
9. Upload to R2 under videos/{videoId}/:
        hls/master.m3u8
        hls/{height}p/playlist.m3u8 + segments
        thumbnail.jpg
10. DB: status = READY, set hlsMasterUrl, duration, thumbnailUrl,
        insert VideoRendition rows, publishedAt (if auto-publish)
11. Cleanup temp dir (finally)
        │
        ▼
On error → DB: status = FAILED + processingError.
           BullMQ retries (attempts/backoff); after final attempt it stays FAILED,
           surfaced in the admin/moderation UI.
```

This is the **adaptive-streaming upgrade** over today's single-quality output: multiple renditions +
a master playlist so players pick quality by bandwidth.

## 6. Reliability & correctness

- **Idempotency:** re-running a job for an already-`READY` video is a no-op; outputs use deterministic
  R2 keys (`videos/{id}/…`) so re-processing overwrites cleanly. Guards against duplicate deliveries.
- **Retries + backoff:** transient failures (network, R2) retried automatically; exhausted →
  `FAILED` with the captured FFmpeg stderr in `processingError`.
- **Timeouts / watchdog:** per-job hard timeout kills a stuck FFmpeg and fails the job.
- **Graceful shutdown:** on SIGTERM, stop accepting new jobs, let in-flight jobs finish (or requeue),
  then exit — safe for rolling deploys / autoscaling.
- **Backpressure:** `concurrency` per worker bounds parallel FFmpeg processes (CPU-bound → keep low,
  e.g. 1–2 per core); the queue absorbs bursts.
- **Poison-job protection:** DLQ / `removeOnFail:false` so a repeatedly failing job is inspectable.

## 7. Scaling model

| Lever | Effect |
|---|---|
| More **worker containers** | More jobs processed in parallel (horizontal) |
| `concurrency` per worker | Jobs per container (bounded by CPU) |
| **Priority queues** | Paid/creator uploads jump the line |
| **Separate queues** | e.g. `thumbnails` (fast) vs `transcode` (slow) tuned independently |
| CPU vs GPU hosts | GPU transcoding later for heavy volume |

Stateless and queue-driven → scaling is "run more containers." No coordination needed.

## 8. Observability

- **Logs:** Pino, each line tagged with `jobId` + `videoId`; FFmpeg progress logged at intervals.
- **Metrics (prom-client):** jobs processed/failed, processing-duration histogram, queue depth,
  active workers, R2 upload bytes.
- **Health:** tiny HTTP `/health` for container liveness; readiness checks Redis + R2 + DB reachable.
- **Alerts:** queue depth growing (workers behind), failure-rate spike, oldest-job age.

## 9. Local development

`docker-compose` (in `/docker`) brings up Postgres + Redis + MinIO (S3-compatible stand-in for R2) so
the worker runs end-to-end offline. FFmpeg is baked into the worker image, so behavior matches
production.

```
docker compose up                          # postgres, redis, minio
pnpm --filter @app/worker dev              # watch-mode worker against the local queue + DB
```

## 10. Dockerfile (sketch — FFmpeg included)

```dockerfile
FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN corepack enable
COPY pnpm-lock.yaml package.json ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @app/database prisma:generate && pnpm --filter @app/worker build

FROM node:22-bookworm-slim AS runtime
# FFmpeg is a hard dependency of this service
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/apps/worker/dist ./dist
COPY --from=build /app/node_modules ./node_modules
CMD ["node", "dist/index.js"]
```

Config via env: `REDIS_URL`, `DATABASE_URL`, `R2_*`, `WORKER_CONCURRENCY`.

## 11. Migration from today's inline pipeline

The current logic already exists in [`video-processor.ts`](../src/lib/video-processor.ts) and the
[`upload route`](../app/api/admin/videos/upload/route.ts) — it just runs in the wrong place
(fire-and-forget inside the Next.js request; see `FIXES.md` #2). Migration:

1. Move `getVideoMetadata` / `generateThumbnail` / `generateHls` into `apps/worker/pipeline/*`,
   switching `exec` → streaming `spawn`, and add the multi-rendition ladder.
2. Replace the upload route's `processVideoInBackground(...)` call with **enqueue a BullMQ job** (in
   the new `apps/api`).
3. Switch uploads to **presigned direct-to-R2** (worker reads `originalKey` from R2).
4. Keep the DB writes (status/renditions) in the worker, now via the shared `packages/database`
   Prisma client instead of the Next.js route.
5. Delete the inline processing path once the worker is verified.

Net result: the exact FFmpeg work you already wrote, relocated to a scalable, retry-safe,
independently deployable service.
