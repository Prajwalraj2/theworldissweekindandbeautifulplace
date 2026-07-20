import { spawn } from 'child_process';

export interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
}

/** Run a command, rejecting with captured stderr on non-zero exit. */
function run(cmd: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args);
    let stderr = '';
    p.stderr.on('data', (d) => { stderr += d.toString(); });
    p.on('error', reject);
    p.on('close', (code) =>
      code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}: ${stderr.slice(-600)}`)),
    );
  });
}

export function ffprobe(input: string): Promise<VideoMetadata> {
  return new Promise((resolve, reject) => {
    const p = spawn('ffprobe', [
      '-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', input,
    ]);
    let out = '';
    let err = '';
    p.stdout.on('data', (d) => { out += d.toString(); });
    p.stderr.on('data', (d) => { err += d.toString(); });
    p.on('error', reject);
    p.on('close', (code) => {
      if (code !== 0) return reject(new Error(`ffprobe failed: ${err.slice(-400)}`));
      try {
        const data = JSON.parse(out);
        const v = (data.streams ?? []).find((s: { codec_type: string }) => s.codec_type === 'video');
        resolve({
          duration: Math.round(parseFloat(data.format?.duration ?? '0')),
          width: v?.width ?? 0,
          height: v?.height ?? 0,
        });
      } catch (e) {
        reject(e);
      }
    });
  });
}

export function extractThumbnail(input: string, output: string, atSeconds: number): Promise<void> {
  return run('ffmpeg', [
    '-y', '-ss', String(atSeconds), '-i', input,
    '-vframes', '1', '-vf', 'scale=640:-2', '-q:v', '3', output,
  ]);
}

/** Transcode to a single HLS rendition at the given height into outDir. */
export function transcodeHls(input: string, outDir: string, height: number): Promise<void> {
  return run('ffmpeg', [
    '-y', '-i', input,
    '-vf', `scale=-2:${height}`,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
    '-c:a', 'aac', '-b:a', '128k',
    '-hls_time', '6', '-hls_playlist_type', 'vod',
    '-hls_segment_filename', `${outDir}/seg_%03d.ts`,
    `${outDir}/playlist.m3u8`,
  ]);
}
