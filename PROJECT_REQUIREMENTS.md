# TheWorldIsSweetKindAndBeautifulPlace

## Project Overview

A video platform for short, inspiring videos organized into deeply nested categories. The platform focuses on positive, motivational, and heartwarming content.

**Philosophy:** The name represents three pillars:
- **Kind** — Animals helping animals, humans helping others without expectation
- **Sweet** — Sweet nature of humans, real motivation, never give up stories
- **Beautiful** — Beautiful places around the world (countries → states → locations)

---

## Core Features

### Public Side
- Pinterest-style masonry grid of video thumbnails
- Navbar with horizontal category bar
- Breadcrumb-style category navigation (`← Back | [Subcategories...]`)
- Click category → show subcategories (if any) → drill down
- Video plays in modal overlay (Pinterest-style)
- Infinite scroll for video grid
- Search by title/keywords
- Anonymous browsing allowed
- Optional user accounts (for future features)
- Responsive design (mobile + desktop)

### Admin Side
- Create/edit/delete categories (with unlimited nesting)
- Upload videos with auto-generated thumbnails
- Assign videos to multiple categories
- Video management (list, edit, delete, publish/unpublish)
- Dashboard overview

---

## Content Structure

### Categories
- Unlimited nesting depth (parent → child → grandchild → ...)
- Examples: Animal Love, Kindness & Humanity, Never Give Up, Lion Attitude, Positivity, Life Lessons
- Country-based categories for beautiful places (USA → California → specific locations)
- A video can belong to multiple categories

### Videos
- Short-form content (exact length TBD)
- Self-hosted (not embedded from external platforms)
- Auto-generated thumbnails
- Adaptive streaming (multiple quality levels)

---

## Technical Decisions

### Tech Stack

| Component | Technology |
|-----------|------------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | NextAuth.js |
| Video Storage | Cloudflare R2 |
| Video Processing | FFmpeg → HLS (adaptive streaming) |
| Video Player | Video.js |
| Grid Layout | react-masonry-css |
| Infinite Scroll | Intersection Observer (native) |
| Image Optimization | Next.js Image |
| Styling | Tailwind CSS |
| Hosting | Vercel (frontend), Railway/Neon (database) |

### Video Hosting Decision

**Choice:** Self-hosted

**Reasoning:**
- Embedded videos (YouTube, etc.) look cheap/unprofessional
- External platforms can delete videos, damaging the platform
- Full control over player UI and experience
- Long-term sustainability

---

## Video Processing Strategy

### Current Implementation (MVP)

```
┌─────────────────────────────────────────────────────────┐
│                  RECOMMENDED START                      │
│                                                         │
│  Upload → Compress → Single HLS quality → Thumbnail     │
│                                                         │
│  - Single quality HLS (chunked delivery)                │
│  - Background processing (non-blocking uploads)         │
│  - One thumbnail per video                              │
│                                                         │
│  Estimated Cost: ~$10-15/month                          │
└─────────────────────────────────────────────────────────┘
```

**What this means:**
- Videos are converted to HLS format (chunked streaming)
- Single quality level (based on upload quality)
- Instant playback (no waiting for full download)
- Thumbnail auto-extracted from video
- Admin doesn't wait for processing (happens in background)

### Video Processing Pipeline (Current)

```
Admin uploads video
        ↓
Save to temp storage
        ↓
Return success immediately (video marked as "processing")
        ↓
Background worker picks up job:
  - Compress video (reduce file size)
  - Extract thumbnail (single frame)
  - Generate HLS (single quality, chunked)
        ↓
Upload processed files to R2:
  - playlist.m3u8
  - segment_001.ts, segment_002.ts, ...
  - thumbnail.jpg
        ↓
Update database: status = "ready"
```

### Future Enhancement (Full Setup)

```
┌─────────────────────────────────────────────────────────┐
│                    FULL SETUP                           │
│                                                         │
│  Upload → Multiple qualities → HLS → Thumbnails         │
│                                                         │
│  - 480p, 720p, 1080p adaptive streaming                 │
│  - Background queue with retries                        │
│  - Thumbnail sprites for scrubbing                      │
│  - Video analytics                                      │
│                                                         │
│  Estimated Cost: ~$30-50/month                          │
└─────────────────────────────────────────────────────────┘
```

