'use client';

import { useState } from 'react';
import Masonry from 'react-masonry-css';
import { VideoCard } from './video-card';
import { VideoSkeleton } from './video-skeleton';
import { VideoModal } from './video-modal';
import type { Video } from '@/types';

interface VideoGridProps {
  videos: Video[];
  isLoading?: boolean;
}

const breakpointColumns = {
  default: 5,
  1536: 5,
  1280: 4,
  1024: 3,
  768: 3,
  640: 2,
};

export function VideoGrid({ videos, isLoading = false }: VideoGridProps) {
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);

  if (isLoading) {
    return (
      <Masonry
        breakpointCols={breakpointColumns}
        className="-ml-4 flex w-auto"
        columnClassName="pl-4 bg-clip-padding"
      >
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={`skeleton-${i}`} className="mb-4">
            <VideoSkeleton />
          </div>
        ))}
      </Masonry>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="mb-4 text-6xl">🎬</div>
        <h3 className="text-lg font-medium text-gray-900">No videos yet</h3>
        <p className="mt-1 text-gray-500">Check back later for inspiring content</p>
      </div>
    );
  }

  return (
    <>
      <Masonry
        breakpointCols={breakpointColumns}
        className="-ml-4 flex w-auto"
        columnClassName="pl-4 bg-clip-padding"
      >
        {videos.map((video) => (
          <div key={video.id} className="masonry-grid-item mb-4">
            <VideoCard video={video} onClick={() => setSelectedVideo(video)} />
          </div>
        ))}
      </Masonry>

      {selectedVideo && (
        <VideoModal
          video={selectedVideo}
          onClose={() => setSelectedVideo(null)}
        />
      )}
    </>
  );
}
