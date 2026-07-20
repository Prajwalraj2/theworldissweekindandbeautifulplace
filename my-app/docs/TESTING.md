# Testing Runbook (backend + worker)

How to exercise the whole system end-to-end locally. _Last updated: 2026-07-20_

## Prerequisites
- Docker Desktop, Node 20+, and **FFmpeg on PATH** (`ffmpeg -version`).
- Deps installed: `npm install` at the repo root.

## 1. Start everything

```powershell
# infra (repo root)
docker compose up -d          # postgres :5433, redis :6379, minio :9000 (console :9001)
docker compose ps             # all "Up"

# API  (terminal 1)
npm run dev -w api            # http://localhost:3001

# Worker (terminal 2)
npm run dev -w worker         # health http://localhost:3002, logs each job
```

First run only — seed the admin + categories:
```powershell
npm run db:seed -w api        # admin@example.com / admin123 + 8 root categories
```

### Health checks
| URL | Expect |
|---|---|
| http://localhost:3001/api/v1/health | `{"status":"ok"}` |
| http://localhost:3001/api/v1/ready | `{"db":"up"}` |
| http://localhost:3002/health | `{"status":"ok","running":true}` |
| http://localhost:9001 (minioadmin/minioadmin) | MinIO console |

## 2. Automated run (Collection Runner) — fastest

Import **`apps/api/postman/SKB_E2E_2mp4.postman_collection.json`**, then:
1. Postman → Settings → General → set **Working directory** to the repo root
   (`C:\Users\PrajwalRaj\Desktop\New folder\TheWorldIsSweetKindandBeautifulPlace`), or enable
   "Allow reading files outside working directory". (Needed so request 05 can read the file from disk.)
2. Put a real clip at `videos\2.mp4` (or edit the `videoFilePath` / `fileSize` collection variables).
3. Select the **▶ RUN IN ORDER** folder → **Run**.

It logs in, presigns, uploads the file to MinIO, completes, **retries publish until the worker marks
it READY**, then asserts the feed + detail show the video with an HLS URL. All green = pipeline healthy.

## 3. Manual walk-through — `SKB_API` collection

Import `apps/api/postman/SKB_API.postman_collection.json` and click in order:
1. **Auth → Login (admin)** — saves `{{accessToken}}`.
2. **Categories → List roots** — see the 8 seeded categories.
3. **Categories → Create (admin)** — saves `{{categoryId}}` (or paste an id from step 2).
4. **Videos → 1) Presign upload** — saves `{{videoId}}`, `{{uploadUrl}}`, `{{uploadKey}}` (201).
5. **Videos → 2) Upload file to storage** — Body → **binary** → pick a `.mp4` → Send (200).
   No clip? `ffmpeg -y -f lavfi -i testsrc=duration=5:size=1280x720:rate=30 -f lavfi -i sine=duration=5 -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest test.mp4`
6. **Videos → 3) Complete upload** — enqueues the job (202).
7. **Watch the worker terminal** — `processing` → `READY` in a few seconds.
8. **Videos → Feed** — the video appears (auto-published on READY).
9. **Videos → Detail (by slug)** — returns `hlsMasterUrl`, `thumbnailUrl`, `renditions`.
10. **Play it** — open `hlsMasterUrl` (…/hls/master.m3u8) in VLC (Media → Open Network Stream).
11. **Videos → Delete** — removes the row and all storage objects.

## 4. Inspect the data
- **Storage:** MinIO console → `skb-videos` → `videos/<id>/` → `original.*`, `thumbnail.jpg`,
  `hls/master.m3u8`, `hls/{720,480,360}p/…`.
- **Database:** `npm run db:studio -w api` → Prisma Studio (browse `videos`, `video_renditions`, `users`, …).
- **Queue:** `docker exec skb-api-redis redis-cli LLEN bull:video-processing:wait` → `0` when idle.

## 5. Guardrails to verify
- Presign with **no token** → 401.
- Register a USER, then **Categories → Create** with that token → 403 (admin-only).
- **Publish** a non-READY video → 400.
- **Refresh** twice with the same refresh token → second → 401 (rotation).

## Windows restart note
`Ctrl+C` the terminal, or kill by port — Git-Bash `pkill` does **not** kill Windows node processes and
leaves a stale server bound to the port:
```powershell
Get-NetTCPConnection -LocalPort 3001 | Select-Object -Expand OwningProcess | ForEach-Object { Stop-Process -Id $_ -Force }
```

## Teardown
```powershell
docker compose down       # stop (keeps data)
docker compose down -v    # stop + wipe all data (fresh start)
```
