import { z } from 'zod';

export const bookingRequestSchema = z.object({
  businessSlug: z.string().min(2),
  token: z.string().min(16),
  serviceId: z.string().uuid(),
  staffId: z.string().uuid().optional(),
  startAt: z.string().datetime(),
  name: z.string().min(2),
  phoneE164: z.string().regex(/^\+[1-9]\d{7,14}$/),
  email: z.string().email().optional()
});
