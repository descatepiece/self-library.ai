// src/schemas/me.schema.ts
import { z } from 'zod';

export const meQuerySchema = z.object({}).strict();

export const updateProfileSchema = z
  .object({
    name: z.string().min(1).max(100).trim().optional(),
    preferredLanguage: z
      .enum(['hinglish', 'english', 'hindi', 'marathi', 'kannada', 'en', 'hi', 'mr', 'kn'])
      .optional(),
  })
  .strict();

export const profileResponseSchema = z
  .object({
    _id: z.string(),
    email: z.string(),
    name: z.string().optional(),
    preferredLanguage: z.string(),
    plan: z.string(),
    isMinor: z.boolean().optional(),
    createdAt: z.string(),
  })
  .strict();

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
