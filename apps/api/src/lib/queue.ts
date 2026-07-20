import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { env } from '../config/env';

export const VIDEO_PROCESSING_QUEUE = 'video-processing';

/** Job payload the worker will consume. Kept minimal and stable. */
export interface VideoProcessingJob {
  videoId: string;
  originalKey: string;
  requestedBy: string;
}

// BullMQ requires maxRetriesPerRequest: null on the connection.
export const redisConnection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });

export const videoQueue = new Queue<VideoProcessingJob>(VIDEO_PROCESSING_QUEUE, {
  connection: redisConnection,
});

export async function enqueueVideoProcessing(data: VideoProcessingJob): Promise<void> {
  await videoQueue.add('process', data, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 30_000 },
    removeOnComplete: { age: 86_400 },
    removeOnFail: false,
  });
}
