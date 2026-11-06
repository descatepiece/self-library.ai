import { z } from 'zod';

export const ErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string(),
  }),
}).strict();

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

export const HealthStatusSchema = z.object({
  status: z.enum(['ok', 'degraded', 'unhealthy']),
  uptime: z.number().optional(),
  timestamp: z.string().optional(),
}).strict();

export type HealthStatus = z.infer<typeof HealthStatusSchema>;

export type LanguageCode =
  | 'hinglish'
  | 'en'
  | 'hi'
  | 'mr'
  | 'kn'
  | 'ta'
  | 'te'
  | 'bn'
  | 'gu';

export type AnswerStyle = 'short' | 'detailed' | 'simple' | 'exam-points';

