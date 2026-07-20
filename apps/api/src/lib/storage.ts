import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../config/env';

const bucket = env.R2_BUCKET_NAME;

/** S3-compatible storage: Cloudflare R2 in prod, MinIO in local dev (via S3_ENDPOINT). */
const endpoint = env.S3_ENDPOINT ?? `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;

export const r2 = new S3Client({
  region: 'auto',
  endpoint,
  forcePathStyle: env.S3_FORCE_PATH_STYLE, // true for MinIO (path-style), false for R2
  credentials: {
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
  },
  // R2 doesn't accept the CRC32 checksum the SDK adds by default; without this,
  // presigned PUT URLs fail signature validation (the client can't send the signed checksum header).
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
});

export function publicUrl(key: string): string {
  return `${env.R2_PUBLIC_URL}/${key}`;
}

/** Deterministic key layout: everything for a video lives under videos/{id}/. */
export function originalKey(videoId: string, filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || 'mp4';
  return `videos/${videoId}/original.${ext}`;
}

export function videoPrefix(videoId: string): string {
  return `videos/${videoId}/`;
}

/** Presigned PUT URL the client uses to upload directly to R2 (bypasses the API body). */
export function presignUpload(key: string, contentType: string, expiresIn = 3600): Promise<string> {
  return getSignedUrl(
    r2,
    new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType }),
    { expiresIn },
  );
}

/** Delete every object under a prefix (used when a video is removed). */
export async function deletePrefix(prefix: string): Promise<number> {
  let deleted = 0;
  let token: string | undefined;
  do {
    const list = await r2.send(
      new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix, ContinuationToken: token }),
    );
    for (const obj of list.Contents ?? []) {
      if (obj.Key) {
        await r2.send(new DeleteObjectCommand({ Bucket: bucket, Key: obj.Key }));
        deleted += 1;
      }
    }
    token = list.IsTruncated ? list.NextContinuationToken : undefined;
  } while (token);
  return deleted;
}

/** Read-only credential/connectivity check. */
export async function checkConnection(): Promise<void> {
  await r2.send(new ListObjectsV2Command({ Bucket: bucket, MaxKeys: 1 }));
}
