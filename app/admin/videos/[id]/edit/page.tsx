import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { VideoEditForm } from '@/components/admin/video-edit-form';

interface EditVideoPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditVideoPage({ params }: EditVideoPageProps) {
  const { id } = await params;

  const video = await prisma.video.findUnique({
    where: { id },
    include: {
      categories: {
        include: {
          category: { select: { id: true, name: true, slug: true } },
        },
      },
    },
  });

  if (!video) {
    notFound();
  }

  const categories = await prisma.category.findMany({
    orderBy: [{ order: 'asc' }, { name: 'asc' }],
    select: { id: true, name: true, slug: true, parentId: true },
  });

  return (
    <VideoEditForm
      video={{
        id: video.id,
        title: video.title,
        description: video.description,
        thumbnailUrl: video.thumbnailUrl,
        videoUrl: video.videoUrl,
        status: video.status,
        duration: video.duration,
        categoryIds: video.categories.map((vc) => vc.category.id),
      }}
      categories={categories}
    />
  );
}
