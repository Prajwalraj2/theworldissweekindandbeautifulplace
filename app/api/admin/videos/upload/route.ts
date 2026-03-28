import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { generateSlug } from '@/lib/utils';
import {
  uploadToR2,
  generateVideoKey,
  generateThumbnailKey,
  generateHlsKey,
  getPublicUrl,
} from '@/lib/r2';
import { processVideo, cleanupTempFiles } from '@/lib/video-processor';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

export const runtime = 'nodejs';
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('video') as File | null;
    const title = formData.get('title') as string;
    const description = formData.get('description') as string | null;
    const categoryIds = formData.getAll('categoryIds') as string[];

    if (!file) {
      return NextResponse.json({ error: 'No video file provided' }, { status: 400 });
    }

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const allowedTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Allowed: MP4, WebM, MOV, AVI' },
        { status: 400 }
      );
    }

    const maxSize = 500 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 500MB' },
        { status: 400 }
      );
    }

    const slug = generateSlug(title);
    const existingVideo = await prisma.video.findUnique({ where: { slug } });
    const finalSlug = existingVideo ? `${slug}-${Date.now()}` : slug;

    const video = await prisma.video.create({
      data: {
        title,
        slug: finalSlug,
        description,
        originalFileName: file.name,
        fileSize: BigInt(file.size),
        status: 'PROCESSING',
        createdById: session.user.id,
      },
    });

    if (categoryIds.length > 0) {
      await prisma.videoCategory.createMany({
        data: categoryIds.map((categoryId) => ({
          videoId: video.id,
          categoryId,
        })),
      });
    }

    processVideoInBackground(video.id, file);

    return NextResponse.json({
      video: {
        id: video.id,
        title: video.title,
        slug: video.slug,
        status: video.status,
      },
      message: 'Video upload started. Processing in background.',
    }, { status: 201 });
  } catch (error) {
    console.error('Error uploading video:', error);
    return NextResponse.json(
      { error: 'Failed to upload video' },
      { status: 500 }
    );
  }
}

async function processVideoInBackground(videoId: string, file: File) {
  const tempDir = path.join(os.tmpdir(), `upload-${videoId}`);
  const tempFilePath = path.join(tempDir, file.name);

  try {
    await fs.mkdir(tempDir, { recursive: true });

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await fs.writeFile(tempFilePath, buffer);

    const originalKey = generateVideoKey(videoId, file.name);
    await uploadToR2(originalKey, buffer, file.type);

    await prisma.video.update({
      where: { id: videoId },
      data: { originalKey },
    });

    const result = await processVideo(tempFilePath, videoId);

    const thumbnailBuffer = await fs.readFile(result.thumbnailPath);
    const thumbnailKey = generateThumbnailKey(videoId);
    await uploadToR2(thumbnailKey, thumbnailBuffer, 'image/jpeg');

    const hlsBaseKey = generateHlsKey(videoId);
    const hlsFiles = await fs.readdir(result.hlsSegmentsDir);
    
    for (const hlsFile of hlsFiles) {
      const filePath = path.join(result.hlsSegmentsDir, hlsFile);
      const fileBuffer = await fs.readFile(filePath);
      const contentType = hlsFile.endsWith('.m3u8') 
        ? 'application/vnd.apple.mpegurl' 
        : 'video/mp2t';
      await uploadToR2(`${hlsBaseKey}/${hlsFile}`, fileBuffer, contentType);
    }

    await prisma.video.update({
      where: { id: videoId },
      data: {
        status: 'READY',
        duration: result.metadata.duration,
        thumbnailUrl: getPublicUrl(thumbnailKey),
        videoUrl: getPublicUrl(`${hlsBaseKey}/playlist.m3u8`),
        processedKey: hlsBaseKey,
        publishedAt: new Date(),
      },
    });

    console.log(`Video ${videoId} processed successfully`);
  } catch (error) {
    console.error(`Error processing video ${videoId}:`, error);
    
    await prisma.video.update({
      where: { id: videoId },
      data: {
        status: 'FAILED',
        processingError: error instanceof Error ? error.message : 'Unknown error',
      },
    });
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    await cleanupTempFiles(videoId);
  }
}
