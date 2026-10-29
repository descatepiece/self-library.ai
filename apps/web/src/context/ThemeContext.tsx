import React, { createContext, useContext, useEffect, useState } from 'react';

export type AppTheme = 'black' | 'normal';

interface ThemeContextType {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<AppTheme>(() => {
    const saved = localStorage.getItem('self_library_app_theme');
    if (saved === 'black' || saved === 'normal') {
      return saved;
    }
    return 'black'; // Default to black mode as requested
  });

  const setTheme = (newTheme: AppTheme) => {
    setThemeState(newTheme);
    localStorage.setItem('self_library_app_theme', newTheme);
  };

  const toggleTheme = () => {
    setTheme(theme === 'black' ? 'normal' : 'black');
  };

  useEffect(() => {
    // Keep document attribute or class synchronized
    const root = document.documentElement;
    if (theme === 'black') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useAppTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useAppTheme must be used within a ThemeProvider');
  }
  return context;
};

