import { prisma } from '@/lib/db';
import { Navbar, CategoryBar, Footer } from '@/components/layout';
import { VideoGrid } from '@/components/video';

async function getCategories() {
  return prisma.category.findMany({
    where: {
      parentId: null,
      isActive: true,
    },
    orderBy: { order: 'asc' },
  });
}

async function getVideos() {
  const videos = await prisma.video.findMany({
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

  return videos.map((video) => ({
    ...video,
    fileSize: video.fileSize ? Number(video.fileSize) : null,
    categories: video.categories.map((vc) => vc.category),
  }));
}

export default async function HomePage() {
  const [categories, videos] = await Promise.all([getCategories(), getVideos()]);

  return (
    <div className="flex min-h-screen flex-col">  

      {/* Navbar */}
      <Navbar />


      {/* Category Bar */}
      <CategoryBar categories={categories} />


      {/* Main content */}
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-6">



          {/* Video Grid */}
          {videos.length > 0 ? (
            <VideoGrid videos={videos} />
          ) : (

            
            <div className="flex flex-col items-center justify-center py-20">

              {/* No videos message */}
              <div className="mb-4 text-6xl">🎬</div>
              <h2 className="text-xl font-semibold text-gray-900">Welcome!</h2>
              <p className="mt-2 text-center text-gray-500">
                No videos uploaded yet. Go to the{' '}
                <a href="/admin" className="text-blue-600 hover:underline">
                  Admin Panel
                </a>{' '}
                to upload your first video.
              </p>
            </div>
          )}
        </div>
      </main>




      {/* Footer */}
      <Footer />
    </div>
  );
}
