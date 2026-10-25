import { Appearance } from 'react-native';

export type ThemeMode = 'device' | 'light' | 'dark';
export type ColorScheme = 'light' | 'dark';

export const LIGHT_COLORS = {
  // Medical-grade sleek slate palette
  background: '#F8FAFC',
  cardBackground: '#FFFFFF',
  surfaceSubtle: '#F1F5F9',
  surfaceMuted: '#E2E8F0',

  // High contrast slate typography
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  textInverted: '#FFFFFF',

  // Medical Accent Colors
  primary: '#0284C7', // Clinical Sky Blue
  primaryDark: '#0369A1',
  primaryLight: '#E0F2FE',

  teal: '#0D9488', // Pediatric Teal
  tealLight: '#CCFBF1',

  success: '#16A34A', // Healthy Green
  successLight: '#DCFCE7',

  warning: '#D97706', // Alert Amber
  warningLight: '#FEF3C7',

  danger: '#E11D48', // High alert Rose
  dangerLight: '#FFE4E6',

  purple: '#7C3AED',
  purpleLight: '#F3E8FF',

  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  divider: '#EDF2F7',
};

export const DARK_COLORS: typeof LIGHT_COLORS = {
  // Deep medical slate dark palette
  background: '#0B1120',
  cardBackground: '#1E293B',
  surfaceSubtle: '#151F32',
  surfaceMuted: '#334155',

  // High-contrast clean white & readable slate typography
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textInverted: '#0F172A',

  // Clinical accents tuned for dark contrast
  primary: '#38BDF8',
  primaryDark: '#0284C7',
  primaryLight: '#082F49',

  teal: '#2DD4BF',
  tealLight: '#134E4A',

  success: '#4ADE80',
  successLight: '#14532D',

  warning: '#FBBF24',
  warningLight: '#78350F',

  danger: '#FB7185',
  dangerLight: '#881337',

  purple: '#C084FC',
  purpleLight: '#581C87',

  border: '#2A364F',
  borderStrong: '#475569',
  divider: '#1E293B',
};

export type ThemeColors = typeof LIGHT_COLORS;

import { MD3LightTheme, MD3DarkTheme, type MD3Theme } from 'react-native-paper';

export const PaperLightTheme: MD3Theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: LIGHT_COLORS.primary,
    onPrimary: '#FFFFFF',
    primaryContainer: LIGHT_COLORS.primaryLight,
    onPrimaryContainer: LIGHT_COLORS.primaryDark,
    background: LIGHT_COLORS.background,
    onBackground: LIGHT_COLORS.textPrimary,
    surface: LIGHT_COLORS.cardBackground,
    onSurface: LIGHT_COLORS.textPrimary,
    surfaceVariant: LIGHT_COLORS.surfaceSubtle,
    onSurfaceVariant: LIGHT_COLORS.textSecondary,
    outline: LIGHT_COLORS.border,
    outlineVariant: LIGHT_COLORS.divider,
    error: LIGHT_COLORS.danger,
    errorContainer: LIGHT_COLORS.dangerLight,
    onError: '#FFFFFF',
    elevation: {
      ...MD3LightTheme.colors.elevation,
      level0: 'transparent',
      level1: LIGHT_COLORS.cardBackground,
      level2: LIGHT_COLORS.surfaceSubtle,
      level3: LIGHT_COLORS.cardBackground,
    },
  },
};

export const PaperDarkTheme: MD3Theme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: DARK_COLORS.primary,
    onPrimary: '#0F172A',
    primaryContainer: DARK_COLORS.primaryLight,
    onPrimaryContainer: '#E0F2FE',
    background: DARK_COLORS.background,
    onBackground: DARK_COLORS.textPrimary,
    surface: DARK_COLORS.cardBackground,
    onSurface: DARK_COLORS.textPrimary,
    surfaceVariant: DARK_COLORS.surfaceSubtle,
    onSurfaceVariant: DARK_COLORS.textSecondary,
    outline: DARK_COLORS.border,
    outlineVariant: DARK_COLORS.divider,
    error: DARK_COLORS.danger,
    errorContainer: DARK_COLORS.dangerLight,
    onError: '#FFFFFF',
    elevation: {
      ...MD3DarkTheme.colors.elevation,
      level0: 'transparent',
      level1: DARK_COLORS.cardBackground,
      level2: DARK_COLORS.surfaceSubtle,
      level3: '#243247',
    },
  },
};

export function getPaperTheme(scheme: ColorScheme = 'light'): MD3Theme {
  return scheme === 'dark' ? PaperDarkTheme : PaperLightTheme;
}

let currentActiveThemeColors: ThemeColors =
  Appearance.getColorScheme() === 'dark' ? DARK_COLORS : LIGHT_COLORS;

export function setActiveThemeColors(colors: ThemeColors) {
  currentActiveThemeColors = colors;
}

export function getActiveThemeColors(): ThemeColors {
  return currentActiveThemeColors;
}

export const getTheme = (scheme: ColorScheme = 'light') => {
  const isDark = scheme === 'dark';
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;
  const paperTheme = isDark ? PaperDarkTheme : PaperLightTheme;

  return {
    isDark,
    colors,
    paperTheme,
    typography: {
      fontFamily: {
        sans: 'System',
      },
      sizes: {
        xs: 11,
        sm: 13,
        base: 15,
        md: 17,
        lg: 20,
        xl: 24,
        xxl: 30,
      },
    },
    radii: {
      sm: 6,
      md: 10,
      lg: 14,
      xl: 20,
      full: 9999,
    },
    shadows: {
      subtle: {
        shadowColor: isDark ? '#000000' : '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isDark ? 0.3 : 0.04,
        shadowRadius: 6,
        elevation: 2,
      },
      card: {
        shadowColor: isDark ? '#000000' : '#0F172A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isDark ? 0.4 : 0.06,
        shadowRadius: 10,
        elevation: 3,
      },
      hover: {
        shadowColor: isDark ? '#000000' : '#0F172A',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: isDark ? 0.5 : 0.1,
        shadowRadius: 16,
        elevation: 5,
      },
    },
  };
};

export const THEME = {
  get colors() {
    return currentActiveThemeColors;
  },
  typography: {
    fontFamily: {
      sans: 'System',
    },
    sizes: {
      xs: 11,
      sm: 13,
      base: 15,
      md: 17,
      lg: 20,
      xl: 24,
      xxl: 30,
    },
  },
  radii: {
    sm: 6,
    md: 10,
    lg: 14,
    xl: 20,
    full: 9999,
  },
  get shadows() {
    const isDark = currentActiveThemeColors === DARK_COLORS;
    return {
      subtle: {
        shadowColor: isDark ? '#000000' : '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isDark ? 0.3 : 0.04,
        shadowRadius: 6,
        elevation: 2,
      },
      card: {
        shadowColor: isDark ? '#000000' : '#0F172A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isDark ? 0.4 : 0.06,
        shadowRadius: 10,
        elevation: 3,
      },
      hover: {
        shadowColor: isDark ? '#000000' : '#0F172A',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: isDark ? 0.5 : 0.1,
        shadowRadius: 16,
        elevation: 5,
      },
    };
  },
};
