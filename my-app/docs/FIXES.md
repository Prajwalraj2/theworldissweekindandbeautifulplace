# Fixes & Known Issues

> A living checklist of things to fix, found while going through the codebase on 2026-07-20.
> Ordered by impact. File references are clickable from the repo root.
>
> Status legend: 🔴 not started · 🟡 in progress · ✅ done

---

## ✅ 0. Tailwind `Can't resolve 'tailwindcss'` (FIXED)

- **Symptom:** dev server threw `Can't resolve 'tailwindcss'`, resolving modules from the **parent**
  folder instead of `my-app`.
- **Cause:** Turbopack picked the wrong workspace root, so it searched `node_modules` above `my-app`
  and never found the installed package.
- **Fix:** pinned the root in [`next.config.ts`](../next.config.ts):
  ```ts
  turbopack: { root: path.join(__dirname, ".") }
  ```
- **Status:** ✅ done — dev server compiles and the app renders.

---

## 🔴 1. No role-based authorization (security)

- **Where:** every `app/api/admin/*` route + [`middleware.ts`](../middleware.ts).
- **Problem:** guards only check `if (!session?.user)` (logged-in). The `role` field is loaded into
  the session but **never checked**. Any authenticated account — including any future `USER` — can
  call every admin API and view every admin page.
- **Fix:** add a `role === "ADMIN"` check. Centralize it (e.g. a `requireAdmin()` helper used by all
  admin routes) and also gate `/admin/*` on role in `middleware.ts` (or its `proxy` replacement).
- **Impact:** High (privilege escalation once non-admin users can sign up).

## 🔴 2. Background video processing won't survive serverless

- **Where:** [`app/api/admin/videos/upload/route.ts`](../app/api/admin/videos/upload/route.ts)
  — `processVideoInBackground(...)` is called **without `await`** (fire-and-forget).
- **Problem:** on Vercel/serverless the function is frozen/killed once the response returns, so
  processing silently dies mid-way. FFmpeg also isn't available in that runtime. It only works
  because it currently runs as a long-lived local Node process.
- **Fix (decision needed):** either (a) commit to a long-running host (Railway/Render/VPS) and
  `await` or supervise the job, or (b) move processing to a real queue + worker (the original plan),
  or (c) use a managed transcoding service. Pick one before deploying.
- **Impact:** High (feature broken on the intended host).

## 🔴 3. Dead links — missing routes

- **`/search`** — [`navbar.tsx`](../src/components/layout/navbar.tsx) navigates to `/search?q=...`
  but there is **no `app/search/` route** → 404. Full-text search was planned (Postgres) but not built.
- **`/admin/settings`** — the dashboard ([`app/admin/page.tsx`](../app/admin/page.tsx)) links to it,
  but there is **no `app/admin/settings/` route** → 404.
- **Fix:** build the pages, or remove/disable the links until they exist.
- **Impact:** Medium (visible broken UX).

## 🔴 4. `middleware` is deprecated in Next 16

- **Where:** [`middleware.ts`](../middleware.ts) — startup logs: *"The 'middleware' file convention
  is deprecated. Please use 'proxy' instead."*
- **Fix:** migrate to the `proxy` convention per the Next 16 docs (see
  `node_modules/next/dist/docs/`), keeping the same `/admin` + `/login` logic (and add the role
  check from #1 while doing it).
- **Impact:** Medium (works now; will break on a future major).

## 🔴 5. Video update/delete robustness

- **No validation on update:** [`app/api/admin/videos/[id]/route.ts`](../app/api/admin/videos/[id]/route.ts)
  PUT destructures the raw body with **no Zod schema** (categories have one; videos don't). Add
  `updateVideoSchema` validation (it already exists in
  [`src/lib/validations/video.ts`](../src/lib/validations/video.ts)).
- **Delete assumes ≤100 segments:** the same file's DELETE builds R2 keys by hardcoding
  `segment_000.ts … segment_099.ts`. Longer videos leave **orphaned segments** in R2. Fix by listing
  the object prefix (`ListObjectsV2`) and deleting what's actually there.
- **Impact:** Medium.

## 🔴 6. Upload buffers the whole file in memory

- **Where:** upload route reads the entire (up to 500 MB) file into a Node `Buffer`.
- **Problem:** memory pressure / OOM risk under concurrency; also not adaptive multi-quality yet
  (single HLS rendition — matches the documented MVP phase).
- **Fix:** stream to disk/R2 instead of buffering; consider presigned direct-to-R2 upload
  (helpers already exist in [`src/lib/r2.ts`](../src/lib/r2.ts): `getPresignedUploadUrl`).
- **Impact:** Low–Medium (fine for small files / low traffic).

## 🔴 7. Environment config drift

- **Where:** [`.env.example`](../.env.example).
- **Problems:**
  - Shows a local Postgres URL, but the real `.env` uses Supabase (the earlier DB-down 500 came from
    the Supabase host being unreachable).
  - `schema.prisma` requires **`DIRECT_URL`** (for migrations), but `.env.example` doesn't list it.
  - R2 vars are present but empty.
- **Fix:** update `.env.example` to include `DIRECT_URL` and document the Supabase pooled vs direct
  URLs and all `R2_*` values.
- **Impact:** Low (developer onboarding friction; migrations may fail without `DIRECT_URL`).

---

## Suggested order

1. **#3 + #4** — quick, high-visibility (dead links, middleware→proxy). Low risk.
2. **#1** — security; do before any real users exist.
3. **#7** — unblocks clean onboarding/migrations.
4. **#5** — hardening for real content.
5. **#2** — the big architectural decision; needed before deploying.
6. **#6** — optimization when traffic/file sizes grow.
