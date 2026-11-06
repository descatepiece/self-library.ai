import React, { createContext, useContext, useState, useEffect } from 'react';
import hinglish from '../messages/hinglish.json';
import en from '../messages/en.json';
import hi from '../messages/hi.json';
import mr from '../messages/mr.json';
import kn from '../messages/kn.json';

export type SupportedLanguage = 'hinglish' | 'en' | 'hi' | 'mr' | 'kn';

const catalogs: Record<SupportedLanguage, any> = {
  hinglish,
  en,
  hi,
  mr,
  kn,
};

interface I18nContextType {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (path: string, fallback?: string) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function getNestedTranslation(obj: any, path: string): string | undefined {
  if (!obj) return undefined;
  const parts = path.split('.');
  let current = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

export function translate(path: string, lang: SupportedLanguage = 'hinglish', fallback?: string): string {
  const catalog = catalogs[lang] || catalogs.hinglish;
  const result = getNestedTranslation(catalog, path);
  if (result) return result;

  // Fallback to Hinglish if not found in specific dialect
  if (lang !== 'hinglish') {
    const fallbackHinglish = getNestedTranslation(catalogs.hinglish, path);
    if (fallbackHinglish) return fallbackHinglish;
  }

  return fallback || path;
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    const saved = localStorage.getItem('self_library_locale') as SupportedLanguage;
    if (saved && catalogs[saved]) return saved;
    return 'hinglish';
  });

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    localStorage.setItem('self_library_locale', lang);
  };

  const t = (path: string, fallback?: string) => translate(path, language, fallback);

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = (): I18nContextType => {
  const context = useContext(I18nContext);
  if (!context) {
    // Return standalone translator if context is not mounted
    return {
      language: 'hinglish',
      setLanguage: () => {},
      t: (path: string, fallback?: string) => translate(path, 'hinglish', fallback),
    };
  }
  return context;
};
