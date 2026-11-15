function resolveApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');
  const isBrowser = typeof window !== 'undefined';
  const isLocalHost = isBrowser && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  // If in browser on a production domain (e.g. Render, Vercel, or custom domain)
  if (isBrowser && !isLocalHost) {
    // If configured with an explicit remote URL, use it
    if (configured && !configured.includes('localhost') && !configured.includes('127.0.0.1')) {
      return configured;
    }
    // If served from Render or any domain hosting API + Web together, use current origin
    if (window.location.origin && (window.location.hostname.endsWith('.onrender.com') || !configured)) {
      return window.location.origin;
    }
    // Fallback to live Render backend
    return 'https://self-library-api.onrender.com';
  }

  // Local development fallback
  return configured || 'http://localhost:3001';
}

export const API_BASE_URL = resolveApiBaseUrl();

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

  // Pass session token if available in storage (cross-site fallback)
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('selflib_token');
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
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
    throw new ApiError(code, message, response.status);
  }

  return data as T;
}
