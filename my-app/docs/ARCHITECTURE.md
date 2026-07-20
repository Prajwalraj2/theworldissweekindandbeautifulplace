# Architecture (As-Built)

> **What this is:** a description of the system **as it actually exists in code today**, not the
> aspirational plan. The root-level `docs/` folder (TECHNICAL_ARCHITECTURE.md, etc.) was written
> during planning on 2026-03-26, *before* the code, and describes a more ambitious distributed
> system (Neon, a separate Railway worker, Redis/BullMQ, `src/hooks`/`src/workers`, `/api/auth/*`,
> Next 14). Treat those as the **target/vision**; treat this file as **reality**.
>
> _Last updated: 2026-07-20_

---

## 1. One-line summary

A single-process **Next.js 16 (App Router + Turbopack)** monolith that serves a public,
Pinterest-style gallery of short inspirational videos and a password-protected admin CMS.
Video files live in **Cloudflare R2**; all metadata lives in **PostgreSQL (Supabase)** via **Prisma**.

## 2. Tech stack (actual)

| Layer            | Technology                                             |
|------------------|--------------------------------------------------------|
| Framework        | Next.js **16.2.1**, App Router, Turbopack              |
| Language         | TypeScript                                             |
| Database         | PostgreSQL on **Supabase** (pooler + direct URL)       |
| ORM              | Prisma 6                                               |
| Auth             | NextAuth **v5** (JWT strategy, Credentials provider)   |
| Object storage   | Cloudflare **R2** via the AWS S3 SDK                   |
| Video processing | **FFmpeg / ffprobe** (must exist on the host) → HLS    |
| Video player     | **Video.js** (HLS + mp4)                               |
| Grid             | react-masonry-css                                      |
| UI kit           | shadcn / Radix UI + Tailwind **v4**                    |
| Validation       | Zod (categories fully; videos partially)               |

> **Note:** The planning docs say "Next 14 / Neon / Railway worker." None of that is what runs.
> It is Next 16, Supabase, and inline processing in the web process.

## 3. System diagram

```
                        Browser
                           │
        ┌──────────────────┴───────────────────┐
        │        Next.js 16 (one process)        │   dev: `npm run dev`
        │                                        │
        │  PUBLIC  (React Server Components)      │
        │    app/page.tsx ── app/category/[slug]  │──┐  Prisma (direct queries,
        │                                        │  │  no API layer for reads)
        │  ADMIN  (middleware-gated)              │  │
        │    app/admin/*   +  app/api/admin/*     │  │
        │                                        │  │
        │  AUTH   NextAuth JWT                    │  │
        │    app/api/[...nextauth]  + middleware  │  │
        │                                        │  │
        │  MEDIA  app/api/admin/videos/upload     │  │
        │    → FFmpeg → HLS (inline, not awaited) │  │
        └───────────┬────────────────────────────┘  │
                    │ S3 SDK                          ▼
            ┌───────▼────────┐              ┌──────────────────┐
            │ Cloudflare R2  │              │ PostgreSQL        │
            │  originals     │              │ (Supabase)        │
            │  HLS .ts + m3u8│              │  users, categories│
            │  thumbnails    │              │  videos, joins    │
            └────────────────┘              └──────────────────┘
```

**Key truth:** everything is one Next.js process. Reads bypass the API and hit Prisma directly from
Server Components. Only the admin *writes* go through `/api/admin/*`.

## 4. Data model

Defined in [`prisma/schema.prisma`](../prisma/schema.prisma).

- **User** — `role` enum `ADMIN | USER`, bcrypt `hashedPassword`. Plus NextAuth `Account`,
  `Session`, `VerificationToken` tables (present, but only Credentials login is used).
- **Category** — self-referential tree via `parentId` → `parent` / `children`
  (relation `CategoryHierarchy`). Has `slug` (unique), `order`, `isActive`.
- **Video** — `status` enum `PENDING → PROCESSING → READY | FAILED | ARCHIVED`; holds R2 keys
  (`originalKey`, `processedKey`), public `videoUrl` (HLS m3u8) + `thumbnailUrl`, `duration`,
  `publishedAt`.
- **VideoCategory** — many-to-many join (composite PK `[videoId, categoryId]`).