**What this adds:**
- Multiple quality levels (adaptive based on user's bandwidth)
- Quality selector in player
- Thumbnail preview on timeline scrubbing
- Robust queue with retry on failure
- Analytics (views, watch time, etc.)

> **Note:** See `VIDEO_TECHNICAL_GUIDE.md` for detailed explanation of all video concepts.

---

## Data Model

### Category
```
- id (UUID)
- name (string)
- slug (URL-friendly string)
- parentId (nullable, for nesting)
- order (integer, for sorting)
- createdAt (timestamp)
- updatedAt (timestamp)
```

### Video
```
- id (UUID)
- title (string)
- description (text, optional)
- videoUrl (string, HLS master playlist URL)
- thumbnailUrl (string)
- duration (integer, seconds)
- status (enum: draft/published)
- createdAt (timestamp)
- updatedAt (timestamp)
```

### VideoCategory (many-to-many)
```
- videoId (UUID)
- categoryId (UUID)
```

### User (for admin + future user accounts)
```
- id (UUID)
- email (string)
- name (string)
- role (enum: admin/user)
- createdAt (timestamp)
```

---

## UI/UX Specifications

### Homepage Layout
```
┌─────────────────────────────────────────────────────┐
│  LOGO                            [Search] [Login]   │
├─────────────────────────────────────────────────────┤
│  [All] [Category1] [Category2] [Category3] ...      │  ← Root categories (horizontal scroll)
├─────────────────────────────────────────────────────┤
│                                                     │
│   ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐      │
│   │ 📹  │  │ 📹  │  │ 📹  │  │ 📹  │  │ 📹  │      │  ← Masonry grid
│   └─────┘  └─────┘  └─────┘  └─────┘  └─────┘      │
│   ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐               │
│   │ 📹  │  │ 📹  │  │ 📹  │  │ 📹  │               │
│   └─────┘  └─────┘  └─────┘  └─────┘               │
│                                                     │
│              (Infinite scroll - loads more)         │
└─────────────────────────────────────────────────────┘
```

### Category Navigation
- Click category → category bar shows subcategories with "← Back" button
- Breadcrumb style: `← Back | [Subcategory1] [Subcategory2] ...`
- Videos filter to selected category (including all nested subcategories)

### Video Modal
- Click video thumbnail → modal overlay opens
- Video player (Video.js with HLS support)
- Title, description below player
- Categories shown as tags/chips
- Share button
- Click outside or X to close
- Background dimmed but grid still visible

---

## Project Structure

```
/app
  /(public)
    /page.tsx                 # Homepage - video grid
    /category/[slug]/page.tsx # Category page
    /search/page.tsx          # Search results
  /(admin)
    /admin/page.tsx           # Dashboard
    /admin/categories/page.tsx
    /admin/videos/page.tsx
    /admin/videos/upload/page.tsx
  /api
    /categories/route.ts
    /videos/route.ts
    /upload/route.ts
    /auth/[...nextauth]/route.ts

/components
  /ui                         # Buttons, inputs, modals
  /video                      # VideoCard, VideoPlayer, VideoModal
  /layout                     # Navbar, CategoryBar, Grid
  /admin                      # Admin-specific components

/lib
  /db.ts                      # Prisma client
  /r2.ts                      # Cloudflare R2 client
  /ffmpeg.ts                  # Video processing utilities
  /auth.ts                    # NextAuth config

/prisma
  /schema.prisma              # Database schema

/workers
  /video-processor            # Background job for video processing
```

---

## Development Phases

### Phase 1: Foundation (Week 1)
- Project setup (Next.js, TypeScript, Tailwind)
- Database schema (Prisma + PostgreSQL)
- Docker setup for local PostgreSQL
- Basic project structure
- Environment configuration

### Phase 2: Admin Panel - Categories (Week 2)
- Admin authentication (NextAuth.js)
- Category CRUD with nesting support
- Category tree visualization
- Drag-and-drop reordering (optional)

### Phase 3: Video Upload & Processing (Week 3)
- Cloudflare R2 integration
- Video upload to temp storage
- FFmpeg integration for:
  - Video compression
  - Single quality HLS generation
  - Thumbnail extraction
- Background processing (non-blocking)
- Video status tracking (processing → ready)

### Phase 4: Admin Panel - Videos (Week 4)
- Video list with status indicators
- Video edit (title, description, categories)
- Video delete
- Assign videos to multiple categories
- Admin dashboard overview

### Phase 5: Public Frontend (Week 5-6)
- Homepage with masonry grid (react-masonry-css)
- Category navigation (breadcrumb style)
- Video modal with Video.js player (HLS support)
- Infinite scroll (Intersection Observer)
- Search functionality (PostgreSQL full-text)

### Phase 6: Polish & Launch (Week 7)
- Responsive design refinement
- Loading states & skeletons
- Error handling
- Performance optimization
- SEO optimization
- Deployment setup (Vercel + Railway/Neon)

---

## Cost Estimates

### Current Plan (MVP)

| Service | Monthly Cost |
|---------|--------------|
| Cloudflare R2 (storage) | ~$2-5 |
| Database (Railway/Neon) | $0-5 |
| Vercel (hosting) | $0 |
| Video Processing (compute) | ~$5-10 |
| Domain | ~$1 |
| **Total** | **~$10-15/month** |

### Future (Full Setup)

| Service | Monthly Cost |
|---------|--------------|
| Cloudflare R2 (more storage) | ~$10-20 |
| Database | ~$20 |
| Vercel | $0-20 |
| Video Processing | ~$15-20 |
| Domain | ~$1 |
| **Total** | **~$30-50/month** |

---

## Future Considerations (Not in MVP)

### Video Processing Enhancements
- Multiple quality levels (480p, 720p, 1080p) with adaptive streaming
- Thumbnail sprites for timeline scrubbing preview
- Background queue with retries and failure handling
- Video analytics (views, watch time, completion rate)
- Automatic quality detection and optimization

### Platform Features
- User accounts with profiles
- Likes, saves, favorites
- Comments on videos
- Personalized recommendations
- User video submissions
- Social sharing enhancements
- Analytics dashboard
- Multi-language support

---

## Open Questions / TBD

1. Exact video length limit (currently: "short" — needs specific number)
2. Domain name finalization (TheWorldIsSweetKindAndBeautifulPlace.com vs shorter alternative)
3. Behavior when deleting categories (move children up? delete cascade?)
4. Soft delete vs hard delete for videos
5. Maximum file size for uploads
6. Video format restrictions (MP4 only? Accept others and convert?)

---

*Document created: March 26, 2026*
*Last updated: March 26, 2026*
