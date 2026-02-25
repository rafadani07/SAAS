import { z } from 'zod';

export const timeclockEventSchema = z.object({
  businessSlug: z.string().min(2),
  token: z.string().min(16),
  staffId: z.string().uuid(),
  action: z.enum(['IN', 'OUT', 'BREAK_START', 'BREAK_END']),
  pin: z.string().min(4).max(6).optional(),
  source: z.enum(['QR', 'APP']).default('QR')
});
