# API Documentation

## Overview

This document describes all API endpoints for TheWorldIsSweetKindAndBeautifulPlace platform.

**Base URL:** `/api`  
**Authentication:** JWT via NextAuth.js  
**Content-Type:** `application/json`

---

## Table of Contents

1. [API Design Principles](#api-design-principles)
2. [Authentication](#authentication)
3. [Error Handling](#error-handling)
4. [Categories API](#categories-api)
5. [Videos API](#videos-api)
6. [Upload API](#upload-api)
7. [Search API](#search-api)
8. [Health Check](#health-check)

---

## API Design Principles

### RESTful Conventions

| Action | HTTP Method | URL Pattern | Example |
|--------|-------------|-------------|---------|
| List | GET | `/resources` | `GET /api/videos` |
| Create | POST | `/resources` | `POST /api/videos` |
| Read | GET | `/resources/:id` | `GET /api/videos/abc123` |
| Update | PATCH | `/resources/:id` | `PATCH /api/videos/abc123` |
| Delete | DELETE | `/resources/:id` | `DELETE /api/videos/abc123` |

### Response Format

All API responses follow this structure:

```typescript
// Success response
{
  "success": true,
  "data": { ... },
  "meta": {
    "timestamp": "2024-03-26T10:30:00Z"
  }
}

// Paginated response
{
  "success": true,
  "data": [ ... ],
  "meta": {
    "total": 150,
    "page": 1,
    "limit": 20,
    "hasMore": true,
    "nextCursor": "abc123"
  }
}

// Error response
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Title is required",
    "details": {
      "field": "title",
      "issue": "required"
    }
  }
}
```

### TypeScript Types

```typescript
// src/types/api.ts

export interface ApiResponse<T> {
  success: true;
  data: T;
  meta?: {
    timestamp: string;
    [key: string]: unknown;
  };
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  meta: {
    total: number;
    page?: number;
    limit: number;
    hasMore: boolean;
    nextCursor?: string;
  };
}

export type ApiResult<T> = ApiResponse<T> | ApiError;
```

---

## Authentication

### Login

Admin login using credentials.

```
POST /api/auth/callback/credentials
```

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "password123"
}
```

**Response:** Handled by NextAuth.js (sets session cookie)

### Get Session

```
GET /api/auth/session
```

**Response:**
```json
{
  "user": {
    "id": "clx123...",
    "email": "admin@example.com",
    "name": "Admin User",
    "role": "ADMIN"
  },
  "expires": "2024-04-25T10:30:00.000Z"
}
```

### Protected Routes

All admin routes require authentication. Include session cookie automatically (handled by NextAuth).

For API routes, check authentication:

```typescript
// src/app/api/videos/route.ts
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  
  if (!session || session.user.role !== "ADMIN") {
    return Response.json(
      { success: false, error: { code: "UNAUTHORIZED", message: "Admin access required" } },
      { status: 401 }
    );
  }
  
  // ... handle request
}
```

---

## Error Handling

### Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Invalid request data |
| `UNAUTHORIZED` | 401 | Not authenticated |
| `FORBIDDEN` | 403 | Not authorized for this action |
| `NOT_FOUND` | 404 | Resource not found |
| `CONFLICT` | 409 | Resource already exists |
| `RATE_LIMITED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Server error |

### Error Response Examples

**Validation Error:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": {
      "errors": [
        { "field": "title", "message": "Title must be at least 3 characters" },
        { "field": "categories", "message": "At least one category is required" }
      ]
    }
  }
}
```

**Not Found:**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Video not found"
  }
}
```

---

## Categories API

### List Categories

Get all root categories with optional nesting.

```
GET /api/categories
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `includeChildren` | boolean | false | Include nested children |
| `depth` | number | 1 | Nesting depth (max 5) |
| `activeOnly` | boolean | true | Only active categories |

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "clx123...",
      "name": "Animal Love",
      "slug": "animal-love",
      "description": null,
      "parentId": null,
      "order": 1,
      "isActive": true,
      "children": [
        {
          "id": "clx456...",
          "name": "Dogs",
          "slug": "dogs",
          "parentId": "clx123...",
          "order": 1,
          "children": []
        }
      ],
      "_count": {
        "videos": 25
      }
    }
  ]
}
```

### Get Category Tree

Get complete category hierarchy.

```
GET /api/categories/tree
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "clx123...",
      "name": "Animal Love",
      "slug": "animal-love",
      "depth": 0,
      "path": ["clx123..."],
      "children": [
        {
          "id": "clx456...",
          "name": "Dogs",
          "slug": "dogs",
          "depth": 1,
          "path": ["clx123...", "clx456..."],
          "children": []
        }
      ]
    }
  ]
}
```

### Get Single Category

```
GET /api/categories/:id
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "clx123...",
    "name": "Animal Love",
    "slug": "animal-love",
    "description": "Videos about animals showing love",
    "parentId": null,
    "order": 1,
    "isActive": true,
    "createdAt": "2024-03-26T10:00:00Z",
    "updatedAt": "2024-03-26T10:00:00Z",
    "parent": null,
    "children": [...],
    "_count": {
      "videos": 25,
      "children": 4
    }
  }
}
```

### Create Category

```
POST /api/categories
```

**Auth Required:** Admin

**Request Body:**
```json
{
  "name": "Rescue Stories",
  "description": "Heartwarming animal rescue videos",
  "parentId": "clx123...",
  "order": 5
}
```

**Validation (Zod Schema):**
```typescript
const createCategorySchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  parentId: z.string().cuid().optional().nullable(),
  order: z.number().int().min(0).default(0),
});
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "clx789...",
    "name": "Rescue Stories",
    "slug": "rescue-stories",
    "description": "Heartwarming animal rescue videos",
    "parentId": "clx123...",
    "order": 5,
    "isActive": true,
    "createdAt": "2024-03-26T10:30:00Z"
  }
}
```

### Update Category

```
PATCH /api/categories/:id
```

**Auth Required:** Admin

**Request Body:**
```json
{
  "name": "Animal Rescue Stories",
  "order": 3
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "clx789...",
    "name": "Animal Rescue Stories",
    "slug": "animal-rescue-stories",
    "updatedAt": "2024-03-26T11:00:00Z"
  }
}
```

### Delete Category

```
DELETE /api/categories/:id
```

**Auth Required:** Admin

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `moveChildrenTo` | string | null | Move children to this category |

**Response:**
```json
{
  "success": true,
  "data": {
    "deleted": true,
    "childrenMoved": 3
  }
}
```

### Reorder Categories

```
PATCH /api/categories/reorder
```

**Auth Required:** Admin

**Request Body:**
```json
{
  "parentId": null,
  "order": [
    { "id": "clx123...", "order": 0 },
    { "id": "clx456...", "order": 1 },
    { "id": "clx789...", "order": 2 }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "updated": 3
  }
}
```

---

## Videos API

### List Videos

```
GET /api/videos
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `status` | string | "READY" | Filter by status |
| `categoryId` | string | - | Filter by category |
| `includeSubcategories` | boolean | true | Include videos from subcategories |
| `cursor` | string | - | Pagination cursor |
| `limit` | number | 20 | Items per page (max 50) |
| `orderBy` | string | "publishedAt" | Sort field |
| `order` | string | "desc" | Sort direction |

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "clv123...",
      "title": "Dog Saves Kitten from River",
      "slug": "dog-saves-kitten-from-river",
      "description": "Amazing rescue by a brave dog",
      "thumbnailUrl": "https://r2.example.com/videos/clv123/thumb.jpg",
      "duration": 45,
      "status": "READY",
      "publishedAt": "2024-03-26T10:00:00Z",
      "categories": [
        { "id": "clx123...", "name": "Animal Love", "slug": "animal-love" },
        { "id": "clx456...", "name": "Dogs", "slug": "dogs" }
      ]
    }
  ],
  "meta": {
    "total": 150,
    "limit": 20,
    "hasMore": true,
    "nextCursor": "clv456..."
  }
}
```

### Get Single Video

```
GET /api/videos/:id
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "clv123...",
    "title": "Dog Saves Kitten from River",
    "slug": "dog-saves-kitten-from-river",
    "description": "Amazing rescue by a brave dog",
    "videoUrl": "https://r2.example.com/videos/clv123/master.m3u8",
    "thumbnailUrl": "https://r2.example.com/videos/clv123/thumb.jpg",
    "duration": 45,
    "fileSize": 15728640,
    "status": "READY",
    "createdAt": "2024-03-26T09:00:00Z",
    "publishedAt": "2024-03-26T10:00:00Z",
    "categories": [
      { "id": "clx123...", "name": "Animal Love", "slug": "animal-love" },
      { "id": "clx456...", "name": "Dogs", "slug": "dogs" }
    ],
    "createdBy": {
      "id": "clu123...",
      "name": "Admin User"
    }
  }
}
```

### Get Video by Slug

```
GET /api/videos/slug/:slug
```

Same response as Get Single Video.

### Create Video (After Upload)

```
POST /api/videos
```

**Auth Required:** Admin

**Request Body:**
```json
{
  "title": "Dog Saves Kitten from River",
  "description": "Amazing rescue by a brave dog",
  "originalKey": "uploads/temp/abc123.mp4",
  "originalFileName": "rescue_video.mp4",
  "fileSize": 52428800,
  "categoryIds": ["clx123...", "clx456..."]
}
```

**Validation:**
```typescript
const createVideoSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().max(2000).optional(),
  originalKey: z.string().min(1),
  originalFileName: z.string().min(1),
  fileSize: z.number().int().positive(),
  categoryIds: z.array(z.string().cuid()).min(1),
});
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "clv123...",
    "title": "Dog Saves Kitten from River",
    "slug": "dog-saves-kitten-from-river",
    "status": "PENDING",
    "createdAt": "2024-03-26T09:00:00Z"
  }
}
```

### Update Video

```
PATCH /api/videos/:id
```

**Auth Required:** Admin

**Request Body:**
```json
{
  "title": "Brave Dog Saves Kitten from River",
  "description": "Updated description",
  "categoryIds": ["clx123...", "clx456...", "clx789..."]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "clv123...",
    "title": "Brave Dog Saves Kitten from River",
    "updatedAt": "2024-03-26T11:00:00Z"
  }
}
```

### Delete Video

```
DELETE /api/videos/:id
```

**Auth Required:** Admin

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `permanent` | boolean | false | Permanently delete (including files) |

**Response:**
```json
{
  "success": true,
  "data": {
    "deleted": true,
    "filesDeleted": true
  }
}
```

### Publish Video

```
POST /api/videos/:id/publish
```

**Auth Required:** Admin

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "clv123...",
    "status": "READY",
    "publishedAt": "2024-03-26T12:00:00Z"
  }
}
```

### Unpublish Video

```
POST /api/videos/:id/unpublish
```

**Auth Required:** Admin

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "clv123...",
    "publishedAt": null
  }
}
```

### Get Video Processing Status

```
GET /api/videos/:id/status
```

**Response (Processing):**
```json
{
  "success": true,
  "data": {
    "id": "clv123...",
    "status": "PROCESSING",
    "progress": 65,
    "stage": "generating_hls",
    "estimatedTimeRemaining": 30
  }
}
```

**Response (Ready):**
```json
{
  "success": true,
  "data": {
    "id": "clv123...",
    "status": "READY",
    "videoUrl": "https://r2.example.com/videos/clv123/master.m3u8",
    "thumbnailUrl": "https://r2.example.com/videos/clv123/thumb.jpg",
    "duration": 45
  }
}
```

**Response (Failed):**
```json
{
  "success": true,
  "data": {
    "id": "clv123...",
    "status": "FAILED",
    "error": "Video codec not supported"
  }
}
```

---

## Upload API

### Get Presigned Upload URL

Get a presigned URL for direct upload to R2.

```
POST /api/upload/presign
```

**Auth Required:** Admin

**Request Body:**
```json
{
  "fileName": "my_video.mp4",
  "contentType": "video/mp4",
  "fileSize": 52428800
}
```

**Validation:**
```typescript
const presignRequestSchema = z.object({
  fileName: z.string().min(1),
  contentType: z.enum([
    'video/mp4',
    'video/quicktime',
    'video/x-msvideo',
    'video/webm',
  ]),
  fileSize: z.number()
    .int()
    .positive()
    .max(500 * 1024 * 1024), // 500MB max
});
```

**Response:**
```json
{
  "success": true,
  "data": {
    "uploadUrl": "https://bucket.r2.cloudflarestorage.com/uploads/temp/abc123.mp4?X-Amz-...",
    "key": "uploads/temp/abc123.mp4",
    "expiresAt": "2024-03-26T11:00:00Z"
  }
}
```

### Upload Flow

```
1. Client: POST /api/upload/presign
   ↓
2. Server: Returns presigned URL + key
   ↓
3. Client: PUT to presigned URL (direct to R2)
   ↓
4. Client: POST /api/videos (with key from step 2)
   ↓
5. Server: Creates video record, triggers processing
   ↓
6. Client: Poll GET /api/videos/:id/status
```

---

## Search API

### Search Videos

```
GET /api/videos/search
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `q` | string | required | Search query |
| `categoryId` | string | - | Limit to category |
| `limit` | number | 20 | Results limit |
| `cursor` | string | - | Pagination cursor |

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "clv123...",
      "title": "Dog Saves Kitten from River",
      "slug": "dog-saves-kitten-from-river",
      "description": "Amazing rescue by a brave dog",
      "thumbnailUrl": "https://r2.example.com/videos/clv123/thumb.jpg",
      "duration": 45,
      "relevanceScore": 0.95,
      "categories": [...]
    }
  ],
  "meta": {
    "query": "dog rescue",
    "total": 15,
    "limit": 20,
    "hasMore": false
  }
}
```

### Search Suggestions

```
GET /api/videos/search/suggestions
```

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `q` | string | Partial search query |
| `limit` | number | Max suggestions (default 5) |

**Response:**
```json
{
  "success": true,
  "data": [
    "dog rescue",
    "dog saves cat",
    "dog helping",
    "dog and kitten"
  ]
}
```

---

## Health Check

### Health Status

```
GET /api/health
```

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-03-26T10:30:00Z",
    "services": {
      "database": "connected",
      "storage": "connected"
    },
    "version": "1.0.0"
  }
}
```

---

## Rate Limiting

### Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| Public APIs | 100 requests | 1 minute |
| Search | 30 requests | 1 minute |
| Upload presign | 10 requests | 1 minute |
| Admin APIs | 200 requests | 1 minute |

### Rate Limit Headers

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1711447800
```

