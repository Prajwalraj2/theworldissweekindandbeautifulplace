import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { deleteFromR2 } from '@/lib/r2';

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const video = await prisma.video.findUnique({
      where: { id },
      include: {
        categories: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
          },
        },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });

    if (!video) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    return NextResponse.json({
      video: {
        ...video,
        fileSize: video.fileSize ? Number(video.fileSize) : null,
        categories: video.categories.map((vc) => vc.category),
      },
    });
  } catch (error) {
    console.error('Error fetching video:', error);
    return NextResponse.json(
      { error: 'Failed to fetch video' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { title, description, categoryIds } = body;

    const existingVideo = await prisma.video.findUnique({ where: { id } });
    if (!existingVideo) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    const video = await prisma.video.update({
      where: { id },
      data: {
        title: title || existingVideo.title,
        description: description !== undefined ? description : existingVideo.description,
      },
    });

    if (categoryIds !== undefined) {
      await prisma.videoCategory.deleteMany({ where: { videoId: id } });
      
      if (categoryIds.length > 0) {
        await prisma.videoCategory.createMany({
          data: categoryIds.map((categoryId: string) => ({
            videoId: id,
            categoryId,
          })),
        });
      }
    }

    const updatedVideo = await prisma.video.findUnique({
      where: { id },
      include: {
        categories: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });

    return NextResponse.json({
      video: {
        ...updatedVideo,
        fileSize: updatedVideo?.fileSize ? Number(updatedVideo.fileSize) : null,
        categories: updatedVideo?.categories.map((vc) => vc.category) || [],
      },
    });
  } catch (error) {
    console.error('Error updating video:', error);
    return NextResponse.json(
      { error: 'Failed to update video' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const video = await prisma.video.findUnique({ where: { id } });
    if (!video) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    const keysToDelete: string[] = [];
    
    if (video.originalKey) {
      keysToDelete.push(video.originalKey);
    }
    
    if (video.processedKey) {
      keysToDelete.push(`${video.processedKey}/playlist.m3u8`);
      for (let i = 0; i < 100; i++) {
        keysToDelete.push(`${video.processedKey}/segment_${i.toString().padStart(3, '0')}.ts`);
      }
    }
    
    if (video.thumbnailUrl) {
      const thumbnailKey = video.thumbnailUrl.split('/').slice(-2).join('/');
      keysToDelete.push(thumbnailKey);
    }

    for (const key of keysToDelete) {
      try {
        await deleteFromR2(key);
      } catch (e) {
        console.warn(`Failed to delete ${key}:`, e);
      }
    }

    await prisma.video.delete({ where: { id } });

    return NextResponse.json({ message: 'Video deleted successfully' });
  } catch (error) {
    console.error('Error deleting video:', error);
    return NextResponse.json(
      { error: 'Failed to delete video' },
      { status: 500 }
    );
  }
}
