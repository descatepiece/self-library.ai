const configuredBase = import.meta.env.VITE_API_BASE_URL;
export const API_BASE_URL =
  configuredBase !== undefined && configuredBase !== ''
    ? configuredBase.replace(/\/$/, '')
    : typeof window !== 'undefined' && window.location.hostname !== 'localhost' && !window.location.hostname.includes('127.0.0.1')
      ? 'https://self-library-api.onrender.com'
      : 'http://localhost:3001';

export function isLiveApi(): boolean {
  return import.meta.env.MODE !== 'test' && import.meta.env.VITE_USE_MOCK_API !== 'true';
}

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function emitSessionExpired(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('self_library_session_expired'));
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !(init.body instanceof Blob) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const code = data?.error?.code || 'INTERNAL';
    const message = data?.error?.message || response.statusText || 'Request failed';
    if (code === 'SESSION_EXPIRED' || (response.status === 401 && path !== '/v1/auth/signin' && path !== '/v1/auth/signup')) {
      emitSessionExpired();
    }
    throw new ApiError(code, message, response.status);
  }

  return data as T;
}
