import type React from 'react';
import { createContext, useContext, useMemo, useState } from 'react';
import {
  Appearance,
  useColorScheme as useNativeColorScheme,
} from 'react-native';
import { PaperProvider } from 'react-native-paper';
import {
  darkTheme,
  lightTheme,
  type AppTheme,
  type AppThemeColors,
  type ThemeMode,
} from '../constants/theme';
import {
  getThemeModeSync,
  setThemeModeSync,
} from '../services/settingsService';

export interface ThemeContextValue {
  themeMode: ThemeMode;
  theme: AppTheme;
  colors: AppThemeColors;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const nativeScheme = useNativeColorScheme();
  const systemScheme = nativeScheme ?? Appearance.getColorScheme() ?? 'light';
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() =>
    getThemeModeSync(),
  );

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    setThemeModeSync(mode);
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
    [themeMode, theme, isDark],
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
