'use client';

import Image from 'next/image';
import { Play } from 'lucide-react';
import { cn, formatDuration } from '@/lib/utils';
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
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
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
        <h3 className="line-clamp-2 text-sm font-medium text-gray-900">{video.title}</h3>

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
