import { mkdtemp, rm, mkdir, readdir, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';
import { downloadTo, uploadFile, publicUrl } from '../lib/storage';
import { ffprobe, extractThumbnail, transcodeHls } from '../lib/ffmpeg';

export interface VideoProcessingJob {
  videoId: string;
  originalKey: string;
  requestedBy: string;
}

// Rendition ladder (never upscale). Bitrates are rough targets for the master playlist.
const LADDER = [
  { h: 1080, b: 5_000_000 },
  { h: 720, b: 2_800_000 },
  { h: 480, b: 1_400_000 },
  { h: 360, b: 800_000 },
];

function even(n: number): number {
  return n % 2 === 0 ? n : n - 1;
}

function pickRungs(sourceHeight: number): { h: number; b: number }[] {
  const rungs = LADDER.filter((r) => r.h <= sourceHeight);
  if (rungs.length === 0) rungs.push({ h: even(sourceHeight) || 360, b: 800_000 });
  return rungs;
}

function keyFor(videoId: string, ...parts: string[]): string {
  return ['videos', videoId, ...parts].join('/');
}

export async function processVideo(job: VideoProcessingJob): Promise<void> {
  const { videoId, originalKey } = job;

  const video = await prisma.video.findUnique({ where: { id: videoId } });
  if (!video) throw new Error(`Video ${videoId} not found`);
  if (video.status === 'READY') {
    logger.info({ videoId }, 'already READY — skipping');
    return;
  }

  await prisma.video.update({ where: { id: videoId }, data: { status: 'PROCESSING', processingError: null } });

  const workDir = await mkdtemp(join(tmpdir(), `skb-${videoId}-`));
  try {
    // 1. download original
    const inputPath = join(workDir, 'original');
    await downloadTo(originalKey, inputPath);

    // 2. probe
    const meta = await ffprobe(inputPath);
    if (!meta.height || !meta.width) throw new Error('Could not read video dimensions');
    logger.info({ videoId, ...meta }, 'probed');

    // 3. thumbnail (mid-point)
    const thumbPath = join(workDir, 'thumbnail.jpg');
    await extractThumbnail(inputPath, thumbPath, Math.max(0, Math.floor(meta.duration / 2)));
    const thumbKey = keyFor(videoId, 'thumbnail.jpg');
    await uploadFile(thumbKey, thumbPath, 'image/jpeg');

    // 4. HLS renditions
    const rungs = pickRungs(meta.height);
    const variantLines: string[] = ['#EXTM3U', '#EXT-X-VERSION:3'];
    for (const rung of rungs) {
      const rungDir = join(workDir, `${rung.h}p`);
      await mkdir(rungDir, { recursive: true });
      await transcodeHls(inputPath, rungDir, rung.h);

      // upload this rendition's files
      const files = await readdir(rungDir);
      for (const f of files) {
        const ct = f.endsWith('.m3u8') ? 'application/vnd.apple.mpegurl' : 'video/mp2t';
        await uploadFile(keyFor(videoId, 'hls', `${rung.h}p`, f), join(rungDir, f), ct);
      }

      const w = even(Math.round((meta.width / meta.height) * rung.h));
      variantLines.push(`#EXT-X-STREAM-INF:BANDWIDTH=${rung.b},RESOLUTION=${w}x${rung.h}`);
      variantLines.push(`${rung.h}p/playlist.m3u8`);
    }

    // 5. master playlist
    const masterPath = join(workDir, 'master.m3u8');
    await writeFile(masterPath, variantLines.join('\n') + '\n');
    const masterKey = keyFor(videoId, 'hls', 'master.m3u8');
    await uploadFile(masterKey, masterPath, 'application/vnd.apple.mpegurl');

    // 6. mark READY + record renditions.
    // Auto-publish unless the video is awaiting moderation (untrusted uploads).
    const publishedAt = video.moderation === 'PENDING' ? null : new Date();
    await prisma.video.update({
      where: { id: videoId },
      data: {
        status: 'READY',
        duration: meta.duration,
        thumbnailUrl: publicUrl(thumbKey),
        hlsMasterUrl: publicUrl(masterKey),
        publishedAt,
        renditions: {
          deleteMany: {},
          create: rungs.map((r) => ({
            height: r.h,
            bitrate: r.b,
            playlistKey: keyFor(videoId, 'hls', `${r.h}p`, 'playlist.m3u8'),
          })),
        },
      },
    });
    logger.info({ videoId, rungs: rungs.map((r) => r.h) }, 'READY');
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

export async function markFailed(videoId: string, err: unknown): Promise<void> {
  const message = err instanceof Error ? err.message : 'Unknown error';
  await prisma.video
    .update({ where: { id: videoId }, data: { status: 'FAILED', processingError: message } })
    .catch(() => {});
}