### Rate Limited Response

```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMITED",
    "message": "Too many requests. Please try again later.",
    "retryAfter": 45
  }
}
```

---

## API Route Implementations

### Example: Categories Route

```typescript
// src/app/api/categories/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { authOptions } from '@/lib/auth';
import { generateSlug } from '@/utils/slug';

// GET /api/categories
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeChildren = searchParams.get('includeChildren') === 'true';
    const activeOnly = searchParams.get('activeOnly') !== 'false';
    const depth = Math.min(parseInt(searchParams.get('depth') || '1'), 5);

    const buildInclude = (currentDepth: number): any => {
      if (currentDepth <= 0) return false;
      return {
        where: activeOnly ? { isActive: true } : undefined,
        orderBy: { order: 'asc' as const },
        include: {
          children: buildInclude(currentDepth - 1),
          _count: { select: { videos: true } },
        },
      };
    };

    const categories = await prisma.category.findMany({
      where: {
        parentId: null,
        ...(activeOnly && { isActive: true }),
      },
      orderBy: { order: 'asc' },
      include: {
        ...(includeChildren && { children: buildInclude(depth) }),
        _count: { select: { videos: true, children: true } },
      },
    });

    return NextResponse.json({
      success: true,
      data: categories,
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch categories' },
      },
      { status: 500 }
    );
  }
}

// POST /api/categories
const createCategorySchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  parentId: z.string().cuid().optional().nullable(),
  order: z.number().int().min(0).default(0),
});

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Admin access required' },
        },
        { status: 401 }
      );
    }

    // Parse and validate body
    const body = await request.json();
    const validation = createCategorySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request data',
            details: { errors: validation.error.flatten().fieldErrors },
          },
        },
        { status: 400 }
      );
    }

    const { name, description, parentId, order } = validation.data;

    // Verify parent exists if provided
    if (parentId) {
      const parent = await prisma.category.findUnique({
        where: { id: parentId },
      });
      if (!parent) {
        return NextResponse.json(
          {
            success: false,
            error: { code: 'NOT_FOUND', message: 'Parent category not found' },
          },
          { status: 404 }
        );
      }
    }

    // Generate unique slug
    let slug = generateSlug(name);
    let slugExists = await prisma.category.findUnique({ where: { slug } });
    let counter = 1;
    while (slugExists) {
      slug = `${generateSlug(name)}-${counter}`;
      slugExists = await prisma.category.findUnique({ where: { slug } });
      counter++;
    }

    // Create category
    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description,
        parentId,
        order,
      },
      include: {
        parent: { select: { id: true, name: true, slug: true } },
      },
    });

    return NextResponse.json(
      { success: true, data: category },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating category:', error);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Failed to create category' },
      },
      { status: 500 }
    );
  }
}
```

