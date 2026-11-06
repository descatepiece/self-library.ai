// src/schemas/uploads.schema.ts
import { z } from 'zod';
import { objectIdSchema } from './common.schema';

const ALLOWED_MIMES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/markdown',
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

export const initiateUploadSchema = z
  .object({
    libraryId: objectIdSchema,
    filename: z.string().min(1).max(255).trim(),
    mime: z.enum(ALLOWED_MIMES),
    sizeBytes: z.number().int().positive(),
    sha256: z.string().regex(/^[a-f0-9]{64}$/i, 'Invalid SHA-256'),
  })
  .strict();

export const completeUploadParamsSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const completeUploadSchema = z.object({}).strict();

export const uploadBlobParamsSchema = z
  .object({
    key: z
      .string()
      .min(1)
      .max(512)
      .regex(/^[A-Za-z0-9._\-\/]+$/, 'Invalid storage key'),
  })
  .strict();

export type InitiateUploadInput = z.infer<typeof initiateUploadSchema>;
