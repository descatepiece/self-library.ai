// src/lib/errors.ts

export enum ErrorCode {
  // Generic
  INTERNAL = 'INTERNAL',
  NOT_FOUND = 'NOT_FOUND',
  BAD_REQUEST = 'BAD_REQUEST',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  RATE_LIMITED = 'RATE_LIMITED',
  CONFLICT = 'CONFLICT',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',

  // Auth
  SESSION_EXPIRED = 'SESSION_EXPIRED',
  INVALID_TOKEN = 'INVALID_TOKEN',
  FRESH_SESSION_REQUIRED = 'FRESH_SESSION_REQUIRED',

  // Libraries
  LIBRARY_LIMIT_REACHED = 'LIBRARY_LIMIT_REACHED',

  // Documents / uploads
  FILE_TOO_LARGE = 'FILE_TOO_LARGE',
  UNSUPPORTED_FILE = 'UNSUPPORTED_FILE',
  FILE_LIMIT_REACHED = 'FILE_LIMIT_REACHED',
  DUPLICATE_FILE = 'DUPLICATE_FILE',
  UPLOAD_NOT_FOUND = 'UPLOAD_NOT_FOUND',
  UPLOAD_NOT_COMPLETE = 'UPLOAD_NOT_COMPLETE',

  // Ingestion errors
  TOO_LARGE = 'TOO_LARGE',
  UNSUPPORTED = 'UNSUPPORTED',
  UNREADABLE_SCAN = 'UNREADABLE_SCAN',
  UNSAFE_FILE = 'UNSAFE_FILE',
  EMBED_FAILED = 'EMBED_FAILED',

  // Chat
  QUESTION_LIMIT_REACHED = 'QUESTION_LIMIT_REACHED',
  NOT_IN_NOTES = 'NOT_IN_NOTES',
  AI_UNAVAILABLE = 'AI_UNAVAILABLE',
  AI_KILL_SWITCH = 'AI_KILL_SWITCH',

  // Tests
  TEST_LIMIT_REACHED = 'TEST_LIMIT_REACHED',
  TEST_ALREADY_SUBMITTED = 'TEST_ALREADY_SUBMITTED',

  // Notes
  NOTES_GENERATION_FAILED = 'NOTES_GENERATION_FAILED',

  // Quota
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
  OCR_LIMIT_REACHED = 'OCR_LIMIT_REACHED',

  // Jobs
  JOB_NOT_FOUND = 'JOB_NOT_FOUND',
  JOB_ALREADY_RUNNING = 'JOB_ALREADY_RUNNING',
}

const STATUS_MAP: Record<string, number> = {
  [ErrorCode.INTERNAL]: 500,
  [ErrorCode.NOT_FOUND]: 404,
  [ErrorCode.BAD_REQUEST]: 400,
  [ErrorCode.VALIDATION_ERROR]: 400,
  [ErrorCode.UNAUTHORIZED]: 401,
  [ErrorCode.FORBIDDEN]: 403,
  [ErrorCode.RATE_LIMITED]: 429,
  [ErrorCode.CONFLICT]: 409,
  [ErrorCode.SERVICE_UNAVAILABLE]: 503,
  [ErrorCode.SESSION_EXPIRED]: 401,
  [ErrorCode.INVALID_TOKEN]: 401,
  [ErrorCode.FRESH_SESSION_REQUIRED]: 403,
  [ErrorCode.LIBRARY_LIMIT_REACHED]: 403,
  [ErrorCode.FILE_TOO_LARGE]: 413,
  [ErrorCode.UNSUPPORTED_FILE]: 415,
  [ErrorCode.FILE_LIMIT_REACHED]: 403,
  [ErrorCode.DUPLICATE_FILE]: 409,
  [ErrorCode.UPLOAD_NOT_FOUND]: 404,
  [ErrorCode.UPLOAD_NOT_COMPLETE]: 400,
  [ErrorCode.QUESTION_LIMIT_REACHED]: 429,
  [ErrorCode.NOT_IN_NOTES]: 404,
  [ErrorCode.AI_UNAVAILABLE]: 503,
  [ErrorCode.AI_KILL_SWITCH]: 503,
  [ErrorCode.TEST_LIMIT_REACHED]: 429,
  [ErrorCode.TEST_ALREADY_SUBMITTED]: 409,
  [ErrorCode.NOTES_GENERATION_FAILED]: 500,
  [ErrorCode.QUOTA_EXCEEDED]: 429,
  [ErrorCode.OCR_LIMIT_REACHED]: 429,
  [ErrorCode.JOB_NOT_FOUND]: 404,
  [ErrorCode.JOB_ALREADY_RUNNING]: 409,
};

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(code: ErrorCode, message: string, statusCode?: number) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode ?? STATUS_MAP[code] ?? 500;
    this.isOperational = true;
    Object.setPrototypeOf(this, AppError.prototype);
  }

  static notFound(message = 'Resource not found'): AppError {
    return new AppError(ErrorCode.NOT_FOUND, message);
  }

  static badRequest(message = 'Bad request'): AppError {
    return new AppError(ErrorCode.BAD_REQUEST, message);
  }

  static unauthorized(message = 'Authentication required'): AppError {
    return new AppError(ErrorCode.UNAUTHORIZED, message);
  }

  static forbidden(message = 'Access denied'): AppError {
    return new AppError(ErrorCode.FORBIDDEN, message);
  }

  static internal(message = 'Internal server error'): AppError {
    return new AppError(ErrorCode.INTERNAL, message);
  }

  static quotaExceeded(message = 'Quota exceeded'): AppError {
    return new AppError(ErrorCode.QUOTA_EXCEEDED, message);
  }
}
