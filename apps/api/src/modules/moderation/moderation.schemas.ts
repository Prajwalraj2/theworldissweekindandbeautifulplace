import { z } from 'zod';

export const rejectSchema = z.object({
  reason: z.string().min(1, 'A rejection reason is required').max(500),
});
