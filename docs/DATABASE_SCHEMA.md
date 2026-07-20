# Database Schema Documentation

## Overview

This document describes the complete database schema for TheWorldIsSweetKindAndBeautifulPlace platform.

**Database:** PostgreSQL  
**ORM:** Prisma  
**Hosting:** Neon (serverless PostgreSQL)

---

## Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           DATABASE SCHEMA                                    │
└─────────────────────────────────────────────────────────────────────────────┘

┌──────────────────┐       ┌──────────────────┐       ┌──────────────────┐
│      User        │       │     Category     │       │      Video       │
├──────────────────┤       ├──────────────────┤       ├──────────────────┤
│ id (PK)          │       │ id (PK)          │       │ id (PK)          │
│ email (unique)   │       │ name             │       │ title            │
│ name             │       │ slug (unique)    │       │ slug (unique)    │
│ hashedPassword   │       │ description      │       │ description      │
│ role             │       │ parentId (FK) ───┼──┐    │ videoUrl         │
│ image            │       │ order            │  │    │ thumbnailUrl     │
│ createdAt        │       │ isActive         │  │    │ duration         │
│ updatedAt        │       │ createdAt        │  │    │ status           │
└──────────────────┘       │ updatedAt        │  │    │ processingError  │
                           └────────┬─────────┘  │    │ originalFileName │
                                    │            │    │ fileSize         │
                                    │ self-ref   │    │ createdAt        │
                                    └────────────┘    │ updatedAt        │
                                                      │ publishedAt      │
                                                      │ createdById (FK) │
                                                      └────────┬─────────┘
                                                               │
                                                               │
                           ┌───────────────────────────────────┘
                           │
                           ▼
                    ┌──────────────────┐
                    │  VideoCategory   │
                    │  (Join Table)    │
                    ├──────────────────┤
                    │ videoId (FK)     │──────┐
                    │ categoryId (FK)  │──────┼──────────────────┐
                    │ assignedAt       │      │                  │
                    └──────────────────┘      │                  │
                                              │                  │
                           ┌──────────────────┘                  │
                           │                                     │
                           ▼                                     ▼
                    ┌──────────────────┐                  ┌──────────────────┐
                    │      Video       │                  │     Category     │
                    └──────────────────┘                  └──────────────────┘


