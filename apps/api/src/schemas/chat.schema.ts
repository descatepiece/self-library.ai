// src/schemas/chat.schema.ts
import { z } from 'zod';
import { objectIdSchema } from './common.schema';

export const chatRequestSchema = z
  .object({
    libraryId: objectIdSchema,
    documentIds: z.array(objectIdSchema).max(10).optional(),
    conversationId: objectIdSchema.optional(),
    question: z.string().min(1).max(2000).trim(),
    mode: z.enum(['strict', 'extended']).default('strict'),
    answerLanguage: z.string().min(2).max(20).default('hinglish'),
    style: z.enum(['concise', 'detailed', 'explain-like-5']).default('detailed'),
  })
  .strict();

export const conversationParamsSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const listConversationsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();

export const citationSchema = z
  .object({
    chunkId: z.string(),
    documentId: z.string(),
    page: z.number().optional(),
    snippet: z.string(),
  })
  .strict();

export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type Citation = z.infer<typeof citationSchema>;