### Example: Videos Route

```typescript
// src/app/api/videos/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { authOptions } from '@/lib/auth';
import { generateSlug } from '@/utils/slug';

// GET /api/videos
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const status = searchParams.get('status') || 'READY';
    const categoryId = searchParams.get('categoryId');
    const includeSubcategories = searchParams.get('includeSubcategories') !== 'false';
    const cursor = searchParams.get('cursor');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);
    const orderBy = searchParams.get('orderBy') || 'publishedAt';
    const order = searchParams.get('order') || 'desc';

    // Build category filter
    let categoryFilter = {};
    if (categoryId) {
      if (includeSubcategories) {
        // Get all descendant category IDs
        const descendants = await prisma.$queryRaw<{ id: string }[]>`
          WITH RECURSIVE descendants AS (
            SELECT id FROM categories WHERE id = ${categoryId}
            UNION ALL
            SELECT c.id FROM categories c
            INNER JOIN descendants d ON c.parent_id = d.id
          )
          SELECT id FROM descendants;
        `;
        const categoryIds = descendants.map(d => d.id);
        categoryFilter = {
          categories: {
            some: { categoryId: { in: categoryIds } },
          },
        };
      } else {
        categoryFilter = {
          categories: {
            some: { categoryId },
          },
        };
      }
    }

    // Fetch videos
    const videos = await prisma.video.findMany({
      where: {
        status: status as any,
        ...(status === 'READY' && { publishedAt: { not: null } }),
        ...categoryFilter,
      },
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { [orderBy]: order },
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

    // Check if there are more results
    let hasMore = false;
    let nextCursor: string | undefined;
    if (videos.length > limit) {
      hasMore = true;
      videos.pop();
      nextCursor = videos[videos.length - 1]?.id;
    }

    // Transform response
    const transformedVideos = videos.map(video => ({
      ...video,
      categories: video.categories.map(vc => vc.category),
    }));

    return NextResponse.json({
      success: true,
      data: transformedVideos,
      meta: {
        limit,
        hasMore,
        nextCursor,
      },
    });
  } catch (error) {
    console.error('Error fetching videos:', error);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch videos' },
      },
      { status: 500 }
    );
  }
}

// POST /api/videos
const createVideoSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().max(2000).optional(),
  originalKey: z.string().min(1),
  originalFileName: z.string().min(1),
  fileSize: z.number().int().positive(),
  categoryIds: z.array(z.string().cuid()).min(1),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Admin access required' },
        },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = createVideoSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request data',
            details: { errors: validation.error.flatten().fieldErrors },
          },
        },
        { status: 400 }
      );
    }

    const { title, description, originalKey, originalFileName, fileSize, categoryIds } = validation.data;

    // Verify categories exist
    const categories = await prisma.category.findMany({
      where: { id: { in: categoryIds } },
    });
    if (categories.length !== categoryIds.length) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'NOT_FOUND', message: 'One or more categories not found' },
        },
        { status: 404 }
      );
    }

    // Generate unique slug
    let slug = generateSlug(title);
    let slugExists = await prisma.video.findUnique({ where: { slug } });
    let counter = 1;
    while (slugExists) {
      slug = `${generateSlug(title)}-${counter}`;
      slugExists = await prisma.video.findUnique({ where: { slug } });
      counter++;
    }

    // Create video with categories
    const video = await prisma.video.create({
      data: {
        title,
        slug,
        description,
        originalKey,
        originalFileName,
        fileSize: BigInt(fileSize),
        status: 'PENDING',
        createdById: session.user.id,
        categories: {
          create: categoryIds.map(categoryId => ({ categoryId })),
        },
      },
      include: {
        categories: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });

    // TODO: Trigger video processing job here
    // await triggerVideoProcessing(video.id);

    return NextResponse.json(
      {
        success: true,
        data: {
          ...video,
          fileSize: video.fileSize?.toString(),
          categories: video.categories.map(vc => vc.category),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating video:', error);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Failed to create video' },
      },
      { status: 500 }
    );
  }
}
```