Additional Tables (Future):
┌──────────────────┐       ┌──────────────────┐       ┌──────────────────┐
│   VideoView      │       │    VideoLike     │       │   VideoComment   │
├──────────────────┤       ├──────────────────┤       ├──────────────────┤
│ id (PK)          │       │ id (PK)          │       │ id (PK)          │
│ videoId (FK)     │       │ videoId (FK)     │       │ videoId (FK)     │
│ userId (FK)?     │       │ userId (FK)      │       │ userId (FK)      │
│ sessionId        │       │ createdAt        │       │ content          │
│ watchDuration    │       └──────────────────┘       │ createdAt        │
│ completedAt      │                                  │ updatedAt        │
│ createdAt        │                                  └──────────────────┘
└──────────────────┘
```

---

## Complete Prisma Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
  // Enable full-text search
  previewFeatures = ["fullTextSearch", "fullTextIndex"]
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_DATABASE_URL")
}

// ============================================================================
// ENUMS
// ============================================================================

enum UserRole {
  ADMIN
  USER
}

enum VideoStatus {
  PENDING      // Just uploaded, waiting for processing
  PROCESSING   // Currently being processed
  READY        // Processing complete, ready to view
  FAILED       // Processing failed
  ARCHIVED     // Soft deleted / hidden
}

// ============================================================================
// USER MODEL
// ============================================================================

model User {
  id             String    @id @default(cuid())
  email          String    @unique
  name           String?
  hashedPassword String?
  role           UserRole  @default(USER)
  image          String?
  
  // Timestamps
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt
  
  // Relations
  videos         Video[]   @relation("CreatedVideos")
  
  // Indexes
  @@index([email])
  @@index([role])
  
  @@map("users")
}

// ============================================================================
// CATEGORY MODEL
// ============================================================================

model Category {
  id          String    @id @default(cuid())
  name        String
  slug        String    @unique
  description String?
  
  // Hierarchy (self-referential)
  parentId    String?
  parent      Category?  @relation("CategoryHierarchy", fields: [parentId], references: [id], onDelete: SetNull)
  children    Category[] @relation("CategoryHierarchy")
  
  // Ordering within same parent
  order       Int       @default(0)
  
  // Soft delete / visibility
  isActive    Boolean   @default(true)
  
  // Timestamps
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  
  // Relations
  videos      VideoCategory[]
  
  // Indexes for performance
  @@index([parentId])
  @@index([slug])
  @@index([isActive])
  @@index([order])
  
  @@map("categories")
}

// ============================================================================
// VIDEO MODEL
// ============================================================================

model Video {
  id               String      @id @default(cuid())
  
  // Basic info
  title            String
  slug             String      @unique
  description      String?
  
  // Video files (stored in R2)
  videoUrl         String?     // HLS master playlist URL (null until processed)
  thumbnailUrl     String?     // Thumbnail image URL
  
  // Metadata
  duration         Int?        // Duration in seconds
  fileSize         BigInt?     // Original file size in bytes
  originalFileName String?     // Original uploaded filename
  
  // Processing
  status           VideoStatus @default(PENDING)
  processingError  String?     // Error message if processing failed
  
  // R2 keys for file management
  originalKey      String?     // Key for original file in R2
  processedKey     String?     // Key prefix for processed files
  
  // Timestamps
  createdAt        DateTime    @default(now())
  updatedAt        DateTime    @updatedAt
  publishedAt      DateTime?   // When video was made public
  
  // Relations
  createdById      String?
  createdBy        User?       @relation("CreatedVideos", fields: [createdById], references: [id], onDelete: SetNull)
  categories       VideoCategory[]
  
  // Future: views, likes, comments
  // views          VideoView[]
  // likes          VideoLike[]
  // comments       VideoComment[]
  
  // Indexes
  @@index([status])
  @@index([createdById])
  @@index([publishedAt])
  @@index([createdAt])
  @@index([slug])
  
  // Full-text search index
  @@index([title])
  
  @@map("videos")
}

// ============================================================================
// VIDEO-CATEGORY JOIN TABLE
// ============================================================================

model VideoCategory {
  videoId    String
  video      Video    @relation(fields: [videoId], references: [id], onDelete: Cascade)
  
  categoryId String
  category   Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  
  // When was this assignment made
  assignedAt DateTime @default(now())
  
  // Composite primary key
  @@id([videoId, categoryId])
  
  // Indexes
  @@index([videoId])
  @@index([categoryId])
  
  @@map("video_categories")
}

// ============================================================================
// FUTURE TABLES (Commented out for now)
// ============================================================================

// Video view tracking (for analytics)
// model VideoView {
//   id            String   @id @default(cuid())
//   
//   videoId       String
//   video         Video    @relation(fields: [videoId], references: [id], onDelete: Cascade)
//   
//   // Optional user (null for anonymous)
//   userId        String?
//   user          User?    @relation(fields: [userId], references: [id], onDelete: SetNull)
//   
//   // Session tracking for anonymous users
//   sessionId     String?
//   
//   // Watch metrics
//   watchDuration Int      // Seconds watched
//   completed     Boolean  @default(false)
//   
//   // Metadata
//   userAgent     String?
//   ipHash        String?  // Hashed IP for uniqueness, not raw IP
//   
//   createdAt     DateTime @default(now())
//   
//   @@index([videoId])
//   @@index([userId])
//   @@index([createdAt])
//   
//   @@map("video_views")
// }

// Video likes
// model VideoLike {
//   id        String   @id @default(cuid())
//   
//   videoId   String
//   video     Video    @relation(fields: [videoId], references: [id], onDelete: Cascade)
//   
//   userId    String
//   user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
//   
//   createdAt DateTime @default(now())
//   
//   @@unique([videoId, userId])
//   @@index([videoId])
//   @@index([userId])
//   
//   @@map("video_likes")
// }

// Video comments
// model VideoComment {
//   id        String   @id @default(cuid())
//   
//   videoId   String
//   video     Video    @relation(fields: [videoId], references: [id], onDelete: Cascade)
//   
//   userId    String
//   user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
//   
//   content   String
//   
//   // For nested comments (replies)
//   parentId  String?
//   parent    VideoComment?  @relation("CommentReplies", fields: [parentId], references: [id], onDelete: Cascade)
//   replies   VideoComment[] @relation("CommentReplies")
//   
//   createdAt DateTime @default(now())
//   updatedAt DateTime @updatedAt
//   
//   @@index([videoId])
//   @@index([userId])
//   @@index([parentId])
//   
//   @@map("video_comments")
// }
```

