import React, { createContext, useContext, useState, useMemo } from 'react';
import { DARK_COLORS, LIGHT_COLORS, getStatusConfig } from './colors';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState('dark'); // 'dark' | 'light'

  const toggleTheme = () => {
    setMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const value = useMemo(() => {
    const isDark = mode === 'dark';
    const colors = isDark ? DARK_COLORS : LIGHT_COLORS;
    const statusConfig = getStatusConfig(colors);
    return { mode, isDark, toggleTheme, colors, statusConfig };
  }, [mode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme debe usarse dentro de ThemeProvider');
  }
  return ctx;
}