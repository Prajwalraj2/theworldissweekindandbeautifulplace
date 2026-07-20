'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Video,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  Pencil,
  Trash2,
  AlertTriangle,
  Play,
} from 'lucide-react';
import { formatDate, formatDuration } from '@/lib/utils';

interface VideoItem {
  id: string;
  title: string;
  slug: string;
  thumbnailUrl: string | null;
  videoUrl: string | null;
  duration: number | null;
  status: 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED' | 'ARCHIVED';
  processingError: string | null;
  createdAt: Date;
  publishedAt: Date | null;
  categories: Array<{
    category: { id: string; name: string; slug: string };
  }>;
}

interface VideosListProps {
  videos: VideoItem[];
}

const statusConfig = {
  PENDING: { label: 'Pending', icon: Clock, color: 'text-gray-500', bg: 'bg-gray-100' },
  PROCESSING: { label: 'Processing', icon: Loader2, color: 'text-yellow-600', bg: 'bg-yellow-100' },
  READY: { label: 'Ready', icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' },
  FAILED: { label: 'Failed', icon: XCircle, color: 'text-red-600', bg: 'bg-red-100' },
  ARCHIVED: { label: 'Archived', icon: Clock, color: 'text-gray-400', bg: 'bg-gray-100' },
};

export function VideosList({ videos }: VideosListProps) {
  const router = useRouter();
  const [deleteVideo, setDeleteVideo] = useState<VideoItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  async function handleDelete() {
    if (!deleteVideo) return;
    
    setDeleteError('');
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/admin/videos/${deleteVideo.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete video');
      }

      setDeleteVideo(null);
      router.refresh();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete video');
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <div className="overflow-hidden rounded-lg border bg-white">
        <table className="w-full">
          <thead className="border-b bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Video</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Status</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Categories</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Duration</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Created</th>
              <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {videos.map((video) => {
              const status = statusConfig[video.status];
              const StatusIcon = status.icon;

              return (
                <tr key={video.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-20 flex-shrink-0 overflow-hidden rounded bg-gray-100">
                        {video.thumbnailUrl ? (
                          <>
                            <img
                              src={video.thumbnailUrl}
                              alt={video.title}
                              className="h-full w-full object-cover"
                            />
                            {video.status === 'READY' && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition-opacity hover:opacity-100">
                                <Play className="h-6 w-6 text-white" />
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Video className="h-5 w-5 text-gray-400" />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{video.title}</p>
                        <p className="text-sm text-gray-500">{video.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 ${status.bg}`}>
                        <StatusIcon
                          className={`h-3.5 w-3.5 ${status.color} ${video.status === 'PROCESSING' ? 'animate-spin' : ''}`}
                        />
                        <span className={`text-xs font-medium ${status.color}`}>{status.label}</span>
                      </div>
                    </div>
                    {video.status === 'FAILED' && video.processingError && (
                      <p className="mt-1 text-xs text-red-500 truncate max-w-[200px]" title={video.processingError}>
                        {video.processingError}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {video.categories.slice(0, 2).map((vc) => (
                        <Badge key={vc.category.id} variant="outline" className="text-xs">
                          {vc.category.name}
                        </Badge>
                      ))}
                      {video.categories.length > 2 && (
                        <Badge variant="outline" className="text-xs">
                          +{video.categories.length - 2}
                        </Badge>
                      )}
                      {video.categories.length === 0 && (
                        <span className="text-xs text-gray-400">No categories</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {video.duration ? formatDuration(video.duration) : '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {formatDate(video.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/admin/videos/${video.id}/edit`}>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-red-500 hover:bg-red-50 hover:text-red-600"
                        onClick={() => setDeleteVideo(video)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={!!deleteVideo} onOpenChange={(open) => !open && setDeleteVideo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Delete Video
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{deleteVideo?.title}&quot;?
            </DialogDescription>
          </DialogHeader>

          {deleteError && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">
              {deleteError}
            </div>
          )}

          <p className="text-sm text-gray-600">
            This will permanently delete the video file and all associated data.
            This action cannot be undone.
          </p>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteVideo(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
