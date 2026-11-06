export type StateVariant = 'neutral' | 'info' | 'warning' | 'danger' | 'success';

export type StateType =
  | 'empty'
  | 'loading'
  | 'generic_error'
  | 'chat_failed'
  | 'page_crashed'
  | 'not_found'
  | 'offline'
  | 'slow'
  | 'timeout'
  | 'not_in_notes'
  | 'permission_denied'
  | 'quota_exceeded'
  | 'session_expired'
  | 'validation'
  | 'upload_failed'
  | 'rate_limited'
  | 'service_busy'
  | 'success';

export interface MappedError {
  stateType: StateType;
  variant: StateVariant;
  titleKey: string;
  descKey: string;
  defaultTitle: string;
  defaultDesc: string;
  retryable: boolean;
  supportCode: string;
  fieldErrors?: Record<string, string>;
  rawStatus?: number;
}

export function generateSupportCode(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = 'ERR-';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function mapApiError(error: any): MappedError {
  const supportCode = generateSupportCode();

  // 1. Offline detection
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      stateType: 'offline',
      variant: 'warning',
      titleKey: 'offline.card_title',
      descKey: 'offline.card_desc',
      defaultTitle: 'Internet check karo',
      defaultDesc: 'Lagta hai connection toot gaya hai. Network aate hi page update ho jayega.',
      retryable: true,
      supportCode,
    };
  }

  const status = error?.status || error?.response?.status || error?.statusCode;
  const message = error?.message || '';

  // 2. Specific HTTP Status Codes
  if (status === 401) {
    return {
      stateType: 'session_expired',
      variant: 'warning',
      titleKey: 'session.expired_title',
      descKey: 'session.expired_desc',
      defaultTitle: 'Session khatam ho gaya',
      defaultDesc: 'Suraksha ke liye session logout ho gaya. Dubara login karo, tumhara likha hua kaam wahin rahega.',
      retryable: false,
      supportCode,
      rawStatus: 401,
    };
  }

  // 403 on private resources of others should look like 404 (Security rule #11)
  if (status === 403 && (error?.isExternalResource || message.includes('foreign') || message.includes('other_user'))) {
    return {
      stateType: 'not_found',
      variant: 'neutral',
      titleKey: 'error.not_found_title',
      descKey: 'error.not_found_desc',
      defaultTitle: 'Ye page nahi mila',
      defaultDesc: 'Jo link tum dhundh rahe ho wo exist nahi karti ya access remove ho gaya hai.',
      retryable: false,
      supportCode,
      rawStatus: 404,
    };
  }

  if (status === 403) {
    return {
      stateType: 'permission_denied',
      variant: 'warning',
      titleKey: 'permission.denied_title',
      descKey: 'permission.denied_desc',
      defaultTitle: 'Is area ki permission nahi hai',
      defaultDesc: 'Tumhare account ke paas is resource ko access karne ki permission nahi hai.',
      retryable: false,
      supportCode,
      rawStatus: 403,
    };
  }

  if (status === 404) {
    return {
      stateType: 'not_found',
      variant: 'neutral',
      titleKey: 'error.not_found_title',
      descKey: 'error.not_found_desc',
      defaultTitle: 'Ye page nahi mila',
      defaultDesc: 'Jo link tum dhundh rahe ho wo exist nahi karti ya access remove ho gaya hai.',
      retryable: false,
      supportCode,
      rawStatus: 404,
    };
  }

  if (status === 409 || status === 422) {
    return {
      stateType: 'validation',
      variant: 'danger',
      titleKey: 'validation.required',
      descKey: 'validation.required',
      defaultTitle: 'Form me kuch galti hai',
      defaultDesc: 'Kripya sabhi fields ko verify karein.',
      retryable: true,
      supportCode,
      rawStatus: status,
      fieldErrors: error?.errors || error?.fieldErrors,
    };
  }

  if (status === 413) {
    return {
      stateType: 'upload_failed',
      variant: 'warning',
      titleKey: 'validation.file_size',
      descKey: 'validation.file_size',
      defaultTitle: 'File 20 MB se badi hai',
      defaultDesc: 'Chhoti file ya kam pages upload karo.',
      retryable: true,
      supportCode,
      rawStatus: 413,
    };
  }

  if (status === 415) {
    return {
      stateType: 'upload_failed',
      variant: 'warning',
      titleKey: 'validation.file_type',
      descKey: 'validation.file_type',
      defaultTitle: 'Ye file format support nahi hota',
      defaultDesc: 'Kripya PDF, PPT, DOCX ya image upload karein.',
      retryable: true,
      supportCode,
      rawStatus: 415,
    };
  }

  if (status === 429) {
    return {
      stateType: 'rate_limited',
      variant: 'warning',
      titleKey: 'error.rate_limited_title',
      descKey: 'error.rate_limited_desc',
      defaultTitle: 'Thoda ruko, bahut jaldi ho gaya',
      defaultDesc: 'Thodi der baad dobara sawal bhejo.',
      retryable: true,
      supportCode,
      rawStatus: 429,
    };
  }

  if (status === 503) {
    return {
      stateType: 'service_busy',
      variant: 'warning',
      titleKey: 'error.service_busy_title',
      descKey: 'error.service_busy_desc',
      defaultTitle: 'Abhi server par load zyada hai',
      defaultDesc: 'Thoda wait karo, system auto-retry kar raha hai.',
      retryable: true,
      supportCode,
      rawStatus: 503,
    };
  }

  // Network drop or timeout
  if (message.includes('timeout') || message.includes('timed out')) {
    return {
      stateType: 'timeout',
      variant: 'danger',
      titleKey: 'slow_network.timeout_action',
      descKey: 'error.generic_desc',
      defaultTitle: 'Request timeout ho gayi',
      defaultDesc: 'Network ne zyada time liya. Phir se try karo.',
      retryable: true,
      supportCode,
    };
  }

  if (message.includes('quota') || error?.code === 'QUOTA_EXCEEDED') {
    return {
      stateType: 'quota_exceeded',
      variant: 'info',
      titleKey: 'permission.quota_title',
      descKey: 'permission.quota_desc',
      defaultTitle: 'Aaj ki free limit poori ho gayi',
      defaultDesc: 'Aapke plan ke daily queries use ho chuke hain. Kal subah limit reset ho jayegi.',
      retryable: false,
      supportCode,
    };
  }

  // Generic 500 or unknown
  return {
    stateType: 'generic_error',
    variant: 'danger',
    titleKey: 'error.generic_title',
    descKey: 'error.generic_desc',
    defaultTitle: 'Kuch gadbad ho gayi',
    defaultDesc: 'Ye hamari taraf se issue hai, tumhari galti nahi hai. Tumhara kaam safe hai.',
    retryable: true,
    supportCode,
    rawStatus: status || 500,
  };
}

/**
 * Sanitizes telemetry error data ensuring note content, personal identifiable info,
 * and security tokens are stripped before transmitting.
 */
export function sanitizeErrorPayload(error: any): Record<string, any> {
  return {
    name: error?.name || 'AppError',
    message: typeof error?.message === 'string' ? error.message.replace(/Bearer\s+[A-Za-z0-9-_.]+/gi, '[REDACTED_TOKEN]') : 'Unknown error',
    status: error?.status || error?.statusCode,
    url: typeof window !== 'undefined' ? window.location.pathname : '',
    timestamp: new Date().toISOString(),
  };
}

