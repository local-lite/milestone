export const THEME = {
  colors: {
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
  shadows: {
    subtle: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 6,
      elevation: 2,
    },
    card: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 10,
      elevation: 3,
    },
    hover: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.1,
      shadowRadius: 16,
      elevation: 5,
    },
  },
};
