import { z } from 'zod';

export const listTopicsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  subject: z.string().trim().min(1).toLowerCase().optional(),
  category: z.string().trim().min(1).optional(),
  search: z.string().trim().max(100).optional()
});

export const topicSlugParamSchema = z.object({
  slug: z.string().trim().min(1).toLowerCase()
});

export type ListTopicsQuery = z.infer<typeof listTopicsQuerySchema>;
