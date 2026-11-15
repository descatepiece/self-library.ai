// src/schemas/notes.schema.ts
import { z } from 'zod';
import { objectIdSchema } from './common.schema';

export const listNotesQuerySchema = z
  .object({
    libraryId: objectIdSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();

export const generateNotesSchema = z
  .object({
    libraryId: objectIdSchema,
    documentIds: z.array(objectIdSchema).max(10).optional(),
    kind: z.enum(['summary', 'detailed', 'notes', 'flashcards', 'formula_sheet', 'qa_sheet', 'outline']).default('summary'),
    language: z.string().min(2).max(20).default('hinglish'),
    title: z.string().min(1).max(200).trim().optional(),
    topicFocus: z.string().max(200).trim().optional(),
  })
  .strict();

export const updateNotesSchema = z
  .object({
    title: z.string().min(1).max(200).trim().optional(),
    contentMd: z.string().min(1),
  })
  .strict();

export const notesParamsSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const notesExportQuerySchema = z
  .object({
    format: z.enum(['pdf', 'docx']).default('pdf'),
  })
  .strict();

export type GenerateNotesInput = z.infer<typeof generateNotesSchema>;
