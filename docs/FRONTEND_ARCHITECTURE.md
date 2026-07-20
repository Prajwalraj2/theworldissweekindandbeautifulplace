# Frontend Architecture Document

## Overview

This document describes the frontend architecture, UI/UX design, component structure, and best practices for TheWorldIsSweetKindAndBeautifulPlace platform.

---

## Table of Contents

1. [Design System](#design-system)
2. [Page Layouts](#page-layouts)
3. [Component Architecture](#component-architecture)
4. [State Management](#state-management)
5. [Data Fetching](#data-fetching)
6. [Performance Optimization](#performance-optimization)
7. [Accessibility](#accessibility)
8. [Responsive Design](#responsive-design)

---

## Design System

### Color Palette

```css
/* Brand Colors */
--brand-kind: #10b981;      /* Emerald - Kindness */
--brand-sweet: #f59e0b;     /* Amber - Sweetness */
--brand-beautiful: #3b82f6; /* Blue - Beauty */

/* Neutral Colors */
--gray-50: #f9fafb;
--gray-100: #f3f4f6;
--gray-200: #e5e7eb;
--gray-300: #d1d5db;
--gray-400: #9ca3af;
--gray-500: #6b7280;
--gray-600: #4b5563;
--gray-700: #374151;
--gray-800: #1f2937;
--gray-900: #111827;
--gray-950: #030712;

/* Semantic Colors */
--success: #22c55e;
--warning: #f59e0b;
--error: #ef4444;
--info: #3b82f6;

/* Background */
--bg-primary: #ffffff;
--bg-secondary: #f9fafb;
--bg-tertiary: #f3f4f6;

/* Dark Mode */
--dark-bg-primary: #111827;
--dark-bg-secondary: #1f2937;
--dark-bg-tertiary: #374151;
```

### Typography

```css
/* Font Families */
--font-sans: 'Inter', system-ui, -apple-system, sans-serif;
--font-display: 'Cal Sans', 'Inter', system-ui, sans-serif;

/* Font Sizes */
--text-xs: 0.75rem;    /* 12px */
--text-sm: 0.875rem;   /* 14px */
--text-base: 1rem;     /* 16px */
--text-lg: 1.125rem;   /* 18px */
--text-xl: 1.25rem;    /* 20px */
--text-2xl: 1.5rem;    /* 24px */
--text-3xl: 1.875rem;  /* 30px */
--text-4xl: 2.25rem;   /* 36px */

/* Font Weights */
--font-normal: 400;
--font-medium: 500;
--font-semibold: 600;
--font-bold: 700;

/* Line Heights */
--leading-tight: 1.25;
--leading-normal: 1.5;
--leading-relaxed: 1.625;
```

### Spacing Scale

```css
/* Based on 4px grid */
--space-0: 0;
--space-1: 0.25rem;   /* 4px */
--space-2: 0.5rem;    /* 8px */
--space-3: 0.75rem;   /* 12px */
--space-4: 1rem;      /* 16px */
--space-5: 1.25rem;   /* 20px */
--space-6: 1.5rem;    /* 24px */
--space-8: 2rem;      /* 32px */
--space-10: 2.5rem;   /* 40px */
--space-12: 3rem;     /* 48px */
--space-16: 4rem;     /* 64px */
--space-20: 5rem;     /* 80px */
```

### Border Radius

```css
--radius-sm: 0.25rem;  /* 4px */
--radius-md: 0.375rem; /* 6px */
--radius-lg: 0.5rem;   /* 8px */
--radius-xl: 0.75rem;  /* 12px */
--radius-2xl: 1rem;    /* 16px */
--radius-full: 9999px;
```

### Shadows

```css
--shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
--shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
--shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
--shadow-xl: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
```

---

## Page Layouts

### Public Layout

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              NAVBAR (Fixed)                                  │
│  ┌─────────┐                                        ┌────────┐ ┌─────────┐  │
│  │  LOGO   │                                        │ Search │ │ Sign In │  │
│  └─────────┘                                        └────────┘ └─────────┘  │
├─────────────────────────────────────────────────────────────────────────────┤
│                           CATEGORY BAR (Sticky)                              │
│  ┌─────┐ ┌─────────────┐ ┌──────────────┐ ┌────────────┐ ┌───────────────┐  │
│  │ All │ │ Animal Love │ │ Kindness ... │ │ Never Give │ │ Beautiful ... │  │
│  └─────┘ └─────────────┘ └──────────────┘ └────────────┘ └───────────────┘  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│                              MAIN CONTENT                                    │
│                                                                              │
│   ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐          │
│   │         │  │         │  │         │  │         │  │         │          │
│   │  Video  │  │  Video  │  │  Video  │  │  Video  │  │  Video  │          │
│   │  Card   │  │  Card   │  │  Card   │  │  Card   │  │  Card   │          │
│   │         │  │         │  │         │  │         │  │         │          │
│   └─────────┘  └─────────┘  └─────────┘  └─────────┘  └─────────┘          │
│   ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐                       │
│   │         │  │         │  │         │  │         │                       │
│   │  Video  │  │  Video  │  │  Video  │  │  Video  │                       │
│   │  Card   │  │  Card   │  │  Card   │  │  Card   │                       │
│   │         │  │         │  │         │  │         │                       │
│   └─────────┘  └─────────┘  └─────────┘  └─────────┘                       │
│                                                                              │
│                         (Infinite Scroll Loads More)                         │
│                                                                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                               FOOTER                                         │
│                    About | Privacy | Terms | Contact                         │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Admin Layout

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           ADMIN HEADER (Fixed)                               │
│  ┌─────────┐                              ┌──────────────┐ ┌──────────────┐  │
│  │  LOGO   │  Admin Panel                 │ Notifications│ │ Admin User ▼│  │
│  └─────────┘                              └──────────────┘ └──────────────┘  │
├────────────────┬────────────────────────────────────────────────────────────┤
│                │                                                             │
│   SIDEBAR      │                    MAIN CONTENT                             │
│                │                                                             │
│  ┌──────────┐  │   ┌─────────────────────────────────────────────────────┐  │
│  │Dashboard │  │   │                                                     │  │
│  └──────────┘  │   │                    Page Content                     │  │
│  ┌──────────┐  │   │                                                     │  │
│  │Categories│  │   │                                                     │  │
│  └──────────┘  │   │                                                     │  │
│  ┌──────────┐  │   │                                                     │  │
│  │ Videos   │  │   │                                                     │  │
│  └──────────┘  │   │                                                     │  │
│  ┌──────────┐  │   │                                                     │  │
│  │ Settings │  │   │                                                     │  │
│  └──────────┘  │   └─────────────────────────────────────────────────────┘  │
│                │                                                             │
│  ┌──────────┐  │                                                             │
│  │ Sign Out │  │                                                             │
│  └──────────┘  │                                                             │
│                │                                                             │
└────────────────┴────────────────────────────────────────────────────────────┘
```

### Video Modal

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         DIMMED BACKGROUND (Click to close)                   │
│                                                                              │
│        ┌─────────────────────────────────────────────────────────┐          │
│        │  ┌─────────────────────────────────────────────────┐ X │          │
│        │  │                                                 │   │          │
│        │  │                                                 │   │          │
│        │  │                  VIDEO PLAYER                   │   │          │
│        │  │                                                 │   │          │
│        │  │                                                 │   │          │
│        │  │  ▶  ════════════════════════════════  00:45    │   │          │
│        │  └─────────────────────────────────────────────────┘   │          │
│        │                                                         │          │
│        │  Dog Saves Kitten from River                           │          │
│        │  ─────────────────────────────────────────────────     │          │
│        │  Amazing rescue by a brave dog. This heartwarming      │          │
│        │  video shows the incredible bond between animals...    │          │
│        │                                                         │          │
│        │  ┌───────────────┐ ┌────────────┐ ┌─────────────────┐  │          │
│        │  │ 🐕 Animal Love│ │ 🐕 Dogs    │ │ ❤️ Kindness     │  │          │
│        │  └───────────────┘ └────────────┘ └─────────────────┘  │          │
│        │                                                         │          │
│        │  ┌─────────┐ ┌─────────┐ ┌─────────┐                   │          │
│        │  │  Share  │ │  Copy   │ │  Report │                   │          │
│        │  └─────────┘ └─────────┘ └─────────┘                   │          │
│        └─────────────────────────────────────────────────────────┘          │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Component Architecture

### Component Categories

```
components/
├── ui/           # Primitive UI components (buttons, inputs, etc.)
├── layout/       # Layout components (navbar, sidebar, footer)
├── video/        # Video-specific components
├── category/     # Category-specific components
├── admin/        # Admin panel components
└── shared/       # Shared/utility components
```

### UI Components (Primitives)

Based on shadcn/ui patterns for consistency and accessibility.

```typescript
// src/components/ui/button.tsx
import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-gray-900 text-white hover:bg-gray-800',
        destructive: 'bg-red-600 text-white hover:bg-red-700',
        outline: 'border border-gray-300 bg-white hover:bg-gray-50',
        secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200',
        ghost: 'hover:bg-gray-100',
        link: 'text-gray-900 underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-12 px-6',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
```

### Video Card Component

```typescript
// src/components/video/video-card.tsx
'use client';

import Image from 'next/image';
import { Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/format';
import type { Video } from '@/types';

interface VideoCardProps {
  video: Video;
  onClick?: () => void;
  className?: string;
}

export function VideoCard({ video, onClick, className }: VideoCardProps) {
  return (
    <article
      className={cn(
        'group relative cursor-pointer overflow-hidden rounded-xl bg-white shadow-sm transition-all hover:shadow-lg',
        className
      )}
      onClick={onClick}
    >
      {/* Thumbnail */}
      <div className="relative aspect-[9/16] overflow-hidden bg-gray-100">
        {video.thumbnailUrl ? (
          <Image
            src={video.thumbnailUrl}
            alt={video.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gray-200">
            <Play className="h-12 w-12 text-gray-400" />
          </div>
        )}

        {/* Play overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
            <Play className="h-6 w-6 text-gray-900" fill="currentColor" />
          </div>
        </div>

        {/* Duration badge */}
        {video.duration && (
          <div className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-xs font-medium text-white">
            {formatDuration(video.duration)}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <h3 className="line-clamp-2 text-sm font-medium text-gray-900">
          {video.title}
        </h3>
        
        {/* Categories */}
        {video.categories && video.categories.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {video.categories.slice(0, 2).map((category) => (
              <span
                key={category.id}
                className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600"
              >
                {category.name}
              </span>
            ))}
            {video.categories.length > 2 && (
              <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                +{video.categories.length - 2}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
```

### Video Grid Component

```typescript
// src/components/video/video-grid.tsx
'use client';

import { useCallback, useRef } from 'react';
import Masonry from 'react-masonry-css';
import { VideoCard } from './video-card';
import { VideoSkeleton } from './video-skeleton';
import { useInfiniteScroll } from '@/hooks/use-infinite-scroll';
import type { Video } from '@/types';

interface VideoGridProps {
  videos: Video[];
  isLoading?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  onVideoClick?: (video: Video) => void;
}

const breakpointColumns = {
  default: 5,
  1536: 5,
  1280: 4,
  1024: 3,
  768: 2,
  640: 2,
};

export function VideoGrid({
  videos,
  isLoading = false,
  hasMore = false,
  onLoadMore,
  onVideoClick,
}: VideoGridProps) {
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Infinite scroll
  useInfiniteScroll({
    ref: loadMoreRef,
    onIntersect: onLoadMore,
    enabled: hasMore && !isLoading,
  });

  return (
    <div className="w-full">
      <Masonry
        breakpointCols={breakpointColumns}
        className="flex w-auto -ml-4"
        columnClassName="pl-4 bg-clip-padding"
      >
        {videos.map((video) => (
          <div key={video.id} className="mb-4">
            <VideoCard
              video={video}
              onClick={() => onVideoClick?.(video)}
            />
          </div>
        ))}

        {/* Loading skeletons */}
        {isLoading &&
          Array.from({ length: 8 }).map((_, i) => (
            <div key={`skeleton-${i}`} className="mb-4">
              <VideoSkeleton />
            </div>
          ))}
      </Masonry>

      {/* Infinite scroll trigger */}
      {hasMore && <div ref={loadMoreRef} className="h-10" />}

      {/* Empty state */}
      {!isLoading && videos.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20">
          <p className="text-lg text-gray-500">No videos found</p>
        </div>
      )}
    </div>
  );
}
```

### Video Modal Component

```typescript
// src/components/video/video-modal.tsx
'use client';

import { useEffect, useCallback } from 'react';
import { X, Share2, Link2, Flag } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { VideoPlayer } from './video-player';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';
import type { Video } from '@/types';

interface VideoModalProps {
  video: Video | null;
  isOpen: boolean;
  onClose: () => void;
}

export function VideoModal({ video, isOpen, onClose }: VideoModalProps) {
  const router = useRouter();

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  // Update URL without navigation
  useEffect(() => {
    if (video && isOpen) {
      window.history.pushState({}, '', `/video/${video.slug}`);
    }
    return () => {
      if (isOpen) {
        window.history.pushState({}, '', window.location.pathname.split('/video/')[0] || '/');
      }
    };
  }, [video, isOpen]);

  const handleShare = useCallback(async () => {
    if (!video) return;
    
    const url = `${window.location.origin}/video/${video.slug}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: video.title,
          text: video.description || '',
          url,
        });
      } catch (err) {
        // User cancelled or error
      }
    } else {
      // Fallback: copy to clipboard
      await navigator.clipboard.writeText(url);
      // TODO: Show toast notification
    }
  }, [video]);

  const handleCopyLink = useCallback(async () => {
    if (!video) return;
    const url = `${window.location.origin}/video/${video.slug}`;
    await navigator.clipboard.writeText(url);
    // TODO: Show toast notification
  }, [video]);

  if (!video) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-50 rounded-full bg-black/50 p-2 text-white transition-colors hover:bg-black/70"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Video Player */}
        <div className="relative aspect-video bg-black">
          <VideoPlayer
            src={video.videoUrl}
            poster={video.thumbnailUrl}
            autoPlay
          />
        </div>

        {/* Video Info */}
        <div className="p-6">
          <DialogTitle className="text-xl font-semibold text-gray-900">
            {video.title}
          </DialogTitle>

          {video.description && (
            <p className="mt-2 text-gray-600">{video.description}</p>
          )}

          {/* Categories */}
          {video.categories && video.categories.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {video.categories.map((category) => (
                <Badge
                  key={category.id}
                  variant="secondary"
                  className="cursor-pointer hover:bg-gray-200"
                  onClick={() => {
                    onClose();
                    router.push(`/category/${category.slug}`);
                  }}
                >
                  {category.name}
                </Badge>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="mt-6 flex gap-2">
            <Button variant="outline" size="sm" onClick={handleShare}>
              <Share2 className="mr-2 h-4 w-4" />
              Share
            </Button>
            <Button variant="outline" size="sm" onClick={handleCopyLink}>
              <Link2 className="mr-2 h-4 w-4" />
              Copy Link
            </Button>
            <Button variant="ghost" size="sm" className="ml-auto text-gray-500">
              <Flag className="mr-2 h-4 w-4" />
              Report
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

### Video Player Component

```typescript
// src/components/video/video-player.tsx
'use client';

import { useEffect, useRef } from 'react';
import videojs from 'video.js';
import 'video.js/dist/video-js.css';
import type Player from 'video.js/dist/types/player';

interface VideoPlayerProps {
  src?: string | null;
  poster?: string | null;
  autoPlay?: boolean;
  className?: string;
}

export function VideoPlayer({
  src,
  poster,
  autoPlay = false,
  className,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<Player | null>(null);

  useEffect(() => {
    // Initialize player
    if (videoRef.current && !playerRef.current) {
      playerRef.current = videojs(videoRef.current, {
        controls: true,
        autoplay: autoPlay,
        preload: 'auto',
        fluid: true,
        playbackRates: [0.5, 1, 1.25, 1.5, 2],
        controlBar: {
          children: [
            'playToggle',
            'volumePanel',
            'currentTimeDisplay',
            'timeDivider',
            'durationDisplay',
            'progressControl',
            'playbackRateMenuButton',
            'fullscreenToggle',
          ],
        },
      });

      // Add HLS source if provided
      if (src) {
        playerRef.current.src({
          src,
          type: src.endsWith('.m3u8')
            ? 'application/x-mpegURL'
            : 'video/mp4',
        });
      }

      if (poster) {
        playerRef.current.poster(poster);
      }
    }

    return () => {
      // Cleanup
      if (playerRef.current) {
        playerRef.current.dispose();
        playerRef.current = null;
      }
    };
  }, []);

  // Update source when it changes
  useEffect(() => {
    if (playerRef.current && src) {
      playerRef.current.src({
        src,
        type: src.endsWith('.m3u8')
          ? 'application/x-mpegURL'
          : 'video/mp4',
      });
    }
  }, [src]);

  return (
    <div data-vjs-player className={className}>
      <video
        ref={videoRef}
        className="video-js vjs-big-play-centered vjs-theme-custom"
        playsInline
      />
    </div>
  );
}
```

### Category Bar Component

```typescript
// src/components/layout/category-bar.tsx
'use client';

import { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import type { Category } from '@/types';

interface CategoryBarProps {
  categories: Category[];
  selectedCategory?: Category | null;
  parentCategory?: Category | null;
  onCategorySelect: (category: Category | null) => void;
  onBack?: () => void;
}

export function CategoryBar({
  categories,
  selectedCategory,
  parentCategory,
  onCategorySelect,
  onBack,
}: CategoryBarProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);

  // Check scroll position
  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setShowLeftArrow(scrollLeft > 0);
    setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 10);
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [categories]);

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const scrollAmount = 200;
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  return (
    <div className="sticky top-16 z-40 border-b bg-white">
      <div className="relative mx-auto max-w-7xl px-4">
        {/* Back button */}
        {parentCategory && (
          <button
            onClick={onBack}
            className="absolute left-4 top-1/2 z-10 flex -translate-y-1/2 items-center gap-1 text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        )}

        {/* Left scroll arrow */}
        {showLeftArrow && (
          <button
            onClick={() => scroll('left')}
            className="absolute left-0 top-1/2 z-10 -translate-y-1/2 bg-gradient-to-r from-white via-white to-transparent pl-2 pr-4"
          >
            <ChevronLeft className="h-5 w-5 text-gray-600" />
          </button>
        )}

        {/* Categories */}
        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className={cn(
            'flex gap-2 overflow-x-auto py-3 scrollbar-hide',
            parentCategory && 'pl-16'
          )}
        >
          {/* "All" option */}
          {!parentCategory && (
            <button
              onClick={() => onCategorySelect(null)}
              className={cn(
                'shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors',
                !selectedCategory
                  ? 'bg-gray-900 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              )}
            >
              All
            </button>
          )}

          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => onCategorySelect(category)}
              className={cn(
                'shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors',
                selectedCategory?.id === category.id
                  ? 'bg-gray-900 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              )}
            >
              {category.name}
            </button>
          ))}
        </div>

        {/* Right scroll arrow */}
        {showRightArrow && (
          <button
            onClick={() => scroll('right')}
            className="absolute right-0 top-1/2 z-10 -translate-y-1/2 bg-gradient-to-l from-white via-white to-transparent pl-4 pr-2"
          >
            <ChevronRight className="h-5 w-5 text-gray-600" />
          </button>
        )}
      </div>
    </div>
  );
}
```

---

## State Management

### Server State (React Query / SWR Pattern)

For data fetching, we use React's built-in features with Next.js:

```typescript
// src/hooks/use-videos.ts
'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Video, PaginatedResponse } from '@/types';

interface UseVideosOptions {
  categoryId?: string;
  initialData?: Video[];
}

interface UseVideosReturn {
  videos: Video[];
  isLoading: boolean;
  error: Error | null;
  hasMore: boolean;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function useVideos(options: UseVideosOptions = {}): UseVideosReturn {
  const { categoryId, initialData = [] } = options;
  
  const [videos, setVideos] = useState<Video[]>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [cursor, setCursor] = useState<string | undefined>();
  const [hasMore, setHasMore] = useState(true);

  const fetchVideos = useCallback(async (reset = false) => {
    if (isLoading) return;
    
    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (categoryId) params.set('categoryId', categoryId);
      if (!reset && cursor) params.set('cursor', cursor);
      params.set('limit', '20');

      const response = await fetch(`/api/videos?${params}`);
      if (!response.ok) throw new Error('Failed to fetch videos');

      const data: PaginatedResponse<Video> = await response.json();

      setVideos(prev => reset ? data.data : [...prev, ...data.data]);
      setCursor(data.meta.nextCursor);
      setHasMore(data.meta.hasMore);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'));
    } finally {
      setIsLoading(false);
    }
  }, [categoryId, cursor, isLoading]);

  // Initial fetch
  useEffect(() => {
    if (initialData.length === 0) {
      fetchVideos(true);
    }
  }, [categoryId]);

  const loadMore = useCallback(async () => {
    if (hasMore && !isLoading) {
      await fetchVideos(false);
    }
  }, [fetchVideos, hasMore, isLoading]);

  const refresh = useCallback(async () => {
    setCursor(undefined);
    await fetchVideos(true);
  }, [fetchVideos]);

  return {
    videos,
    isLoading,
    error,
    hasMore,
    loadMore,
    refresh,
  };
}
```

### Client State (React Context)

For UI state like modals and selected items:

```typescript
// src/contexts/video-modal-context.tsx
'use client';

import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import type { Video } from '@/types';

interface VideoModalContextType {
  selectedVideo: Video | null;
  isOpen: boolean;
  openVideo: (video: Video) => void;
  closeVideo: () => void;
}

const VideoModalContext = createContext<VideoModalContextType | undefined>(undefined);

export function VideoModalProvider({ children }: { children: ReactNode }) {
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const openVideo = useCallback((video: Video) => {
    setSelectedVideo(video);
    setIsOpen(true);
  }, []);

  const closeVideo = useCallback(() => {
    setIsOpen(false);
    // Delay clearing video to allow exit animation
    setTimeout(() => setSelectedVideo(null), 200);
  }, []);

  return (
    <VideoModalContext.Provider
      value={{ selectedVideo, isOpen, openVideo, closeVideo }}
    >
      {children}
    </VideoModalContext.Provider>
  );
}

export function useVideoModal() {
  const context = useContext(VideoModalContext);
  if (!context) {
    throw new Error('useVideoModal must be used within VideoModalProvider');
  }
  return context;
}
```

---

## Data Fetching

### Server Components (Preferred)

```typescript
// src/app/(public)/page.tsx
import { prisma } from '@/lib/db';
import { VideoGrid } from '@/components/video/video-grid';
import { CategoryBar } from '@/components/layout/category-bar';

async function getVideos() {
  return prisma.video.findMany({
    where: {
      status: 'READY',
      publishedAt: { not: null },
    },
    orderBy: { publishedAt: 'desc' },
    take: 20,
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
}

async function getCategories() {
  return prisma.category.findMany({
    where: {
      parentId: null,
      isActive: true,
    },
    orderBy: { order: 'asc' },
  });
}

export default async function HomePage() {
  const [videos, categories] = await Promise.all([
    getVideos(),
    getCategories(),
  ]);

  // Transform videos
  const transformedVideos = videos.map(v => ({
    ...v,
    categories: v.categories.map(vc => vc.category),
  }));

  return (
    <main>
      <CategoryBar categories={categories} />
      <div className="mx-auto max-w-7xl px-4 py-6">
        <VideoGrid videos={transformedVideos} />
      </div>
    </main>
  );
}
```

### Client Components (When Needed)

```typescript
// src/app/(public)/category/[slug]/page.tsx
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { CategoryPageClient } from './client';

interface Props {
  params: { slug: string };
}

async function getCategory(slug: string) {
  return prisma.category.findUnique({
    where: { slug },
    include: {
      children: {
        where: { isActive: true },
        orderBy: { order: 'asc' },
      },
      parent: true,
    },
  });
}

export default async function CategoryPage({ params }: Props) {
  const category = await getCategory(params.slug);

  if (!category) {
    notFound();
  }

  return <CategoryPageClient category={category} />;
}
```

---

## Performance Optimization

### Image Optimization

```typescript
// Always use Next.js Image component
import Image from 'next/image';

<Image
  src={thumbnailUrl}
  alt={title}
  fill
  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
  className="object-cover"
  priority={index < 4} // Priority for above-the-fold images
/>
```

### Code Splitting

```typescript
// Lazy load heavy components
import dynamic from 'next/dynamic';

const VideoPlayer = dynamic(
  () => import('@/components/video/video-player').then(mod => mod.VideoPlayer),
  {
    loading: () => <div className="aspect-video bg-gray-100 animate-pulse" />,
    ssr: false, // Video.js doesn't work on server
  }
);
```

### Memoization

```typescript
// Memoize expensive computations
import { useMemo, useCallback, memo } from 'react';

// Memoize component
export const VideoCard = memo(function VideoCard({ video, onClick }: Props) {
  // ...
});

// Memoize callbacks
const handleClick = useCallback(() => {
  onVideoClick(video);
}, [video, onVideoClick]);

// Memoize computed values
const sortedCategories = useMemo(() => {
  return [...categories].sort((a, b) => a.order - b.order);
}, [categories]);
```

---

## Accessibility

### ARIA Labels

```typescript
<button
  aria-label="Play video"
  aria-pressed={isPlaying}
  onClick={togglePlay}
>
  {isPlaying ? <Pause /> : <Play />}
</button>
```

### Keyboard Navigation

```typescript
// Handle keyboard events
const handleKeyDown = (e: KeyboardEvent) => {
  switch (e.key) {
    case 'Escape':
      closeModal();
      break;
    case 'ArrowLeft':
      previousVideo();
      break;
    case 'ArrowRight':
      nextVideo();
      break;
  }
};
```

### Focus Management

```typescript
// Focus trap in modals
import { FocusTrap } from '@radix-ui/react-focus-trap';

<FocusTrap>
  <div role="dialog" aria-modal="true">
    {/* Modal content */}
  </div>
</FocusTrap>
```

---

## Responsive Design

### Breakpoints

```css
/* Tailwind default breakpoints */
sm: 640px   /* Small devices */
md: 768px   /* Medium devices */
lg: 1024px  /* Large devices */
xl: 1280px  /* Extra large */
2xl: 1536px /* 2X Extra large */
```

### Mobile-First Approach

```typescript
// Component with responsive classes
<div className="
  grid 
  grid-cols-2      /* Mobile: 2 columns */
  sm:grid-cols-2   /* Small: 2 columns */
  md:grid-cols-3   /* Medium: 3 columns */
  lg:grid-cols-4   /* Large: 4 columns */
  xl:grid-cols-5   /* XL: 5 columns */
  gap-4
">
```

### Touch-Friendly

```typescript
// Larger touch targets on mobile
<button className="
  h-10 w-10           /* Desktop: 40px */
  sm:h-8 sm:w-8       /* Mobile: larger touch target */
  touch-manipulation  /* Disable double-tap zoom */
">
```

---

*Continue to DEPLOYMENT_GUIDE.md for deployment and DevOps...*
