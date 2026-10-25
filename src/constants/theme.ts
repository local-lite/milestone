import { MD3DarkTheme, MD3LightTheme, useTheme } from 'react-native-paper';

export type ThemeMode = 'device' | 'light' | 'dark';

export const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#0284C7',
    primaryContainer: '#E0F2FE',
    onPrimary: '#FFFFFF',
    onPrimaryContainer: '#0369A1',

    secondary: '#0D9488',
    secondaryContainer: '#CCFBF1',
    onSecondary: '#FFFFFF',
    onSecondaryContainer: '#115E59',

    tertiary: '#7C3AED',
    tertiaryContainer: '#F3E8FF',
    onTertiary: '#FFFFFF',
    onTertiaryContainer: '#581C87',

    error: '#E11D48',
    errorContainer: '#FFE4E6',
    onError: '#FFFFFF',
    onErrorContainer: '#9F1239',

    background: '#F8FAFC',
    onBackground: '#0F172A',

    surface: '#FFFFFF',
    onSurface: '#0F172A',

    surfaceVariant: '#F1F5F9',
    onSurfaceVariant: '#94A3B8',

    outline: '#CBD5E1',
    outlineVariant: '#E2E8F0',

    elevation: {
      ...MD3LightTheme.colors.elevation,
      level0: 'transparent',
      level1: '#FFFFFF',
      level2: '#F8FAFC',
      level3: '#F1F5F9',
      level4: '#E2E8F0',
      level5: '#CBD5E1',
    },

    // Clinical semantic tokens
    success: '#16A34A',
    successContainer: '#DCFCE7',
    onSuccess: '#FFFFFF',
    onSuccessContainer: '#14532D',

    warning: '#D97706',
    warningContainer: '#FEF3C7',
    onWarning: '#FFFFFF',
    onWarningContainer: '#78350F',
  },
  roundness: 12,
};

export const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#38BDF8',
    primaryContainer: '#082F49',
    onPrimary: '#0F172A',
    onPrimaryContainer: '#BAE6FD',

    secondary: '#2DD4BF',
    secondaryContainer: '#134E4A',
    onSecondary: '#0F172A',
    onSecondaryContainer: '#99F6E4',

    tertiary: '#C084FC',
    tertiaryContainer: '#581C87',
    onTertiary: '#0F172A',
    onTertiaryContainer: '#E9D5FF',

    error: '#FB7185',
    errorContainer: '#881337',
    onError: '#0F172A',
    onErrorContainer: '#FFE4E6',

    background: '#0B1120',
    onBackground: '#F8FAFC',

    surface: '#1E293B',
    onSurface: '#F8FAFC',

    surfaceVariant: '#151F32',
    onSurfaceVariant: '#94A3B8',

    outline: '#475569',
    outlineVariant: '#2A364F',

    elevation: {
      ...MD3DarkTheme.colors.elevation,
      level0: 'transparent',
      level1: '#1E293B',
      level2: '#243247',
      level3: '#2D3D55',
      level4: '#334155',
      level5: '#3E4F69',
    },

    // Clinical semantic tokens
    success: '#4ADE80',
    successContainer: '#14532D',
    onSuccess: '#0F172A',
    onSuccessContainer: '#BBF7D0',

    warning: '#FBBF24',
    warningContainer: '#78350F',
    onWarning: '#0F172A',
    onWarningContainer: '#FEF08A',
  },
  roundness: 12,
};

export type AppTheme = typeof lightTheme;
export type AppThemeColors = AppTheme['colors'];

export const useAppTheme = () => useTheme<AppTheme>();
