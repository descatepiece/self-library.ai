// src/schemas/tests.schema.ts
import { z } from 'zod';
import { objectIdSchema } from './common.schema';

export const listTestsQuerySchema = z
  .object({
    libraryId: objectIdSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();

export const generateTestSchema = z
  .object({
    libraryId: objectIdSchema,
    documentIds: z.array(objectIdSchema).max(10).optional(),
    title: z.string().min(1).max(200).trim().optional(),
    language: z.string().min(2).max(20).default('hinglish'),
    difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
    questionCount: z.number().int().min(1).max(50).default(10),
    types: z
      .array(z.enum(['mcq', 'short', 'long']))
      .min(1)
      .default(['mcq']),
    timeLimitSeconds: z.number().int().min(60).max(7200).default(1800),
  })
  .strict();

export const testParamsSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const createAttemptSchema = z.object({}).strict();

export const updateAttemptSchema = z
  .object({
    answers: z
      .array(
        z
          .object({
            questionId: z.string(),
            response: z.string().max(5000).optional(),
            chosenIndex: z.number().int().min(0).max(5).optional(),
          })
          .strict()
      )
      .min(1)
      .max(50),
  })
  .strict();

export const attemptParamsSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const submitAttemptSchema = z.object({}).strict();

export const questionSchema = z
  .object({
    type: z.enum(['mcq', 'short', 'long']),
    question: z.string(),
    options: z.array(z.string()).optional(),
    correctIndex: z.number().optional(),
    answer: z.string().optional(),
    rubric: z.string().optional(),
    explanation: z.string().optional(),
    topic: z.string().optional(),
    sourceChunkIds: z.array(z.string()),
  })
  .strict();

export type GenerateTestInput = z.infer<typeof generateTestSchema>;
export type UpdateAttemptInput = z.infer<typeof updateAttemptSchema>;
export type QuestionDef = z.infer<typeof questionSchema>;
