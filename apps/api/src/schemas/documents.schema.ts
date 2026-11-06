// src/schemas/documents.schema.ts
import { z } from 'zod';
import { objectIdSchema, paginationSchema } from './common.schema';

export const listDocumentsQuerySchema = paginationSchema
  .extend({
    libraryId: objectIdSchema.optional(),
  })
  .strict();

export const documentParamsSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const documentStatusSchema = z.enum([
  'uploaded',
  'scanning',
  'processing',
  'ready',
  'failed',
  'rejected',
]);

export const documentResponseSchema = z
  .object({
    _id: z.string(),
    libraryId: z.string(),
    filename: z.string(),
    mime: z.string(),
    sizeBytes: z.number(),
    status: documentStatusSchema,
    errorCode: z.string().optional(),
    pageCount: z.number().optional(),
    detectedLanguage: z.string().optional(),
    createdAt: z.string(),
    updatedAt: z.string().optional(),
  })
  .strict();

export type DocumentStatus = z.infer<typeof documentStatusSchema>;
export type ListDocumentsQuery = z.infer<typeof listDocumentsQuerySchema>;
