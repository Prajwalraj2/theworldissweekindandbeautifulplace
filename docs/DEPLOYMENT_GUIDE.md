# Deployment & DevOps Guide

## Overview

This document covers deployment, CI/CD, infrastructure setup, and operational procedures for TheWorldIsSweetKindAndBeautifulPlace platform.

---

## Table of Contents

1. [Environment Setup](#environment-setup)
2. [Local Development](#local-development)
3. [Infrastructure Overview](#infrastructure-overview)
4. [Deployment Pipeline](#deployment-pipeline)
5. [Database Management](#database-management)
6. [Video Processing Worker](#video-processing-worker)
7. [Monitoring & Alerts](#monitoring--alerts)
8. [Backup & Recovery](#backup--recovery)
9. [Scaling Considerations](#scaling-considerations)

---

## Environment Setup

### Environment Variables

```bash
# .env.example

# ============================================
# Application
# ============================================
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000

# ============================================
# Database (PostgreSQL)
# ============================================
# Pooled connection (for application)
DATABASE_URL="postgresql://user:password@host:5432/dbname?sslmode=require&pgbouncer=true"
# Direct connection (for migrations)
DIRECT_DATABASE_URL="postgresql://user:password@host:5432/dbname?sslmode=require"

# ============================================
# Authentication (NextAuth.js)
# ============================================
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-min-32-chars-long

# ============================================
# Cloudflare R2 Storage
# ============================================
R2_ACCOUNT_ID=your-account-id
R2_ACCESS_KEY_ID=your-access-key
R2_SECRET_ACCESS_KEY=your-secret-key
R2_BUCKET_NAME=your-bucket-name
R2_PUBLIC_URL=https://your-bucket.r2.dev

# ============================================
# Video Processing (Worker)
# ============================================
WORKER_TEMP_DIR=/tmp/video-processing
FFMPEG_PATH=/usr/bin/ffmpeg

# ============================================
# Optional: Redis (for queues/caching)
# ============================================
# REDIS_URL=redis://localhost:6379

# ============================================
# Optional: Error Tracking
# ============================================
# SENTRY_DSN=https://xxx@sentry.io/xxx

# ============================================
# Optional: Analytics
# ============================================
# NEXT_PUBLIC_ANALYTICS_ID=xxx
```

### Environment Validation

```typescript
// src/lib/env.ts
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  
  // Database
  DATABASE_URL: z.string().url(),
  DIRECT_DATABASE_URL: z.string().url().optional(),
  
  // Auth
  NEXTAUTH_URL: z.string().url(),
  NEXTAUTH_SECRET: z.string().min(32),
  
  // R2
  R2_ACCOUNT_ID: z.string().min(1),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
  R2_BUCKET_NAME: z.string().min(1),
  R2_PUBLIC_URL: z.string().url(),
});

export type Env = z.infer<typeof envSchema>;

function validateEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  
  if (!parsed.success) {
    console.error('❌ Invalid environment variables:');
    console.error(parsed.error.flatten().fieldErrors);
    throw new Error('Invalid environment variables');
  }
  
  return parsed.data;
}

export const env = validateEnv();
```

---

## Local Development

### Prerequisites

- Node.js 18+ (LTS recommended)
- Docker & Docker Compose
- FFmpeg (for video processing)
- Git

### Initial Setup

```bash
# 1. Clone repository
git clone https://github.com/your-org/theworldissweetkindandbeautifulplace.git
cd theworldissweetkindandbeautifulplace

# 2. Install dependencies
npm install

# 3. Copy environment file
cp .env.example .env.local

# 4. Start PostgreSQL with Docker
docker-compose up -d postgres

# 5. Run database migrations
npm run db:migrate

# 6. Seed database (optional)
npm run db:seed

# 7. Start development server
npm run dev
```

### Docker Compose for Local Development

```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: skb-postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: skb_dev
    ports:
      - '5432:5432'
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U postgres']
      interval: 5s
      timeout: 5s
      retries: 5

  # Optional: Redis for queues
  redis:
    image: redis:7-alpine
    container_name: skb-redis
    restart: unless-stopped
    ports:
      - '6379:6379'
    volumes:
      - redis_data:/data

  # Optional: MinIO for local S3-compatible storage
  minio:
    image: minio/minio
    container_name: skb-minio
    restart: unless-stopped
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin
    ports:
      - '9000:9000'
      - '9001:9001'
    volumes:
      - minio_data:/data
    command: server /data --console-address ":9001"

volumes:
  postgres_data:
  redis_data:
  minio_data:
```

### Development Scripts

```json
// package.json scripts
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "lint:fix": "next lint --fix",
    "type-check": "tsc --noEmit",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    
    "db:generate": "prisma generate",
    "db:push": "prisma db push",
    "db:migrate": "prisma migrate dev",
    "db:migrate:prod": "prisma migrate deploy",
    "db:studio": "prisma studio",
    "db:seed": "prisma db seed",
    "db:reset": "prisma migrate reset",
    
    "test": "vitest",
    "test:coverage": "vitest --coverage",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui",
    
    "worker:dev": "tsx watch src/workers/video-processor.ts",
    "worker:start": "tsx src/workers/video-processor.ts",
    
    "docker:up": "docker-compose up -d",
    "docker:down": "docker-compose down",
    "docker:logs": "docker-compose logs -f"
  }
}
```

---

## Infrastructure Overview

### Production Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLOUDFLARE                                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                          │
│  │    DNS      │  │    CDN      │  │   R2        │                          │
│  │             │  │   (Cache)   │  │  (Storage)  │                          │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘                          │
└─────────┼────────────────┼────────────────┼─────────────────────────────────┘
          │                │                │
          ▼                ▼                │
┌─────────────────────────────────────────────────────────────────────────────┐
│                              VERCEL                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                        Next.js Application                           │    │
│  │                                                                      │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │    │
│  │  │   Pages      │  │  API Routes  │  │  Middleware  │               │    │
│  │  │  (SSR/SSG)   │  │  (Serverless)│  │  (Edge)      │               │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘               │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              NEON                                            │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                     PostgreSQL (Serverless)                          │    │
│  │                                                                      │    │
│  │  - Auto-scaling                                                      │    │
│  │  - Connection pooling (PgBouncer)                                    │    │
│  │  - Branching for dev/preview                                         │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                           RAILWAY (Worker)                                   │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                    Video Processing Worker                           │    │
│  │                                                                      │    │
│  │  - Always running                                                    │    │
│  │  - Polls for jobs                                                    │    │
│  │  - FFmpeg processing                                                 │    │
│  │  - Uploads to R2                                                     │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Service Accounts & Access

| Service | Purpose | Access Level |
|---------|---------|--------------|
| Vercel | App hosting | Team admin |
| Neon | Database | Database admin |
| Cloudflare | DNS, CDN, R2 | Account admin |
| Railway | Worker hosting | Project admin |
| GitHub | Source code | Repository admin |

---

## Deployment Pipeline

### GitHub Actions CI/CD

```yaml
# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

env:
  NODE_VERSION: '18'

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run linter
        run: npm run lint
      
      - name: Type check
        run: npm run type-check
      
      - name: Format check
        run: npm run format:check

  test:
    runs-on: ubuntu-latest
    needs: lint
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run unit tests
        run: npm run test -- --coverage
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          files: ./coverage/lcov.info

  build:
    runs-on: ubuntu-latest
    needs: test
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Build application
        run: npm run build
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
          NEXTAUTH_SECRET: ${{ secrets.NEXTAUTH_SECRET }}
          # Add other required env vars

  e2e:
    runs-on: ubuntu-latest
    needs: build
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Install Playwright browsers
        run: npx playwright install --with-deps
      
      - name: Run E2E tests
        run: npm run test:e2e
      
      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: playwright-report
          path: playwright-report/
```

### Vercel Deployment

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
```

### Database Migrations in CI

```yaml
# .github/workflows/migrate.yml
name: Database Migration

on:
  push:
    branches: [main]
    paths:
      - 'prisma/migrations/**'

jobs:
  migrate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run migrations
        run: npm run db:migrate:prod
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
```

---

## Database Management

### Neon Setup

1. Create account at [neon.tech](https://neon.tech)
2. Create new project
3. Copy connection strings:
   - Pooled connection (for app): `DATABASE_URL`
   - Direct connection (for migrations): `DIRECT_DATABASE_URL`

### Migration Workflow

```bash
# Development: Create new migration
npm run db:migrate -- --name add_video_views

# Production: Apply migrations
npm run db:migrate:prod

# Emergency: Push schema without migration (use carefully)
npm run db:push
```

### Database Branching (Neon Feature)

```bash
# Create branch for feature development
neon branches create --name feature-xyz

# Use branch connection string in .env.local
DATABASE_URL="postgresql://...@feature-xyz.neon.tech/..."

# Delete branch when done
neon branches delete feature-xyz
```

### Backup Strategy

Neon provides:
- Point-in-time recovery (7 days on free tier)
- Automatic daily backups
- Branch snapshots

For additional safety:
```bash
# Manual backup
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d).sql

# Restore
psql $DATABASE_URL < backup_20240326.sql
```

---

## Video Processing Worker

### Worker Architecture

```typescript
// src/workers/video-processor.ts
import { prisma } from '@/lib/db';
import { r2Client, getPublicUrl } from '@/lib/r2';
import { processVideo } from './utils/ffmpeg-commands';
import { downloadFile, uploadFile, cleanupTempFiles } from './utils/file-utils';

const POLL_INTERVAL = 5000; // 5 seconds
const MAX_RETRIES = 3;

async function processNextVideo() {
  // Find next pending video
  const video = await prisma.video.findFirst({
    where: { status: 'PENDING' },
    orderBy: { createdAt: 'asc' },
  });

  if (!video) {
    return false; // No work to do
  }

  console.log(`Processing video: ${video.id}`);

  try {
    // Update status
    await prisma.video.update({
      where: { id: video.id },
      data: { status: 'PROCESSING' },
    });

    // Download original from R2
    const localPath = await downloadFile(video.originalKey!);

    // Process with FFmpeg
    const result = await processVideo(localPath, video.id);

    // Upload processed files to R2
    await uploadFile(result.hlsPath, `videos/${video.id}/master.m3u8`);
    await uploadFile(result.thumbnailPath, `videos/${video.id}/thumbnail.jpg`);
    
    // Upload segments
    for (const segment of result.segments) {
      await uploadFile(segment.path, `videos/${video.id}/${segment.name}`);
    }

    // Update database
    await prisma.video.update({
      where: { id: video.id },
      data: {
        status: 'READY',
        videoUrl: getPublicUrl(`videos/${video.id}/master.m3u8`),
        thumbnailUrl: getPublicUrl(`videos/${video.id}/thumbnail.jpg`),
        duration: result.duration,
        processedKey: `videos/${video.id}`,
      },
    });

    console.log(`Video processed successfully: ${video.id}`);

    // Cleanup temp files
    await cleanupTempFiles(localPath, result);

    return true;
  } catch (error) {
    console.error(`Error processing video ${video.id}:`, error);

    // Update with error
    await prisma.video.update({
      where: { id: video.id },
      data: {
        status: 'FAILED',
        processingError: error instanceof Error ? error.message : 'Unknown error',
      },
    });

    return true; // Still processed (failed)
  }
}

async function main() {
  console.log('Video processing worker started');

  while (true) {
    try {
      const processed = await processNextVideo();
      
      if (!processed) {
        // No work, wait before polling again
        await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL));
      }
    } catch (error) {
      console.error('Worker error:', error);
      await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL));
    }
  }
}

main().catch(console.error);
```

### Worker Dockerfile

```dockerfile
# Dockerfile.worker
FROM node:18-alpine

# Install FFmpeg
RUN apk add --no-cache ffmpeg

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm ci --only=production

# Generate Prisma client
RUN npx prisma generate

# Copy worker code
COPY src/workers ./src/workers
COPY src/lib ./src/lib

# Start worker
CMD ["npx", "tsx", "src/workers/video-processor.ts"]
```

### Railway Deployment

```yaml
# railway.toml
[build]
builder = "dockerfile"
dockerfilePath = "Dockerfile.worker"

[deploy]
restartPolicyType = "always"
restartPolicyMaxRetries = 10

[healthcheck]
path = "/health"
timeout = 30
interval = 60
```

---

## Monitoring & Alerts

### Health Check Endpoint

```typescript
// src/app/api/health/route.ts
import { prisma } from '@/lib/db';
import { r2Client } from '@/lib/r2';
import { HeadBucketCommand } from '@aws-sdk/client-s3';

export async function GET() {
  const checks = {
    database: false,
    storage: false,
  };

  // Check database
  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = true;
  } catch (error) {
    console.error('Database health check failed:', error);
  }

  // Check R2
  try {
    await r2Client.send(new HeadBucketCommand({
      Bucket: process.env.R2_BUCKET_NAME,
    }));
    checks.storage = true;
  } catch (error) {
    console.error('Storage health check failed:', error);
  }

  const healthy = Object.values(checks).every(Boolean);

  return Response.json(
    {
      status: healthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      checks,
    },
    { status: healthy ? 200 : 503 }
  );
}
```

### Uptime Monitoring

Use services like:
- **Better Uptime** (free tier available)
- **UptimeRobot** (free tier available)
- **Checkly** (more advanced)

Configure to check:
- `https://yourdomain.com/api/health` every 1 minute
- Alert via email/Slack on failure

### Error Tracking (Sentry)

```typescript
// sentry.client.config.ts
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1, // 10% of transactions
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});

// sentry.server.config.ts
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  tracesSampleRate: 0.1,
});
```

### Logging (Axiom/Logtail)

```typescript
// src/lib/logger.ts
import { Logger } from 'next-axiom';

export const logger = new Logger();

// Usage
logger.info('Video uploaded', { videoId, fileSize });
logger.error('Processing failed', { videoId, error: error.message });
```

---

## Backup & Recovery

### Database Backups

**Automated (Neon):**
- Point-in-time recovery: 7 days
- Automatic daily snapshots

**Manual:**
```bash
# Create backup
pg_dump $DATABASE_URL --format=custom > backup.dump

# Restore
pg_restore --dbname=$DATABASE_URL backup.dump
```

### Storage Backups (R2)

R2 doesn't have built-in backup. Options:

1. **Cross-region replication** (Enterprise)
2. **Periodic sync to another bucket:**
```bash
# Using rclone
rclone sync r2:source-bucket r2:backup-bucket
```

### Disaster Recovery Plan

1. **Database failure:**
   - Neon: Use point-in-time recovery
   - Restore from latest backup

2. **Storage failure:**
   - R2 has 99.999999999% durability
   - Keep original uploads as backup

3. **Application failure:**
   - Vercel: Automatic rollback to previous deployment
   - Manual: `vercel rollback`

---

## Scaling Considerations

### Current Architecture Limits

| Component | Limit | Scaling Path |
|-----------|-------|--------------|
| Vercel | 100GB bandwidth/month (free) | Upgrade plan |
| Neon | 3GB storage (free) | Upgrade plan |
| R2 | 10GB storage (free) | Pay as you go |
| Worker | 1 instance | Add more workers |

### Scaling Strategies

**Database:**
- Neon auto-scales compute
- Add read replicas for heavy read loads
- Implement caching (Redis) for hot data

**Storage:**
- R2 scales automatically
- Use CDN caching effectively

**Application:**
- Vercel scales automatically
- Optimize for edge where possible

**Video Processing:**
- Add more worker instances
- Use queue (BullMQ) for job distribution
- Consider managed service (Mux) at scale

### Cost Optimization

1. **Optimize images:** Use Next.js Image, WebP format
2. **Cache aggressively:** Set proper cache headers
3. **Lazy load:** Don't load videos until needed
4. **Compress videos:** Balance quality vs size
5. **Monitor usage:** Set up billing alerts

---

*This guide should be updated as infrastructure evolves.*
