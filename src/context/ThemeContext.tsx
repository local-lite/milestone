import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, useColorScheme as useNativeColorScheme } from 'react-native';
import * as SQLite from 'expo-sqlite';
import {
  ColorScheme,
  DARK_COLORS,
  getTheme,
  LIGHT_COLORS,
  setActiveThemeColors,
  ThemeColors,
  ThemeMode,
} from '../constants/theme';

export interface ThemeContextValue {
  themeMode: ThemeMode;
  colorScheme: ColorScheme;
  isDark: boolean;
  colors: ThemeColors;
  theme: ReturnType<typeof getTheme>;
  setThemeMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getPreferencesDb(): SQLite.SQLiteDatabase | null {
  try {
    const db = SQLite.openDatabaseSync('milestone_preferences.db');
    db.execSync('CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY, value TEXT);');
    return db;
  } catch {
    return null;
  }
}

function loadPersistedThemeMode(): ThemeMode {
  try {
    const db = getPreferencesDb();
    if (db) {
      const row = db.getFirstSync<{ value: string }>(
        'SELECT value FROM preferences WHERE key = ?;',
        ['theme_mode']
      );
      if (row?.value === 'light' || row?.value === 'dark' || row?.value === 'device') {
        return row.value as ThemeMode;
      }
    }
  } catch {
    // Fallback to device preference
  }
  return 'device';
}

function savePersistedThemeMode(mode: ThemeMode) {
  try {
    const db = getPreferencesDb();
    if (db) {
      db.runSync(
        'INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value;',
        ['theme_mode', mode]
      );
    }
  } catch {
    // Non-fatal
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemColorScheme = useNativeColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => loadPersistedThemeMode());

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    savePersistedThemeMode(mode);
  };

  const activeColorScheme: ColorScheme = useMemo(() => {
    if (themeMode === 'light') return 'light';
    if (themeMode === 'dark') return 'dark';
    return systemColorScheme === 'dark' ? 'dark' : 'light';
  }, [themeMode, systemColorScheme]);

  const isDark = activeColorScheme === 'dark';
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;
  const theme = useMemo(() => getTheme(activeColorScheme), [activeColorScheme]);

  // Keep global THEME.colors in sync so any static/fallback readers also get current palette
  useEffect(() => {
    setActiveThemeColors(colors);
  }, [colors]);

  const value: ThemeContextValue = useMemo(
    () => ({
      themeMode,
      colorScheme: activeColorScheme,
      isDark,
      colors,
      theme,
      setThemeMode,
    }),
    [themeMode, activeColorScheme, isDark, colors, theme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