---

## Table Details

### Users Table

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | String (CUID) | PK | Unique identifier |
| email | String | Unique, Not Null | User's email address |
| name | String | Nullable | Display name |
| hashedPassword | String | Nullable | Bcrypt hashed password |
| role | Enum | Not Null, Default: USER | ADMIN or USER |
| image | String | Nullable | Profile image URL |
| createdAt | DateTime | Not Null | Account creation time |
| updatedAt | DateTime | Not Null | Last update time |

**Indexes:**
- `email` - For login lookups
- `role` - For filtering by role

---

### Categories Table

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | String (CUID) | PK | Unique identifier |
| name | String | Not Null | Display name |
| slug | String | Unique, Not Null | URL-friendly identifier |
| description | String | Nullable | Category description |
| parentId | String | FK (self), Nullable | Parent category for nesting |
| order | Int | Not Null, Default: 0 | Sort order within parent |
| isActive | Boolean | Not Null, Default: true | Visibility flag |
| createdAt | DateTime | Not Null | Creation time |
| updatedAt | DateTime | Not Null | Last update time |

**Indexes:**
- `slug` - For URL lookups
- `parentId` - For hierarchy queries
- `isActive` - For filtering active categories
- `order` - For sorting

**Self-Referential Relationship:**
```
Category (parent) 1 ──── * Category (children)
```

---

### Videos Table

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | String (CUID) | PK | Unique identifier |
| title | String | Not Null | Video title |
| slug | String | Unique, Not Null | URL-friendly identifier |
| description | String | Nullable | Video description |
| videoUrl | String | Nullable | HLS playlist URL (set after processing) |
| thumbnailUrl | String | Nullable | Thumbnail image URL |
| duration | Int | Nullable | Duration in seconds |
| fileSize | BigInt | Nullable | Original file size in bytes |
| originalFileName | String | Nullable | Original uploaded filename |
| status | Enum | Not Null, Default: PENDING | Processing status |
| processingError | String | Nullable | Error message if failed |
| originalKey | String | Nullable | R2 key for original file |
| processedKey | String | Nullable | R2 key prefix for processed files |
| createdAt | DateTime | Not Null | Upload time |
| updatedAt | DateTime | Not Null | Last update time |
| publishedAt | DateTime | Nullable | When made public |
| createdById | String | FK (User), Nullable | Uploader |

**Video Status Flow:**
```
PENDING → PROCESSING → READY
                    ↘ FAILED

READY → ARCHIVED (soft delete)
```

**Indexes:**
- `slug` - For URL lookups
- `status` - For filtering by status
- `createdById` - For user's videos
- `publishedAt` - For sorting public videos
- `createdAt` - For sorting by upload date
- `title` - For full-text search

---

### VideoCategory Table (Join)

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| videoId | String | PK, FK (Video) | Video reference |
| categoryId | String | PK, FK (Category) | Category reference |
| assignedAt | DateTime | Not Null | When assigned |

