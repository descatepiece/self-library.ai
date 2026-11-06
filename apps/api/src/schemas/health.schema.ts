import { z } from 'zod';

export const healthQuerySchema = z.object({}).strict();

export const healthResponseSchema = z
  .object({
    ok: z.boolean(),
  })
  .strict();

export const readyResponseSchema = z
  .object({
    ok: z.boolean(),
  })
  .strict();

export type HealthResponse = z.infer<typeof healthResponseSchema>;
