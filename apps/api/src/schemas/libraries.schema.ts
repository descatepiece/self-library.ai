// src/schemas/libraries.schema.ts
import { z } from 'zod';
import { objectIdSchema, paginationSchema } from './common.schema';

export const createLibrarySchema = z
  .object({
    name: z.string().min(1).max(100).trim(),
    description: z.string().max(500).trim().optional(),
  })
  .strict();

export const updateLibrarySchema = z
  .object({
    name: z.string().min(1).max(100).trim().optional(),
    description: z.string().max(500).trim().optional(),
  })
  .strict();

export const libraryParamsSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const listLibrariesQuerySchema = paginationSchema;

export const libraryResponseSchema = z
  .object({
    _id: z.string(),
    name: z.string(),
    description: z.string().optional(),
    createdAt: z.string(),
    documentCount: z.number().optional(),
  })
  .strict();

export type CreateLibraryInput = z.infer<typeof createLibrarySchema>;
export type UpdateLibraryInput = z.infer<typeof updateLibrarySchema>;