**Composite Primary Key:** `(videoId, categoryId)`

**Cascade Deletes:**
- Deleting a Video removes all its category assignments
- Deleting a Category removes all video assignments to it

---

## Common Queries

### Get Category Tree (Recursive)

```typescript
// Using Prisma's include for shallow nesting
const categories = await prisma.category.findMany({
  where: { parentId: null, isActive: true },
  include: {
    children: {
      where: { isActive: true },
      include: {
        children: {
          where: { isActive: true },
        },
      },
    },
  },
  orderBy: { order: 'asc' },
});

// For unlimited depth, use raw SQL with recursive CTE
const categoryTree = await prisma.$queryRaw`
  WITH RECURSIVE category_tree AS (
    -- Base case: root categories
    SELECT 
      id, name, slug, parent_id, 
      0 as depth,
      ARRAY[id] as path
    FROM categories
    WHERE parent_id IS NULL AND is_active = true
    
    UNION ALL
    
    -- Recursive case: children
    SELECT 
      c.id, c.name, c.slug, c.parent_id,
      ct.depth + 1,
      ct.path || c.id
    FROM categories c
    INNER JOIN category_tree ct ON c.parent_id = ct.id
    WHERE c.is_active = true
  )
  SELECT * FROM category_tree
  ORDER BY path;
`;
```

### Get Videos with Categories

```typescript
const videos = await prisma.video.findMany({
  where: {
    status: 'READY',
    publishedAt: { not: null },
  },
  include: {
    categories: {
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    },
  },
  orderBy: { publishedAt: 'desc' },
  take: 20,
});
```

### Get Videos by Category (Including Subcategories)

```typescript
// First, get all descendant category IDs
const getCategoryDescendants = async (categoryId: string): Promise<string[]> => {
  const result = await prisma.$queryRaw<{ id: string }[]>`
    WITH RECURSIVE descendants AS (
      SELECT id FROM categories WHERE id = ${categoryId}
      UNION ALL
      SELECT c.id FROM categories c
      INNER JOIN descendants d ON c.parent_id = d.id
    )
    SELECT id FROM descendants;
  `;
  return result.map(r => r.id);
};

// Then fetch videos
const categoryIds = await getCategoryDescendants(categoryId);
const videos = await prisma.video.findMany({
  where: {
    status: 'READY',
    categories: {
      some: {
        categoryId: { in: categoryIds },
      },
    },
  },
  include: {
    categories: {
      include: {
        category: true,
      },
    },
  },
  orderBy: { publishedAt: 'desc' },
});
```

### Full-Text Search

```typescript
const searchVideos = async (query: string) => {
  // PostgreSQL full-text search
  const videos = await prisma.$queryRaw`
    SELECT 
      v.*,
      ts_rank(
        to_tsvector('english', v.title || ' ' || COALESCE(v.description, '')),
        plainto_tsquery('english', ${query})
      ) as rank
    FROM videos v
    WHERE 
      v.status = 'READY'
      AND v.published_at IS NOT NULL
      AND (
        to_tsvector('english', v.title || ' ' || COALESCE(v.description, ''))
        @@ plainto_tsquery('english', ${query})
      )
    ORDER BY rank DESC
    LIMIT 50;
  `;
  
  return videos;
};
```

### Pagination with Cursor

```typescript
const getVideos = async (cursor?: string, limit = 20) => {
  const videos = await prisma.video.findMany({
    where: {
      status: 'READY',
      publishedAt: { not: null },
    },
    take: limit + 1, // Fetch one extra to check if there's more
    cursor: cursor ? { id: cursor } : undefined,
    orderBy: { publishedAt: 'desc' },
    include: {
      categories: {
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
        },
      },
    },
  });

  let nextCursor: string | undefined;
  if (videos.length > limit) {
    const nextItem = videos.pop();
    nextCursor = nextItem?.id;
  }

  return {
    videos,
    nextCursor,
  };
};
```

