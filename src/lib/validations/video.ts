import { z } from 'zod';

export const createVideoSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200, 'Title must be less than 200 characters'),
  description: z.string().max(2000, 'Description must be less than 2000 characters').optional().nullable(),
  originalKey: z.string().min(1, 'Original key is required'),
  originalFileName: z.string().min(1, 'Original filename is required'),
  fileSize: z.number().int().positive('File size must be positive'),
  categoryIds: z.array(z.string().cuid()).min(1, 'At least one category is required'),
});

export const updateVideoSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: z.string().max(2000).optional().nullable(),
  categoryIds: z.array(z.string().cuid()).min(1).optional(),
});

export type CreateVideoInput = z.infer<typeof createVideoSchema>;
export type UpdateVideoInput = z.infer<typeof updateVideoSchema>;