---

## Validation Schemas

```typescript
// src/lib/validations/category.ts
import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be less than 100 characters'),
  description: z.string()
    .max(500, 'Description must be less than 500 characters')
    .optional(),
  parentId: z.string().cuid().optional().nullable(),
  order: z.number().int().min(0).default(0),
});

export const updateCategorySchema = createCategorySchema.partial();

export const reorderCategoriesSchema = z.object({
  parentId: z.string().cuid().nullable(),
  order: z.array(z.object({
    id: z.string().cuid(),
    order: z.number().int().min(0),
  })),
});

// src/lib/validations/video.ts
import { z } from 'zod';

export const createVideoSchema = z.object({
  title: z.string()
    .min(3, 'Title must be at least 3 characters')
    .max(200, 'Title must be less than 200 characters'),
  description: z.string()
    .max(2000, 'Description must be less than 2000 characters')
    .optional(),
  originalKey: z.string().min(1, 'Original key is required'),
  originalFileName: z.string().min(1, 'Original filename is required'),
  fileSize: z.number().int().positive('File size must be positive'),
  categoryIds: z.array(z.string().cuid())
    .min(1, 'At least one category is required'),
});

export const updateVideoSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: z.string().max(2000).optional().nullable(),
  categoryIds: z.array(z.string().cuid()).min(1).optional(),
});

// src/lib/validations/upload.ts
import { z } from 'zod';

const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB

export const presignRequestSchema = z.object({
  fileName: z.string().min(1, 'Filename is required'),
  contentType: z.enum(
    ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'],
    { errorMap: () => ({ message: 'Unsupported video format' }) }
  ),
  fileSize: z.number()
    .int()
    .positive('File size must be positive')
    .max(MAX_FILE_SIZE, `File size must be less than ${MAX_FILE_SIZE / 1024 / 1024}MB`),
});
```

---

*Continue to FRONTEND_ARCHITECTURE.md for UI/UX design...*
