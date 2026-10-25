import React, { createContext, useContext, useMemo, useState } from 'react';
import { Appearance, useColorScheme as useNativeColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import * as SQLite from 'expo-sqlite';
import {
  darkTheme,
  lightTheme,
  type AppTheme,
  type AppThemeColors,
  type ThemeMode,
} from '../constants/theme';

export interface ThemeContextValue {
  themeMode: ThemeMode;
  theme: AppTheme;
  colors: AppThemeColors;
  isDark: boolean;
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
    // Non-fatal fallback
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
  const nativeScheme = useNativeColorScheme();
  const systemScheme = nativeScheme ?? Appearance.getColorScheme() ?? 'light';
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => loadPersistedThemeMode());

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    savePersistedThemeMode(mode);
  };

  const isDark = useMemo(() => {
    if (themeMode === 'light') return false;
    if (themeMode === 'dark') return true;
    return systemScheme === 'dark';
  }, [themeMode, systemScheme]);

  const theme: AppTheme = isDark ? darkTheme : lightTheme;

  const value: ThemeContextValue = useMemo(
    () => ({
      themeMode,
      theme,
      colors: theme.colors,
      isDark,
      setThemeMode,
    }),
    [themeMode, theme, isDark]
  );

  return (
    <ThemeContext.Provider value={value}>
      <PaperProvider theme={theme}>{children}</PaperProvider>
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
