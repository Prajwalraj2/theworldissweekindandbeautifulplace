import Link from 'next/link';
import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Plus, Video, Clock, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { formatDate, formatDuration } from '@/lib/utils';

async function getVideos() {
  return prisma.video.findMany({
    orderBy: { createdAt: 'desc' },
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

const statusConfig = {
  PENDING: { label: 'Pending', icon: Clock, variant: 'secondary' as const, color: 'text-gray-500' },
  PROCESSING: { label: 'Processing', icon: Loader2, variant: 'warning' as const, color: 'text-yellow-500' },
  READY: { label: 'Ready', icon: CheckCircle, variant: 'success' as const, color: 'text-green-500' },
  FAILED: { label: 'Failed', icon: XCircle, variant: 'destructive' as const, color: 'text-red-500' },
  ARCHIVED: { label: 'Archived', icon: Clock, variant: 'secondary' as const, color: 'text-gray-400' },
};

export default async function AdminVideosPage() {
  const videos = await getVideos();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-gray-500 hover:text-gray-700">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <span className="text-lg font-semibold text-gray-900">Videos</span>
          </div>
          <Link href="/admin/videos/upload">
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Upload Video
            </Button>
          </Link>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-7xl px-4 py-8">
        {videos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Video className="mb-4 h-16 w-16 text-gray-300" />
            <h2 className="text-xl font-semibold text-gray-900">No videos yet</h2>
            <p className="mt-2 text-gray-500">Upload your first video to get started</p>
            <Link href="/admin/videos/upload" className="mt-4">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Upload Video
              </Button>
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border bg-white">
            <table className="w-full">
              <thead className="border-b bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Video</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Categories</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Duration</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Created</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Published</th>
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
                          <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded bg-gray-100">
                            {video.thumbnailUrl ? (
                              <img
                                src={video.thumbnailUrl}
                                alt={video.title}
                                className="h-full w-full object-cover"
                              />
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
                          <StatusIcon
                            className={`h-4 w-4 ${status.color} ${video.status === 'PROCESSING' ? 'animate-spin' : ''}`}
                          />
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </div>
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
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {video.duration ? formatDuration(video.duration) : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">{formatDate(video.createdAt)}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {video.publishedAt ? formatDate(video.publishedAt) : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
