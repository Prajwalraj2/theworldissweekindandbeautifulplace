import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { Navbar, CategoryBar, Footer } from '@/components/layout';
import { VideoGrid } from '@/components/video';

interface Props {
  params: Promise<{ slug: string }>;
}

async function getCategory(slug: string) {
  return prisma.category.findUnique({
    where: { slug, isActive: true },
    include: {
      parent: true,
      children: {
        where: { isActive: true },
        orderBy: { order: 'asc' },
      },
    },
  });
}

async function getCategoryDescendantIds(categoryId: string): Promise<string[]> {
  const result = await prisma.$queryRaw<{ id: string }[]>`
    WITH RECURSIVE descendants AS (
      SELECT id FROM categories WHERE id = ${categoryId}
      UNION ALL
      SELECT c.id FROM categories c
      INNER JOIN descendants d ON c."parentId" = d.id
      WHERE c."isActive" = true
    )
    SELECT id FROM descendants;
  `;
  return result.map((r) => r.id);
}

async function getVideosForCategory(categoryIds: string[]) {
  const videos = await prisma.video.findMany({
    where: {
      status: 'READY',
      publishedAt: { not: null },
      categories: {
        some: {
          categoryId: { in: categoryIds },
        },
      },
    },
    orderBy: { publishedAt: 'desc' },
    take: 50,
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

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const category = await getCategory(slug);

  if (!category) {
    return { title: 'Category Not Found' };
  }

  return {
    title: `${category.name} - Sweet Kind Beautiful`,
    description: category.description || `Watch ${category.name} videos on Sweet Kind Beautiful`,
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = await getCategory(slug);

  if (!category) {
    notFound();
  }

  const categoryIds = await getCategoryDescendantIds(category.id);
  const videos = await getVideosForCategory(categoryIds);

  // Determine which categories to show in the bar
  const categoriesToShow = category.children.length > 0 ? category.children : [];
  const parentCategory = category.children.length > 0 ? category : category.parent;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      {/* Category Bar */}
      <CategoryBar
        categories={categoriesToShow.length > 0 ? categoriesToShow : [category]}
        currentCategorySlug={slug}
        parentCategory={parentCategory}
      />


      {/* Main content */}
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-6">
          
          
          {/* Category header */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">{category.name}</h1>
            {category.description && <p className="mt-1 text-gray-500">{category.description}</p>}
          </div>


          {/* Show Video Grid  if there are videos otherwise show no videos message*/}
          {videos.length > 0 ? (
            <VideoGrid videos={videos} />
          ) : (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="mb-4 text-6xl">📁</div>
              <h2 className="text-xl font-semibold text-gray-900">No videos in this category</h2>
              <p className="mt-2 text-gray-500">Check back later for new content</p>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
