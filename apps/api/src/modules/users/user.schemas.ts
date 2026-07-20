import { z } from 'zod';

export const updateMeSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  image: z.string().url().nullable().optional(),
});

export const updateRoleSchema = z.object({
  role: z.enum(['USER', 'CREATOR', 'MODERATOR', 'ADMIN']),
});

export type UpdateMeInput = z.infer<typeof updateMeSchema>;
