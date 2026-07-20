import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

const execAsync = promisify(exec);

export interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
  bitrate: number;
  codec: string;
}

export interface ProcessingResult {
  hlsPlaylistPath: string;
  hlsSegmentsDir: string;
  thumbnailPath: string;
  metadata: VideoMetadata;
}

export async function getVideoMetadata(inputPath: string): Promise<VideoMetadata> {
  const command = `ffprobe -v quiet -print_format json -show_format -show_streams "${inputPath}"`;
  
  const { stdout } = await execAsync(command);
  const data = JSON.parse(stdout);
  
  const videoStream = data.streams?.find((s: { codec_type: string }) => s.codec_type === 'video');
  const format = data.format;
  
  return {
    duration: Math.round(parseFloat(format?.duration || '0')),
    width: videoStream?.width || 0,
    height: videoStream?.height || 0,
    bitrate: parseInt(format?.bit_rate || '0', 10),
    codec: videoStream?.codec_name || 'unknown',
  };
}

export async function generateThumbnail(
  inputPath: string,
  outputPath: string,
  timeOffset = 1
): Promise<void> {
  const command = `ffmpeg -y -i "${inputPath}" -ss ${timeOffset} -vframes 1 -vf "scale=640:-1" -q:v 2 "${outputPath}"`;
  
  await execAsync(command);
}

export async function generateHls(
  inputPath: string,
  outputDir: string
): Promise<string> {
  await fs.mkdir(outputDir, { recursive: true });
  
  const playlistPath = path.join(outputDir, 'playlist.m3u8');
  const segmentPattern = path.join(outputDir, 'segment_%03d.ts');
  
  const command = `ffmpeg -y -i "${inputPath}" \
    -c:v libx264 -preset fast -crf 23 \
    -c:a aac -b:a 128k \
    -hls_time 6 \
    -hls_playlist_type vod \
    -hls_segment_filename "${segmentPattern}" \
    -f hls \
    "${playlistPath}"`;
  
  await execAsync(command);
  
  return playlistPath;
}

export async function compressVideo(
  inputPath: string,
  outputPath: string
): Promise<void> {
  const command = `ffmpeg -y -i "${inputPath}" \
    -c:v libx264 -preset fast -crf 23 \
    -c:a aac -b:a 128k \
    -movflags +faststart \
    "${outputPath}"`;
  
  await execAsync(command);
}

export async function processVideo(inputPath: string, videoId: string): Promise<ProcessingResult> {
  const tempDir = path.join(os.tmpdir(), `video-processing-${videoId}`);
  await fs.mkdir(tempDir, { recursive: true });
  
  try {
    const metadata = await getVideoMetadata(inputPath);
    
    const thumbnailPath = path.join(tempDir, 'thumbnail.jpg');
    const thumbnailTime = Math.min(1, metadata.duration / 2);
    await generateThumbnail(inputPath, thumbnailPath, thumbnailTime);
    
    const hlsDir = path.join(tempDir, 'hls');
    const hlsPlaylistPath = await generateHls(inputPath, hlsDir);
    
    return {
      hlsPlaylistPath,
      hlsSegmentsDir: hlsDir,
      thumbnailPath,
      metadata,
    };
  } catch (error) {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    throw error;
  }
}

export async function cleanupTempFiles(videoId: string): Promise<void> {
  const tempDir = path.join(os.tmpdir(), `video-processing-${videoId}`);
  await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
}
