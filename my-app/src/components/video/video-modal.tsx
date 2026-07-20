'use client';

import { useEffect, useCallback } from 'react';
import { X } from 'lucide-react';
import { VideoPlayer } from './video-player';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface VideoModalProps {
  video: {
    id: string;
    title: string;
    description?: string | null;
    videoUrl?: string | null;
    thumbnailUrl?: string | null;
    duration?: number | null;
    categories?: Array<{ id: string; name: string; slug: string }>;
  };
  onClose: () => void;
}

export function VideoModal({ video, onClose }: VideoModalProps) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [handleKeyDown]);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!video.videoUrl) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={handleBackdropClick}
    >
      <div className="relative flex max-h-[95vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Close button */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-2 z-10 h-8 w-8 rounded-full bg-black/50 text-white hover:bg-black/70"
          onClick={onClose}
        >
          <X className="h-5 w-5" />
        </Button>

        {/* Video player */}
        <div className="relative aspect-[9/16] w-full bg-black">
          <VideoPlayer
            src={video.videoUrl}
            poster={video.thumbnailUrl || undefined}
            autoplay
          />
        </div>

        {/* Video info */}
        <div className="flex-1 overflow-y-auto p-4">
          <h2 className="text-lg font-semibold text-gray-900">{video.title}</h2>

          {video.categories && video.categories.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {video.categories.map((category) => (
                <Badge key={category.id} variant="secondary" className="text-xs">
                  {category.name}
                </Badge>
              ))}
            </div>
          )}

          {video.description && (
            <p className="mt-3 text-sm text-gray-600">{video.description}</p>
          )}
        </div>
      </div>
    </div>
  );
}
