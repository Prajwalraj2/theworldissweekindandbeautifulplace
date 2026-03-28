import Link from 'next/link';
import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Plus, Video } from 'lucide-react';
import { VideosList } from '@/components/admin/videos-list';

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
          <VideosList videos={videos} />
        )}
      </main>
    </div>
  );
}
