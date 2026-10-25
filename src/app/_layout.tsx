import 'react-native-get-random-values';
import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as SplashScreen from 'expo-splash-screen';
import { AppProvider, useApp } from '../context/AppContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { THEME } from '../constants/theme';

// Prevent native splash screen from hiding before assets/initial state are ready
SplashScreen.preventAutoHideAsync().catch(() => {});

function NavigationGate() {
  const { isSignedIn, isLoadingAuth } = useApp();
  const { colors } = useTheme();
  const segments = useSegments();
  const router = useRouter();

  // Hide the native splash screen as soon as auth loading is resolved
  useEffect(() => {
    if (!isLoadingAuth) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isLoadingAuth]);

  // Guaranteed fallback: dismiss native splash after max 2 seconds regardless of state
  useEffect(() => {
    const timer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (isLoadingAuth) return;

    const inLogin = segments[0] === 'login';

    const timer = setTimeout(() => {
      if (!isSignedIn && !inLogin) {
        router.replace('/login');
      } else if (isSignedIn && inLogin) {
        router.replace('/(tabs)');
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [isSignedIn, isLoadingAuth, segments, router]);

  return (
    <View style={[styles.rootContainer, { backgroundColor: colors.background }]}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="login" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="settings"
          options={{
            presentation: 'modal',
            headerShown: false,
          }}
        />
      </Stack>

      {isLoadingAuth && (
        <View style={[styles.splashOverlay, { backgroundColor: colors.background }]}>
          <View style={[styles.splashBadge, { backgroundColor: colors.primary }]}>
            <Ionicons name="heart" size={36} color="#FFFFFF" />
          </View>
          <Text style={[styles.splashTitle, { color: colors.textPrimary }]}>Kinder Health</Text>
          <Text style={[styles.splashSubtitle, { color: colors.textSecondary }]}>Pediatric Development & Health Surveillance</Text>
          <ActivityIndicator size="small" color={colors.primary} style={styles.spinner} />
        </View>
      )}
    </View>
  );
}

function RootApp() {
  const { isDark, colors } = useTheme();

  return (
    <View style={[styles.rootContainer, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <NavigationGate />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppProvider>
          <RootApp />
        </AppProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
  splashOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: THEME.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    zIndex: 9999,
  },
  splashBadge: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...THEME.shadows.card,
  },
  splashTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  splashSubtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  spinner: {
    marginTop: 24,
  },
});
