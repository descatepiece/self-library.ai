import { ZodSchema, ZodError } from 'zod';
import { AppError, ErrorCode } from './errors';

export function parseWith<T>(schema: ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw zodToAppError(result.error);
  }
  return result.data;
}

export function zodToAppError(error: ZodError): AppError {
  const first = error.issues[0];
  const path = first?.path?.length ? first.path.join('.') + ': ' : '';
  const message = `${path}${first?.message ?? 'Invalid request'}`;
  return new AppError(ErrorCode.VALIDATION_ERROR, message);
}
