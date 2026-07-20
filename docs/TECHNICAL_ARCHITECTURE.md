# Technical Architecture Document

## TheWorldIsSweetKindAndBeautifulPlace

A production-grade video platform for short, inspiring content.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Technology Stack Deep Dive](#technology-stack-deep-dive)
3. [Project Structure](#project-structure)
4. [Database Design](#database-design)
5. [API Design](#api-design)
6. [Authentication & Authorization](#authentication--authorization)
7. [Video Processing Pipeline](#video-processing-pipeline)
8. [Frontend Architecture](#frontend-architecture)
9. [State Management](#state-management)
10. [Performance Optimization](#performance-optimization)
11. [Security Best Practices](#security-best-practices)
12. [Error Handling Strategy](#error-handling-strategy)
13. [Testing Strategy](#testing-strategy)
14. [Deployment & DevOps](#deployment--devops)
15. [Monitoring & Observability](#monitoring--observability)

---

## Architecture Overview

### High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              INTERNET                                        │
└─────────────────────────────────┬───────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         CLOUDFLARE (DNS + CDN)                              │
│  - DNS resolution                                                            │
│  - DDoS protection                                                           │
│  - Edge caching for static assets                                            │
│  - SSL/TLS termination                                                       │
└─────────────────────────────────┬───────────────────────────────────────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │                           │
                    ▼                           ▼
┌───────────────────────────────┐   ┌───────────────────────────────┐
│         VERCEL                │   │      CLOUDFLARE R2            │
│   (Application Hosting)       │   │    (Video/Image Storage)      │
│                               │   │                               │
│  ┌─────────────────────────┐  │   │  - Video files (.ts segments) │
│  │      Next.js App        │  │   │  - HLS playlists (.m3u8)      │
│  │                         │  │   │  - Thumbnails (.jpg/.webp)    │
│  │  - Server Components    │  │   │  - Original uploads (backup)  │
│  │  - API Routes           │  │   │                               │
│  │  - Static Assets        │  │   │  Zero egress fees             │
│  │  - Edge Functions       │  │   │  Global CDN included          │
│  └─────────────────────────┘  │   └───────────────────────────────┘
│                               │
│  Serverless Functions:        │
│  - /api/videos                │
│  - /api/categories            │
│  - /api/upload                │
│  - /api/auth                  │
└───────────────────┬───────────┘
                    │
                    ▼
┌───────────────────────────────────────────────────────────────────┐
│                        DATABASE LAYER                              │
│                                                                    │
│  ┌─────────────────────────┐    ┌─────────────────────────┐       │
│  │   PostgreSQL (Neon)     │    │   Redis (Upstash)       │       │
│  │                         │    │   (Optional - Future)   │       │
│  │  - Categories           │    │                         │       │
│  │  - Videos metadata      │    │  - Session cache        │       │
│  │  - Users                │    │  - Rate limiting        │       │
│  │  - Video-Category links │    │  - Job queue (BullMQ)   │       │
│  │                         │    │                         │       │
│  │  Connection pooling     │    │  Serverless-friendly    │       │
│  │  via Prisma             │    │                         │       │
│  └─────────────────────────┘    └─────────────────────────┘       │
└───────────────────────────────────────────────────────────────────┘
                    │
                    ▼
┌───────────────────────────────────────────────────────────────────┐
│                   VIDEO PROCESSING WORKER                          │
│                                                                    │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │                    Railway / Render                          │  │
│  │                                                              │  │
│  │   Background Worker Process:                                 │  │
│  │   - Polls for new video processing jobs                      │  │
│  │   - Downloads original from R2                               │  │
│  │   - FFmpeg processing (compress, HLS, thumbnail)             │  │
│  │   - Uploads processed files to R2                            │  │
│  │   - Updates database status                                  │  │
│  │                                                              │  │
│  │   Always running, auto-restarts on failure                   │  │
│  └─────────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────────┘
```

### Request Flow Diagrams

#### Public User Viewing Video

```
User opens website
        │
        ▼
┌─────────────────────┐
│ Cloudflare DNS      │ → Resolves domain to Vercel
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ Vercel Edge         │ → Serves cached HTML if available
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ Next.js Server      │ → Server Component renders page
│ Component           │ → Fetches categories from DB
└─────────┬───────────┘ → Fetches videos from DB
          │
          ▼
┌─────────────────────┐
│ HTML Response       │ → Includes video thumbnails
│ to Browser          │ → Thumbnails load from R2 CDN
└─────────┬───────────┘
          │
          ▼
User clicks video thumbnail
          │
          ▼
┌─────────────────────┐
│ Video Modal Opens   │ → Video.js player initializes
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ Player requests     │ → GET /videos/{id}/master.m3u8
│ HLS playlist        │ → Served from R2 CDN (cached)
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ Player downloads    │ → GET /videos/{id}/segment_001.ts
│ video segments      │ → Segments served from R2 CDN
└─────────────────────┘ → Playback begins immediately
```

#### Admin Uploading Video

```
Admin logs in
        │
        ▼
┌─────────────────────┐
│ NextAuth.js         │ → Validates credentials
│ Authentication      │ → Creates session (JWT)
└─────────┬───────────┘
          │
          ▼
Admin navigates to upload page
          │
          ▼
┌─────────────────────┐
│ Upload Form         │ → Selects video file
│                     │ → Enters title, description
└─────────┬───────────┘ → Selects categories
          │
          ▼
┌─────────────────────┐
│ Client-side         │ → Validates file type/size
│ Validation          │ → Shows preview if possible
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ Request presigned   │ → POST /api/upload/presign
│ URL from API        │ → Returns R2 presigned URL
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ Direct upload to R2 │ → PUT to presigned URL
│ (bypasses server)   │ → Progress shown to admin
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ Confirm upload      │ → POST /api/videos
│ Create DB record    │ → Video status = "processing"
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ Background Worker   │ → Picks up processing job
│ processes video     │ → FFmpeg: compress, HLS, thumb
└─────────┬───────────┘ → Upload to R2, update DB
          │
          ▼
┌─────────────────────┐
│ Video ready         │ → Status = "ready"
│                     │ → Visible on public site
└─────────────────────┘
```

---

## Technology Stack Deep Dive

### Core Framework: Next.js 14 (App Router)

**Why Next.js?**
- Server Components for optimal performance
- Built-in API routes (no separate backend needed)
- Excellent TypeScript support
- Image optimization out of the box
- Edge runtime support
- Great developer experience

**Key Features We'll Use:**

| Feature | Purpose |
|---------|---------|
| App Router | File-based routing with layouts |
| Server Components | Fetch data on server, reduce JS bundle |
| Server Actions | Form handling without API routes |
| Route Handlers | RESTful API endpoints |
| Middleware | Auth checks, redirects |
| Image Component | Optimized thumbnail delivery |
| Metadata API | SEO optimization |

**Configuration:**

```typescript
// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.r2.cloudflarestorage.com',
      },
      {
        protocol: 'https',
        hostname: '*.r2.dev',
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '500mb', // For video uploads
    },
  },
  // Enable standalone output for Docker deployment
  output: 'standalone',
};

module.exports = nextConfig;
```

---

### Language: TypeScript

**Why TypeScript?**
- Catch errors at compile time
- Better IDE support (autocomplete, refactoring)
- Self-documenting code
- Easier maintenance as codebase grows
- Industry standard for professional projects

**Configuration:**

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "ES2022"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./src/*"],
      "@/components/*": ["./src/components/*"],
      "@/lib/*": ["./src/lib/*"],
      "@/types/*": ["./src/types/*"],
      "@/hooks/*": ["./src/hooks/*"],
      "@/utils/*": ["./src/utils/*"]
    },
    "baseUrl": "."
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

---

### Database: PostgreSQL with Prisma ORM

**Why PostgreSQL?**
- Robust, battle-tested relational database
- Excellent for hierarchical data (categories)
- Full-text search built-in
- JSON support for flexible fields
- Great tooling ecosystem

**Why Prisma?**
- Type-safe database queries
- Auto-generated TypeScript types
- Easy migrations
- Great developer experience
- Connection pooling for serverless

**Prisma Configuration:**

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_DATABASE_URL") // For migrations
}

// See DATABASE_SCHEMA.md for full schema
```

---

### Authentication: NextAuth.js (Auth.js)

**Why NextAuth.js?**
- Built for Next.js
- Multiple auth providers (credentials, OAuth)
- Session management
- CSRF protection
- TypeScript support

**Configuration:**

```typescript
// src/lib/auth.ts
import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/admin/login",
    error: "/admin/login",
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Invalid credentials");
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user || !user.hashedPassword) {
          throw new Error("Invalid credentials");
        }

        const isValid = await bcrypt.compare(
          credentials.password,
          user.hashedPassword
        );

        if (!isValid) {
          throw new Error("Invalid credentials");
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as string;
        session.user.id = token.id as string;
      }
      return session;
    },
  },
};
```

---

### Storage: Cloudflare R2

**Why R2?**
- S3-compatible API (easy migration)
- Zero egress fees (huge savings for video)
- Global CDN included
- Generous free tier (10GB storage, 10M requests)

**Configuration:**

```typescript
// src/lib/r2.ts
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID!;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID!;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY!;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME!;
const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL!;

export const r2Client = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

export async function getPresignedUploadUrl(
  key: string,
  contentType: string,
  expiresIn = 3600
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: R2_BUCKET_NAME,
    Key: key,
    ContentType: contentType,
  });

  return getSignedUrl(r2Client, command, { expiresIn });
}

export async function deleteObject(key: string): Promise<void> {
  const command = new DeleteObjectCommand({
    Bucket: R2_BUCKET_NAME,
    Key: key,
  });

  await r2Client.send(command);
}

export function getPublicUrl(key: string): string {
  return `${R2_PUBLIC_URL}/${key}`;
}
```

---

### Video Player: Video.js

**Why Video.js?**
- Industry standard
- HLS support via videojs-http-streaming
- Highly customizable
- Accessibility features
- Plugin ecosystem

**Dependencies:**

```json
{
  "video.js": "^8.5.2",
  "@videojs/http-streaming": "^3.5.0"
}
```

---

### Styling: Tailwind CSS

**Why Tailwind?**
- Utility-first (fast development)
- Consistent design system
- Small bundle size (purges unused CSS)
- Great for responsive design
- Easy dark mode support

**Configuration:**

```javascript
// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
          800: '#991b1b',
          900: '#7f1d1d',
        },
        // Custom colors for the brand
        brand: {
          kind: '#10b981',      // Green - kindness
          sweet: '#f59e0b',     // Amber - sweetness
          beautiful: '#3b82f6', // Blue - beauty
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Cal Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
    require('@tailwindcss/aspect-ratio'),
  ],
};
```

---

### Complete Dependencies List

```json
// package.json
{
  "name": "theworldissweetkindandbeautifulplace",
  "version": "1.0.0",
  "private": true,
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
    "test": "vitest",
    "test:coverage": "vitest --coverage",
    "test:e2e": "playwright test",
    "worker:dev": "tsx watch src/workers/video-processor.ts",
    "worker:start": "tsx src/workers/video-processor.ts"
  },
  "dependencies": {
    // Core Framework
    "next": "^14.1.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",

    // Database
    "@prisma/client": "^5.9.0",

    // Authentication
    "next-auth": "^4.24.5",
    "@auth/prisma-adapter": "^1.3.0",
    "bcryptjs": "^2.4.3",

    // Storage (Cloudflare R2)
    "@aws-sdk/client-s3": "^3.500.0",
    "@aws-sdk/s3-request-presigner": "^3.500.0",

    // Video Player
    "video.js": "^8.5.2",

    // UI Components
    "react-masonry-css": "^1.0.16",
    "@radix-ui/react-dialog": "^1.0.5",
    "@radix-ui/react-dropdown-menu": "^2.0.6",
    "@radix-ui/react-toast": "^1.1.5",
    "@radix-ui/react-tooltip": "^1.0.7",
    "@radix-ui/react-select": "^2.0.0",
    "@radix-ui/react-checkbox": "^1.0.4",
    "@radix-ui/react-label": "^2.0.2",
    "@radix-ui/react-slot": "^1.0.2",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.2.0",
    "lucide-react": "^0.321.0",

    // Forms & Validation
    "react-hook-form": "^7.50.0",
    "@hookform/resolvers": "^3.3.4",
    "zod": "^3.22.4",

    // Utilities
    "date-fns": "^3.3.0",
    "nanoid": "^5.0.4",
    "slugify": "^1.6.6",

    // Video Processing (Worker)
    "fluent-ffmpeg": "^2.1.2"
  },
  "devDependencies": {
    // TypeScript
    "typescript": "^5.3.3",
    "@types/node": "^20.11.0",
    "@types/react": "^18.2.48",
    "@types/react-dom": "^18.2.18",
    "@types/bcryptjs": "^2.4.6",
    "@types/fluent-ffmpeg": "^2.1.24",

    // Database
    "prisma": "^5.9.0",

    // Styling
    "tailwindcss": "^3.4.1",
    "postcss": "^8.4.33",
    "autoprefixer": "^10.4.17",
    "@tailwindcss/forms": "^0.5.7",
    "@tailwindcss/typography": "^0.5.10",
    "@tailwindcss/aspect-ratio": "^0.4.2",

    // Linting & Formatting
    "eslint": "^8.56.0",
    "eslint-config-next": "^14.1.0",
    "@typescript-eslint/eslint-plugin": "^6.20.0",
    "@typescript-eslint/parser": "^6.20.0",
    "prettier": "^3.2.4",
    "prettier-plugin-tailwindcss": "^0.5.11",

    // Testing
    "vitest": "^1.2.2",
    "@vitejs/plugin-react": "^4.2.1",
    "@testing-library/react": "^14.2.0",
    "@testing-library/jest-dom": "^6.4.0",
    "@playwright/test": "^1.41.0",

    // Development
    "tsx": "^4.7.0"
  },
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

---

## Project Structure

```
theworldissweetkindandbeautifulplace/
│
├── .github/                      # GitHub configuration
│   └── workflows/
│       ├── ci.yml               # Continuous Integration
│       └── deploy.yml           # Deployment workflow
│
├── docs/                         # Documentation
│   ├── TECHNICAL_ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   ├── API_DOCUMENTATION.md
│   └── DEPLOYMENT_GUIDE.md
│
├── prisma/                       # Database
│   ├── schema.prisma            # Database schema
│   ├── migrations/              # Migration files
│   └── seed.ts                  # Seed data
│
├── public/                       # Static assets
│   ├── fonts/
│   ├── images/
│   │   ├── logo.svg
│   │   ├── placeholder-video.jpg
│   │   └── og-image.jpg
│   └── favicon.ico
│
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── (public)/            # Public routes (no auth required)
│   │   │   ├── page.tsx         # Homepage
│   │   │   ├── layout.tsx       # Public layout
│   │   │   ├── category/
│   │   │   │   └── [slug]/
│   │   │   │       └── page.tsx # Category page
│   │   │   ├── search/
│   │   │   │   └── page.tsx     # Search results
│   │   │   └── video/
│   │   │       └── [id]/
│   │   │           └── page.tsx # Video detail (for SEO/sharing)
│   │   │
│   │   ├── (admin)/             # Admin routes (auth required)
│   │   │   ├── layout.tsx       # Admin layout with sidebar
│   │   │   ├── admin/
│   │   │   │   ├── page.tsx     # Dashboard
│   │   │   │   ├── categories/
│   │   │   │   │   ├── page.tsx # Category list
│   │   │   │   │   ├── new/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   └── [id]/
│   │   │   │   │       └── edit/
│   │   │   │   │           └── page.tsx
│   │   │   │   ├── videos/
│   │   │   │   │   ├── page.tsx # Video list
│   │   │   │   │   ├── upload/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   └── [id]/
│   │   │   │   │       └── edit/
│   │   │   │   │           └── page.tsx
│   │   │   │   └── settings/
│   │   │   │       └── page.tsx
│   │   │   └── login/
│   │   │       └── page.tsx     # Admin login
│   │   │
│   │   ├── api/                  # API Routes
│   │   │   ├── auth/
│   │   │   │   └── [...nextauth]/
│   │   │   │       └── route.ts
│   │   │   ├── categories/
│   │   │   │   ├── route.ts     # GET (list), POST (create)
│   │   │   │   ├── [id]/
│   │   │   │   │   └── route.ts # GET, PATCH, DELETE
│   │   │   │   └── tree/
│   │   │   │       └── route.ts # GET category tree
│   │   │   ├── videos/
│   │   │   │   ├── route.ts     # GET (list), POST (create)
│   │   │   │   ├── [id]/
│   │   │   │   │   ├── route.ts # GET, PATCH, DELETE
│   │   │   │   │   └── status/
│   │   │   │   │       └── route.ts # GET processing status
│   │   │   │   └── search/
│   │   │   │       └── route.ts # GET search results
│   │   │   ├── upload/
│   │   │   │   ├── presign/
│   │   │   │   │   └── route.ts # POST get presigned URL
│   │   │   │   └── complete/
│   │   │   │       └── route.ts # POST confirm upload
│   │   │   └── health/
│   │   │       └── route.ts     # Health check endpoint
│   │   │
│   │   ├── layout.tsx           # Root layout
│   │   ├── not-found.tsx        # 404 page
│   │   ├── error.tsx            # Error boundary
│   │   ├── loading.tsx          # Global loading
│   │   └── globals.css          # Global styles
│   │
│   ├── components/
│   │   ├── ui/                   # Base UI components (shadcn/ui style)
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── select.tsx
│   │   │   ├── checkbox.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── dropdown-menu.tsx
│   │   │   ├── toast.tsx
│   │   │   ├── tooltip.tsx
│   │   │   ├── skeleton.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── card.tsx
│   │   │   └── index.ts         # Barrel export
│   │   │
│   │   ├── layout/               # Layout components
│   │   │   ├── navbar.tsx
│   │   │   ├── footer.tsx
│   │   │   ├── category-bar.tsx
│   │   │   ├── sidebar.tsx      # Admin sidebar
│   │   │   ├── mobile-nav.tsx
│   │   │   └── search-dialog.tsx
│   │   │
│   │   ├── video/                # Video-related components
│   │   │   ├── video-card.tsx
│   │   │   ├── video-grid.tsx
│   │   │   ├── video-modal.tsx
│   │   │   ├── video-player.tsx
│   │   │   ├── video-skeleton.tsx
│   │   │   └── video-upload-form.tsx
│   │   │
│   │   ├── category/             # Category components
│   │   │   ├── category-chip.tsx
│   │   │   ├── category-tree.tsx
│   │   │   ├── category-select.tsx
│   │   │   └── category-breadcrumb.tsx
│   │   │
│   │   ├── admin/                # Admin-specific components
│   │   │   ├── dashboard-stats.tsx
│   │   │   ├── video-table.tsx
│   │   │   ├── category-table.tsx
│   │   │   ├── upload-progress.tsx
│   │   │   └── processing-status.tsx
│   │   │
│   │   └── shared/               # Shared components
│   │       ├── infinite-scroll.tsx
│   │       ├── empty-state.tsx
│   │       ├── error-boundary.tsx
│   │       ├── loading-spinner.tsx
│   │       └── confirm-dialog.tsx
│   │
│   ├── lib/                      # Core libraries & utilities
│   │   ├── db.ts                # Prisma client singleton
│   │   ├── auth.ts              # NextAuth configuration
│   │   ├── r2.ts                # Cloudflare R2 client
│   │   ├── ffmpeg.ts            # FFmpeg utilities
│   │   ├── utils.ts             # General utilities
│   │   └── validations/         # Zod schemas
│   │       ├── video.ts
│   │       ├── category.ts
│   │       └── auth.ts
│   │
│   ├── hooks/                    # Custom React hooks
│   │   ├── use-videos.ts        # Video data fetching
│   │   ├── use-categories.ts    # Category data fetching
│   │   ├── use-infinite-scroll.ts
│   │   ├── use-video-upload.ts
│   │   ├── use-debounce.ts
│   │   ├── use-media-query.ts
│   │   └── use-local-storage.ts
│   │
│   ├── types/                    # TypeScript types
│   │   ├── index.ts             # Barrel export
│   │   ├── video.ts
│   │   ├── category.ts
│   │   ├── user.ts
│   │   ├── api.ts               # API response types
│   │   └── next-auth.d.ts       # NextAuth type extensions
│   │
│   ├── utils/                    # Utility functions
│   │   ├── format.ts            # Formatting (dates, numbers)
│   │   ├── slug.ts              # Slug generation
│   │   ├── video.ts             # Video-related utils
│   │   └── constants.ts         # App constants
│   │
│   ├── workers/                  # Background workers
│   │   ├── video-processor.ts   # Main video processing worker
│   │   └── utils/
│   │       ├── ffmpeg-commands.ts
│   │       └── file-utils.ts
│   │
│   └── middleware.ts            # Next.js middleware (auth, etc.)
│
├── tests/                        # Test files
│   ├── unit/
│   │   ├── utils/
│   │   └── components/
│   ├── integration/
│   │   └── api/
│   └── e2e/
│       └── flows/
│
├── .env.example                  # Environment variables template
├── .env.local                    # Local environment (git ignored)
├── .eslintrc.json
├── .prettierrc
├── .gitignore
├── docker-compose.yml           # Local development (PostgreSQL)
├── Dockerfile                   # For worker deployment
├── next.config.js
├── tailwind.config.js
├── tsconfig.json
├── vitest.config.ts
├── playwright.config.ts
├── package.json
└── README.md
```

### File Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Components | kebab-case | `video-card.tsx` |
| Hooks | camelCase with `use` prefix | `use-videos.ts` |
| Utilities | kebab-case | `format.ts` |
| Types | kebab-case | `video.ts` |
| API Routes | kebab-case folders | `api/videos/route.ts` |
| Pages | kebab-case folders | `category/[slug]/page.tsx` |

### Import Aliases

```typescript
// Instead of:
import { Button } from '../../../components/ui/button';

// Use:
import { Button } from '@/components/ui/button';
```

---

*Continue to DATABASE_SCHEMA.md for complete database design...*