---

## Database Migrations

### Initial Migration

```bash
# Generate migration from schema
npx prisma migrate dev --name init

# This creates:
# prisma/migrations/
#   └── 20240326000000_init/
#       └── migration.sql
```

### Migration Best Practices

1. **Always review generated SQL** before applying
2. **Test migrations** on a copy of production data
3. **Use transactions** for complex migrations
4. **Have rollback plan** for each migration

### Example Migration SQL

```sql
-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'USER');
CREATE TYPE "VideoStatus" AS ENUM ('PENDING', 'PROCESSING', 'READY', 'FAILED', 'ARCHIVED');

-- CreateTable: users
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "hashedPassword" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable: categories
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "parentId" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable: videos
CREATE TABLE "videos" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "videoUrl" TEXT,
    "thumbnailUrl" TEXT,
    "duration" INTEGER,
    "fileSize" BIGINT,
    "originalFileName" TEXT,
    "status" "VideoStatus" NOT NULL DEFAULT 'PENDING',
    "processingError" TEXT,
    "originalKey" TEXT,
    "processedKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "createdById" TEXT,

    CONSTRAINT "videos_pkey" PRIMARY KEY ("id")
);

-- CreateTable: video_categories
CREATE TABLE "video_categories" (
    "videoId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "video_categories_pkey" PRIMARY KEY ("videoId","categoryId")
);

-- CreateIndexes
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_email_idx" ON "users"("email");
CREATE INDEX "users_role_idx" ON "users"("role");

CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");
CREATE INDEX "categories_parentId_idx" ON "categories"("parentId");
CREATE INDEX "categories_slug_idx" ON "categories"("slug");
CREATE INDEX "categories_isActive_idx" ON "categories"("isActive");
CREATE INDEX "categories_order_idx" ON "categories"("order");

CREATE UNIQUE INDEX "videos_slug_key" ON "videos"("slug");
CREATE INDEX "videos_status_idx" ON "videos"("status");
CREATE INDEX "videos_createdById_idx" ON "videos"("createdById");
CREATE INDEX "videos_publishedAt_idx" ON "videos"("publishedAt");
CREATE INDEX "videos_createdAt_idx" ON "videos"("createdAt");
CREATE INDEX "videos_slug_idx" ON "videos"("slug");
CREATE INDEX "videos_title_idx" ON "videos"("title");

CREATE INDEX "video_categories_videoId_idx" ON "video_categories"("videoId");
CREATE INDEX "video_categories_categoryId_idx" ON "video_categories"("categoryId");

-- AddForeignKeys
ALTER TABLE "categories" ADD CONSTRAINT "categories_parentId_fkey" 
  FOREIGN KEY ("parentId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "videos" ADD CONSTRAINT "videos_createdById_fkey" 
  FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "video_categories" ADD CONSTRAINT "video_categories_videoId_fkey" 
  FOREIGN KEY ("videoId") REFERENCES "videos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "video_categories" ADD CONSTRAINT "video_categories_categoryId_fkey" 
  FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Create full-text search index
CREATE INDEX "videos_search_idx" ON "videos" 
  USING GIN (to_tsvector('english', title || ' ' || COALESCE(description, '')));
```

---

## Seed Data

