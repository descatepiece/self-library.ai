import { useState, useEffect, useCallback } from 'react';

const DRAFT_PREFIX = 'selflib_draft_';

export function useSessionGuard() {
  const [isSessionExpired, setIsSessionExpired] = useState(false);

  useEffect(() => {
    // 1. Listen for custom auth expired event triggered by API interceptor
    const handleAuthExpired = () => {
      setIsSessionExpired(true);
    };

    // 2. Listen for cross-tab sign out
    const handleStorageChange = (e: StorageEvent) => {
      if ((e.key === 'selflib_active_user' || e.key === 'self_library_user') && !e.newValue) {
        setIsSessionExpired(true);
      }
    };

    window.addEventListener('self_library_session_expired', handleAuthExpired);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('self_library_session_expired', handleAuthExpired);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const saveDraft = useCallback((key: string, data: any) => {
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(`${DRAFT_PREFIX}${key}`, JSON.stringify({
          data,
          updatedAt: new Date().toISOString(),
        }));
      }
    } catch {}
  }, []);

  const getDraft = useCallback(<T>(key: string): T | null => {
    try {
      if (typeof window !== 'undefined') {
        const item = sessionStorage.getItem(`${DRAFT_PREFIX}${key}`);
        if (!item) return null;
        const parsed = JSON.parse(item);
        return parsed.data as T;
      }
    } catch {}
    return null;
  }, []);

  const clearDraft = useCallback((key: string) => {
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(`${DRAFT_PREFIX}${key}`);
      }
    } catch {}
  }, []);

  const dismissExpiry = useCallback(() => {
    setIsSessionExpired(false);
  }, []);

  return {
    isSessionExpired,
    setIsSessionExpired,
    saveDraft,
    getDraft,
    clearDraft,
    dismissExpiry,
  };
}

