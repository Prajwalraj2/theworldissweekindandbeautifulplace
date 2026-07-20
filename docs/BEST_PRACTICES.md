# Best Practices & Professional Standards

## Overview

This document outlines the professional best practices, coding standards, and industry patterns we follow for TheWorldIsSweetKindAndBeautifulPlace platform.

---

## Table of Contents

1. [Code Organization](#code-organization)
2. [TypeScript Best Practices](#typescript-best-practices)
3. [React/Next.js Patterns](#reactnextjs-patterns)
4. [Error Handling](#error-handling)
5. [Security Best Practices](#security-best-practices)
6. [Testing Strategy](#testing-strategy)
7. [Git Workflow](#git-workflow)
8. [Code Review Guidelines](#code-review-guidelines)
9. [Documentation Standards](#documentation-standards)
10. [Monitoring & Logging](#monitoring--logging)

---

## Code Organization

### File Structure Principles

1. **Colocation**: Keep related files together
2. **Feature-based**: Organize by feature, not file type
3. **Flat when possible**: Avoid deep nesting
4. **Consistent naming**: Follow conventions strictly

### Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Files (components) | kebab-case | `video-card.tsx` |
| Files (utilities) | kebab-case | `format-date.ts` |
| Components | PascalCase | `VideoCard` |
| Functions | camelCase | `formatDate` |
| Constants | SCREAMING_SNAKE | `MAX_FILE_SIZE` |
| Types/Interfaces | PascalCase | `VideoProps` |
| CSS classes | kebab-case | `video-card-title` |
| Database tables | snake_case | `video_categories` |
| API routes | kebab-case | `/api/videos/upload-status` |

### Import Order

```typescript
// 1. React/Next.js imports
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

// 2. Third-party libraries
import { z } from 'zod';
import { format } from 'date-fns';

// 3. Internal aliases (@/)
import { Button } from '@/components/ui/button';
import { prisma } from '@/lib/db';

// 4. Relative imports
import { VideoCard } from './video-card';

// 5. Types (always last)
import type { Video, Category } from '@/types';
```

### Barrel Exports

```typescript
// src/components/ui/index.ts
export { Button } from './button';
export { Input } from './input';
export { Dialog } from './dialog';
// ...

// Usage
import { Button, Input, Dialog } from '@/components/ui';
```

---

## TypeScript Best Practices

### Strict Type Checking

```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedIndexedAccess": true
  }
}
```

### Type Definitions

```typescript
// ❌ Bad: Using 'any'
function processData(data: any) {
  return data.value;
}

// ✅ Good: Explicit types
interface DataInput {
  value: string;
  count: number;
}

function processData(data: DataInput): string {
  return data.value;
}
```

### Discriminated Unions

```typescript
// ✅ Good: Type-safe state handling
type VideoState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: Video[] }
  | { status: 'error'; error: Error };

function VideoList({ state }: { state: VideoState }) {
  switch (state.status) {
    case 'idle':
      return null;
    case 'loading':
      return <Spinner />;
    case 'success':
      return <Grid videos={state.data} />;
    case 'error':
      return <Error message={state.error.message} />;
  }
}
```

### Utility Types

```typescript
// Pick specific fields
type VideoPreview = Pick<Video, 'id' | 'title' | 'thumbnailUrl'>;

// Make all fields optional
type PartialVideo = Partial<Video>;

// Make all fields required
type RequiredVideo = Required<Video>;

// Omit specific fields
type VideoWithoutId = Omit<Video, 'id'>;

// Record type for objects
type VideoById = Record<string, Video>;
```

### Zod for Runtime Validation

```typescript
import { z } from 'zod';

// Define schema
const videoSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().max(2000).optional(),
  categoryIds: z.array(z.string().cuid()).min(1),
});

// Infer TypeScript type from schema
type VideoInput = z.infer<typeof videoSchema>;

// Validate at runtime
function createVideo(input: unknown): VideoInput {
  return videoSchema.parse(input); // Throws if invalid
}

// Safe validation (doesn't throw)
function validateVideo(input: unknown) {
  const result = videoSchema.safeParse(input);
  if (result.success) {
    return { data: result.data, error: null };
  }
  return { data: null, error: result.error };
}
```

---

## React/Next.js Patterns

### Server vs Client Components

```typescript
// ✅ Server Component (default) - for data fetching
// src/app/page.tsx
import { prisma } from '@/lib/db';

export default async function Page() {
  const videos = await prisma.video.findMany();
  return <VideoList videos={videos} />;
}

// ✅ Client Component - for interactivity
// src/components/video/video-card.tsx
'use client';

import { useState } from 'react';

export function VideoCard({ video }: Props) {
  const [isHovered, setIsHovered] = useState(false);
  // ...
}
```

### Component Composition

```typescript
// ✅ Good: Composable components
<Card>
  <Card.Header>
    <Card.Title>Video Title</Card.Title>
  </Card.Header>
  <Card.Content>
    <VideoPlayer src={video.url} />
  </Card.Content>
  <Card.Footer>
    <Button>Share</Button>
  </Card.Footer>
</Card>

// Implementation
function Card({ children, className }: Props) {
  return <div className={cn('rounded-lg border', className)}>{children}</div>;
}

Card.Header = function CardHeader({ children }: Props) {
  return <div className="p-4 border-b">{children}</div>;
};

Card.Title = function CardTitle({ children }: Props) {
  return <h3 className="text-lg font-semibold">{children}</h3>;
};
// ...
```

### Custom Hooks

```typescript
// ✅ Good: Extract reusable logic
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

// Usage
function SearchInput() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    if (debouncedQuery) {
      searchVideos(debouncedQuery);
    }
  }, [debouncedQuery]);
}
```

### Error Boundaries

```typescript
// src/components/shared/error-boundary.tsx
'use client';

import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    // Log to error tracking service
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="p-4 text-center">
          <h2>Something went wrong</h2>
          <button onClick={() => this.setState({ hasError: false })}>
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
```

---

## Error Handling

### API Error Handling

```typescript
// src/lib/api-error.ts
export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 500,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static badRequest(message: string, details?: Record<string, unknown>) {
    return new ApiError('BAD_REQUEST', message, 400, details);
  }

  static unauthorized(message = 'Unauthorized') {
    return new ApiError('UNAUTHORIZED', message, 401);
  }

  static forbidden(message = 'Forbidden') {
    return new ApiError('FORBIDDEN', message, 403);
  }

  static notFound(message = 'Not found') {
    return new ApiError('NOT_FOUND', message, 404);
  }

  static internal(message = 'Internal server error') {
    return new ApiError('INTERNAL_ERROR', message, 500);
  }

  toJSON() {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        ...(this.details && { details: this.details }),
      },
    };
  }
}

// Usage in API routes
export async function GET(request: Request) {
  try {
    const video = await prisma.video.findUnique({ where: { id } });
    
    if (!video) {
      throw ApiError.notFound('Video not found');
    }
    
    return Response.json({ success: true, data: video });
  } catch (error) {
    if (error instanceof ApiError) {
      return Response.json(error.toJSON(), { status: error.statusCode });
    }
    
    console.error('Unexpected error:', error);
    return Response.json(
      ApiError.internal().toJSON(),
      { status: 500 }
    );
  }
}
```

### Client-Side Error Handling

```typescript
// src/lib/fetch-api.ts
export async function fetchApi<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error?.message || 'Request failed');
  }

  return data.data;
}

// Usage
try {
  const videos = await fetchApi<Video[]>('/api/videos');
} catch (error) {
  // Handle error
  toast.error(error.message);
}
```

### Graceful Degradation

```typescript
// Show fallback content on error
function VideoGrid({ videos }: Props) {
  if (!videos || videos.length === 0) {
    return (
      <EmptyState
        icon={<VideoIcon />}
        title="No videos yet"
        description="Check back later for new content"
      />
    );
  }

  return (
    <div className="grid grid-cols-4 gap-4">
      {videos.map(video => (
        <VideoCard key={video.id} video={video} />
      ))}
    </div>
  );
}
```

---

## Security Best Practices

### Input Validation

```typescript
// Always validate on server side
import { z } from 'zod';

const schema = z.object({
  title: z.string()
    .min(1)
    .max(200)
    .transform(s => s.trim()), // Sanitize
  description: z.string()
    .max(2000)
    .optional()
    .transform(s => s?.trim()),
});

export async function POST(request: Request) {
  const body = await request.json();
  const validated = schema.parse(body); // Throws on invalid
  // Use validated data...
}
```

### Authentication Checks

```typescript
// src/lib/auth-guard.ts
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ApiError } from '@/lib/api-error';

export async function requireAuth() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    throw ApiError.unauthorized();
  }
  
  return session;
}

export async function requireAdmin() {
  const session = await requireAuth();
  
  if (session.user.role !== 'ADMIN') {
    throw ApiError.forbidden('Admin access required');
  }
  
  return session;
}

// Usage
export async function POST(request: Request) {
  const session = await requireAdmin();
  // Only admins reach here
}
```

### SQL Injection Prevention

```typescript
// ✅ Good: Prisma handles parameterization
const video = await prisma.video.findFirst({
  where: { title: userInput }, // Safe
});

// ✅ Good: Raw query with parameters
const results = await prisma.$queryRaw`
  SELECT * FROM videos WHERE title = ${userInput}
`; // Safe - parameterized

// ❌ Bad: String interpolation in raw SQL
const results = await prisma.$queryRawUnsafe(
  `SELECT * FROM videos WHERE title = '${userInput}'`
); // DANGEROUS!
```

### XSS Prevention

```typescript
// React automatically escapes content
<div>{userContent}</div> // Safe

// ❌ Dangerous: dangerouslySetInnerHTML
<div dangerouslySetInnerHTML={{ __html: userContent }} /> // Avoid!

// If you must render HTML, sanitize first
import DOMPurify from 'dompurify';

const sanitized = DOMPurify.sanitize(userContent);
<div dangerouslySetInnerHTML={{ __html: sanitized }} />
```

### CSRF Protection

```typescript
// NextAuth.js includes CSRF protection by default
// For custom forms, use tokens

// Server: Generate token
import { randomBytes } from 'crypto';
const csrfToken = randomBytes(32).toString('hex');

// Client: Include in requests
<form>
  <input type="hidden" name="csrfToken" value={csrfToken} />
</form>

// Server: Validate token
if (body.csrfToken !== session.csrfToken) {
  throw ApiError.forbidden('Invalid CSRF token');
}
```

### Rate Limiting

```typescript
// src/lib/rate-limit.ts
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '10 s'),
  analytics: true,
});

export async function checkRateLimit(identifier: string) {
  const { success, limit, remaining, reset } = await ratelimit.limit(identifier);
  
  if (!success) {
    throw ApiError.tooManyRequests('Rate limit exceeded', {
      limit,
      remaining,
      reset,
    });
  }
  
  return { limit, remaining, reset };
}

// Usage in API route
export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for') || 'anonymous';
  await checkRateLimit(ip);
  // Process request...
}
```

### Environment Variables

```typescript
// src/lib/env.ts
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  NEXTAUTH_SECRET: z.string().min(32),
  NEXTAUTH_URL: z.string().url(),
  R2_ACCOUNT_ID: z.string(),
  R2_ACCESS_KEY_ID: z.string(),
  R2_SECRET_ACCESS_KEY: z.string(),
  R2_BUCKET_NAME: z.string(),
});

// Validate at startup
export const env = envSchema.parse(process.env);

// Never expose secrets to client
// Only NEXT_PUBLIC_* vars are available in browser
```

---

## Testing Strategy

### Unit Tests

```typescript
// src/utils/__tests__/format.test.ts
import { describe, it, expect } from 'vitest';
import { formatDuration, formatFileSize } from '../format';

describe('formatDuration', () => {
  it('formats seconds to mm:ss', () => {
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(3661)).toBe('1:01:01');
  });

  it('handles zero', () => {
    expect(formatDuration(0)).toBe('0:00');
  });

  it('handles null/undefined', () => {
    expect(formatDuration(null)).toBe('--:--');
    expect(formatDuration(undefined)).toBe('--:--');
  });
});

describe('formatFileSize', () => {
  it('formats bytes to human readable', () => {
    expect(formatFileSize(1024)).toBe('1 KB');
    expect(formatFileSize(1048576)).toBe('1 MB');
    expect(formatFileSize(1073741824)).toBe('1 GB');
  });
});
```

### Component Tests

```typescript
// src/components/video/__tests__/video-card.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { VideoCard } from '../video-card';

const mockVideo = {
  id: '1',
  title: 'Test Video',
  slug: 'test-video',
  thumbnailUrl: '/test.jpg',
  duration: 120,
  categories: [{ id: '1', name: 'Test', slug: 'test' }],
};

describe('VideoCard', () => {
  it('renders video title', () => {
    render(<VideoCard video={mockVideo} />);
    expect(screen.getByText('Test Video')).toBeInTheDocument();
  });

  it('displays duration badge', () => {
    render(<VideoCard video={mockVideo} />);
    expect(screen.getByText('2:00')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const onClick = vi.fn();
    render(<VideoCard video={mockVideo} onClick={onClick} />);
    
    fireEvent.click(screen.getByRole('article'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('shows category badges', () => {
    render(<VideoCard video={mockVideo} />);
    expect(screen.getByText('Test')).toBeInTheDocument();
  });
});
```

### API Tests

```typescript
// src/app/api/videos/__tests__/route.test.ts
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GET, POST } from '../route';
import { prisma } from '@/lib/db';

vi.mock('@/lib/db');
vi.mock('next-auth', () => ({
  getServerSession: vi.fn(),
}));

describe('GET /api/videos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns videos with pagination', async () => {
    const mockVideos = [
      { id: '1', title: 'Video 1' },
      { id: '2', title: 'Video 2' },
    ];

    vi.mocked(prisma.video.findMany).mockResolvedValue(mockVideos);

    const request = new Request('http://localhost/api/videos?limit=10');
    const response = await GET(request);
    const data = await response.json();

    expect(data.success).toBe(true);
    expect(data.data).toHaveLength(2);
  });
});

describe('POST /api/videos', () => {
  it('requires authentication', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);

    const request = new Request('http://localhost/api/videos', {
      method: 'POST',
      body: JSON.stringify({ title: 'Test' }),
    });

    const response = await POST(request);
    expect(response.status).toBe(401);
  });
});
```

### E2E Tests

```typescript
// tests/e2e/video-flow.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Video viewing flow', () => {
  test('user can browse and watch videos', async ({ page }) => {
    // Navigate to homepage
    await page.goto('/');

    // Wait for videos to load
    await expect(page.locator('[data-testid="video-grid"]')).toBeVisible();

    // Click on first video
    await page.locator('[data-testid="video-card"]').first().click();

    // Modal should open
    await expect(page.locator('[data-testid="video-modal"]')).toBeVisible();

    // Video player should be present
    await expect(page.locator('video')).toBeVisible();

    // Close modal
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="video-modal"]')).not.toBeVisible();
  });

  test('user can filter by category', async ({ page }) => {
    await page.goto('/');

    // Click on a category
    await page.locator('[data-testid="category-chip"]').first().click();

    // URL should update
    await expect(page).toHaveURL(/\/category\//);

    // Videos should be filtered
    await expect(page.locator('[data-testid="video-grid"]')).toBeVisible();
  });
});
```

---

## Git Workflow

### Branch Naming

```
feature/add-video-upload
bugfix/fix-modal-close
hotfix/security-patch
refactor/improve-video-player
docs/update-readme
```

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add video upload functionality
fix: resolve modal not closing on escape
docs: update API documentation
style: format code with prettier
refactor: extract video processing logic
test: add unit tests for format utils
chore: update dependencies
```

### Pull Request Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests added/updated
- [ ] E2E tests added/updated
- [ ] Manual testing completed

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No console.log statements
- [ ] No TypeScript errors
```

---

## Code Review Guidelines

### What to Look For

1. **Correctness**: Does the code do what it's supposed to?
2. **Security**: Any vulnerabilities introduced?
3. **Performance**: Any obvious performance issues?
4. **Readability**: Is the code easy to understand?
5. **Maintainability**: Will this be easy to modify later?
6. **Tests**: Are there adequate tests?

### Review Checklist

```markdown
- [ ] No hardcoded values (use constants/env vars)
- [ ] Error handling is appropriate
- [ ] No sensitive data logged
- [ ] TypeScript types are correct
- [ ] No unused imports/variables
- [ ] Functions are reasonably sized
- [ ] Comments explain "why", not "what"
- [ ] No duplicate code
- [ ] Follows existing patterns
```

---

## Documentation Standards

### Code Comments

```typescript
// ❌ Bad: Obvious comment
// Increment counter
counter++;

// ✅ Good: Explains why
// Add 1 to account for zero-based indexing
counter++;

// ✅ Good: Documents complex logic
/**
 * Calculates the optimal chunk size for video streaming.
 * Uses adaptive algorithm based on network conditions.
 * 
 * @param bandwidth - Current bandwidth in Mbps
 * @param latency - Network latency in ms
 * @returns Optimal chunk size in seconds
 */
function calculateChunkSize(bandwidth: number, latency: number): number {
  // ...
}
```

### JSDoc for Public APIs

```typescript
/**
 * Uploads a video file to storage and triggers processing.
 * 
 * @param file - The video file to upload
 * @param options - Upload options
 * @param options.onProgress - Progress callback (0-100)
 * @returns Promise resolving to the created video record
 * @throws {ApiError} If upload fails or file is invalid
 * 
 * @example
 * ```ts
 * const video = await uploadVideo(file, {
 *   onProgress: (percent) => console.log(`${percent}% complete`)
 * });
 * ```
 */
export async function uploadVideo(
  file: File,
  options?: UploadOptions
): Promise<Video> {
  // ...
}
```

---

## Monitoring & Logging

### Structured Logging

```typescript
// src/lib/logger.ts
type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  [key: string]: unknown;
}

function log(level: LogLevel, message: string, context?: LogContext) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...context,
  };

  if (process.env.NODE_ENV === 'production') {
    // Send to logging service (e.g., Axiom, Logtail)
    console.log(JSON.stringify(entry));
  } else {
    console[level](message, context);
  }
}

export const logger = {
  debug: (msg: string, ctx?: LogContext) => log('debug', msg, ctx),
  info: (msg: string, ctx?: LogContext) => log('info', msg, ctx),
  warn: (msg: string, ctx?: LogContext) => log('warn', msg, ctx),
  error: (msg: string, ctx?: LogContext) => log('error', msg, ctx),
};

// Usage
logger.info('Video uploaded', {
  videoId: video.id,
  fileSize: file.size,
  duration: processingTime,
});

logger.error('Upload failed', {
  error: error.message,
  stack: error.stack,
  userId: session.user.id,
});
```

### Error Tracking

```typescript
// src/lib/error-tracking.ts
import * as Sentry from '@sentry/nextjs';

export function captureError(error: Error, context?: Record<string, unknown>) {
  console.error(error);
  
  if (process.env.NODE_ENV === 'production') {
    Sentry.captureException(error, {
      extra: context,
    });
  }
}

// Usage
try {
  await processVideo(videoId);
} catch (error) {
  captureError(error, { videoId, stage: 'processing' });
  throw error;
}
```

### Performance Monitoring

```typescript
// Track API response times
export async function withTiming<T>(
  name: string,
  fn: () => Promise<T>
): Promise<T> {
  const start = performance.now();
  
  try {
    return await fn();
  } finally {
    const duration = performance.now() - start;
    logger.info(`${name} completed`, { duration: `${duration.toFixed(2)}ms` });
    
    // Report to monitoring service
    if (duration > 1000) {
      logger.warn(`Slow operation: ${name}`, { duration });
    }
  }
}

// Usage
const videos = await withTiming('fetchVideos', () => 
  prisma.video.findMany({ take: 20 })
);
```

---

*This document should be updated as new patterns and practices are adopted.*
