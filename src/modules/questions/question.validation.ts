import { z } from 'zod';

const booleanString = z
  .enum(['true', 'false'])
  .transform((v) => v === 'true')
  .optional();

export const listQuestionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(1),
  subject: z.string().trim().min(1).toLowerCase().optional(),
  topic: z.string().trim().min(1).toLowerCase().optional(),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
  search: z.string().trim().max(200).optional(),
  includeReview: booleanString,
  hideAnswer: booleanString
});

export const questionIdParamSchema = z.object({
  questionId: z.string().trim().min(1)
});

export const getQuestionQuerySchema = z.object({
  hideAnswer: booleanString
});

export const checkAnswerBodySchema = z.object({
  selectedOption: z.enum(['A', 'B', 'C', 'D', 'E'])
});

export type ListQuestionsQuery = z.infer<typeof listQuestionsQuerySchema>;
export type GetQuestionQuery = z.infer<typeof getQuestionQuerySchema>;
export type CheckAnswerBody = z.infer<typeof checkAnswerBodySchema>;