Seed ([`prisma/seed.ts`](../prisma/seed.ts)) creates admin `admin@example.com` / `admin123` and the
root + nested category tree (Animal Love → Dogs/Cats/…, Beautiful Places → India → Rajasthan, …).

## 5. Request / UX flows

### Public browse → play
1. `app/page.tsx` (server) runs `Promise.all` → top-level active categories + latest 20
   `READY`/published videos, straight from Prisma.
2. Renders `Navbar` + `CategoryBar` + masonry `VideoGrid`.
3. Click a category pill → `app/category/[slug]/page.tsx` (server). It awaits async `params`
   (Next 16), resolves the category, and runs a **recursive CTE** (`$queryRaw`) to collect the
   category **plus all descendants**, then returns up to 50 published videos in that subtree.
4. Click a card → client `VideoModal` mounts a `Video.js` player (autoplay, HLS/mp4 auto-detect),
   locks body scroll, closes on X / backdrop / Escape.

### Admin write
1. `middleware.ts` (matcher `/admin/:path*`, `/login`) redirects unauthenticated users to `/login`.
2. Admin pages are Server Components; the `/api/admin/*` routes re-check `auth()` and do the writes.
3. Category CRUD is Zod-validated with slug uniqueness + circular-parent guards. Video edit is not
   Zod-validated.

### Upload / processing pipeline
`app/api/admin/videos/upload/route.ts` (`runtime = "nodejs"`, `maxDuration = 300`):
1. Validate MIME (mp4/webm/mov/avi) + 500 MB cap.
2. Create the `Video` row as `PROCESSING`, attach categories.
3. Call `processVideoInBackground(...)` **without awaiting** → upload original to R2, run
   `processVideo` ([`src/lib/video-processor.ts`](../src/lib/video-processor.ts)): ffprobe metadata,
   ffmpeg thumbnail, ffmpeg single-quality HLS; upload segments + thumbnail to R2; set row `READY`
   (or `FAILED` with `processingError`). Temp dirs cleaned in `finally`.

## 6. Auth model

- [`src/lib/auth.ts`](../src/lib/auth.ts): NextAuth v5, JWT sessions, Credentials provider,
  bcrypt compare. `jwt`/`session` callbacks copy `id` and `role` onto `session.user`.
- Handlers mounted at **`app/api/[...nextauth]/route.ts`** (a top-level catch-all, not the usual
  `app/api/auth/[...nextauth]`). It still captures the default `/api/auth/*` paths because the
  catch-all matches everything under `/api/*` that a more specific route doesn't.
- **Authorization depth:** guards only check *logged-in*, never `role`. See `FIXES.md` #1.

## 7. Directory map (actual)

```
my-app/
├── app/
│   ├── page.tsx                       # public home (masonry grid)
│   ├── layout.tsx                     # fonts + SessionProvider
│   ├── login/page.tsx                 # credentials login (client)
│   ├── category/[slug]/page.tsx       # category subtree view
│   ├── admin/                         # dashboard, categories, videos, upload
│   └── api/
│       ├── [...nextauth]/route.ts     # NextAuth handlers (unusual location)
│       └── admin/                     # categories, videos, videos/upload
├── src/
│   ├── components/{layout,video,admin,ui,providers}/
│   ├── lib/{auth,db,r2,video-processor,utils}.ts
│   ├── lib/validations/{category,video}.ts
│   └── types/
├── prisma/{schema.prisma, seed.ts}
├── middleware.ts                      # /admin gate (deprecated → proxy in Next 16)
├── next.config.ts                     # turbopack.root pinned (Tailwind resolution fix)
├── docker-compose.yml                 # local Postgres
└── docs/                              # ← this folder (ARCHITECTURE.md, FIXES.md)
```

## 8. Deployment reality vs. plan

- **Now:** runs as one Node process (`npm run dev`) against Supabase + R2. FFmpeg is invoked on the
  host, and background processing relies on the process staying alive after the HTTP response.
- **Planned (root docs):** Vercel + Neon + a separate Railway worker + Redis queue. **This does not
  exist yet**, and the current inline-processing design is *incompatible* with serverless Vercel
  (see `FIXES.md` #2). Decide the hosting model before deploying.

## 9. Known gaps

Tracked in [`FIXES.md`](./FIXES.md). Highest-impact: no role checks on admin, serverless-incompatible
background processing, and two dead links (`/search`, `/admin/settings`).
