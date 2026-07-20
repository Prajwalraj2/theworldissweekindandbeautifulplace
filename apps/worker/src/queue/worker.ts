import { Worker, type Job } from 'bullmq';
import IORedis from 'ioredis';
import { env } from '../config/env';
import { logger } from '../lib/logger';
import { processVideo, markFailed, type VideoProcessingJob } from '../pipeline/process-video';

export const VIDEO_PROCESSING_QUEUE = 'video-processing';

const connection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });

export const videoWorker = new Worker<VideoProcessingJob>(
  VIDEO_PROCESSING_QUEUE,
  async (job: Job<VideoProcessingJob>) => {
    logger.info({ jobId: job.id, videoId: job.data.videoId, attempt: job.attemptsMade + 1 }, 'processing');
    try {
      await processVideo(job.data);
    } catch (err) {
      const attempts = job.opts.attempts ?? 1;
      const isFinal = job.attemptsMade + 1 >= attempts;
      if (isFinal) await markFailed(job.data.videoId, err);
      throw err; // let BullMQ handle retry/backoff
    }
  },
  { connection, concurrency: env.WORKER_CONCURRENCY },
);

videoWorker.on('completed', (job) => logger.info({ jobId: job.id }, 'job completed'));
videoWorker.on('failed', (job, err) =>
  logger.error({ jobId: job?.id, videoId: job?.data?.videoId, err: err.message }, 'job failed'),
);

export async function closeWorker(): Promise<void> {
  await videoWorker.close();
  await connection.quit();
}