```typescript
// prisma/seed.ts
import { PrismaClient, UserRole, VideoStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 12);
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      name: 'Admin User',
      hashedPassword,
      role: UserRole.ADMIN,
    },
  });
  console.log('✅ Created admin user:', admin.email);

  // Create root categories
  const categories = [
    { name: 'Animal Love', slug: 'animal-love', order: 1 },
    { name: 'Kindness & Humanity', slug: 'kindness-humanity', order: 2 },
    { name: 'Never Give Up', slug: 'never-give-up', order: 3 },
    { name: 'Life Lessons', slug: 'life-lessons', order: 4 },
    { name: 'Positivity', slug: 'positivity', order: 5 },
    { name: 'Beautiful Places', slug: 'beautiful-places', order: 6 },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }
  console.log('✅ Created root categories');

  // Create subcategories for Animal Love
  const animalLove = await prisma.category.findUnique({
    where: { slug: 'animal-love' },
  });

  if (animalLove) {
    const animalSubcategories = [
      { name: 'Dogs', slug: 'dogs', parentId: animalLove.id, order: 1 },
      { name: 'Cats', slug: 'cats', parentId: animalLove.id, order: 2 },
      { name: 'Wildlife', slug: 'wildlife', parentId: animalLove.id, order: 3 },
      { name: 'Animal Rescue', slug: 'animal-rescue', parentId: animalLove.id, order: 4 },
    ];

    for (const subcat of animalSubcategories) {
      await prisma.category.upsert({
        where: { slug: subcat.slug },
        update: {},
        create: subcat,
      });
    }
    console.log('✅ Created Animal Love subcategories');
  }

  // Create subcategories for Beautiful Places
  const beautifulPlaces = await prisma.category.findUnique({
    where: { slug: 'beautiful-places' },
  });

  if (beautifulPlaces) {
    const countries = [
      { name: 'India', slug: 'india', parentId: beautifulPlaces.id, order: 1 },
      { name: 'USA', slug: 'usa', parentId: beautifulPlaces.id, order: 2 },
      { name: 'Japan', slug: 'japan', parentId: beautifulPlaces.id, order: 3 },
      { name: 'Switzerland', slug: 'switzerland', parentId: beautifulPlaces.id, order: 4 },
    ];

    for (const country of countries) {
      await prisma.category.upsert({
        where: { slug: country.slug },
        update: {},
        create: country,
      });
    }
    console.log('✅ Created Beautiful Places subcategories');

    // Create state subcategories for India
    const india = await prisma.category.findUnique({
      where: { slug: 'india' },
    });

    if (india) {
      const states = [
        { name: 'Rajasthan', slug: 'rajasthan', parentId: india.id, order: 1 },
        { name: 'Kerala', slug: 'kerala', parentId: india.id, order: 2 },
        { name: 'Himachal Pradesh', slug: 'himachal-pradesh', parentId: india.id, order: 3 },
      ];

      for (const state of states) {
        await prisma.category.upsert({
          where: { slug: state.slug },
          update: {},
          create: state,
        });
      }
      console.log('✅ Created India state subcategories');
    }
  }

  console.log('🎉 Seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

---

## Database Connection

### Prisma Client Singleton

```typescript
// src/lib/db.ts
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' 
      ? ['query', 'error', 'warn'] 
      : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
```

### Connection Pooling for Serverless

Neon provides built-in connection pooling. Configure in `.env`:

```env
# Pooled connection (for application)
DATABASE_URL="postgresql://user:pass@ep-xxx.us-east-1.aws.neon.tech/dbname?sslmode=require&pgbouncer=true"

# Direct connection (for migrations)
DIRECT_DATABASE_URL="postgresql://user:pass@ep-xxx.us-east-1.aws.neon.tech/dbname?sslmode=require"
```

---

## Performance Considerations

### Indexes Strategy

| Query Pattern | Index |
|--------------|-------|
| Login by email | `users(email)` |
| Category by slug | `categories(slug)` |
| Category children | `categories(parentId)` |
| Videos by status | `videos(status)` |
| Videos by date | `videos(publishedAt)` |
| Video search | GIN index on title + description |
| Video-category lookup | `video_categories(videoId)`, `video_categories(categoryId)` |

### Query Optimization Tips

1. **Use `select` to limit fields** when you don't need all columns
2. **Use `include` sparingly** — only include relations you need
3. **Paginate with cursors** instead of offset for large datasets
4. **Cache category tree** — it changes infrequently
5. **Use raw SQL** for complex recursive queries

---

*Continue to API_DOCUMENTATION.md for complete API design...*
