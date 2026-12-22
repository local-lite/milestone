import 'react-native-get-random-values';
import { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { AppProvider, useApp } from '../context/AppContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { setupNotificationChannels } from '../services/notificationService';
import { checkForAppUpdate } from '../services/inAppUpdateService';
import {
  getPendingInviteCodeSync,
  hydrateSettings,
  setPendingInviteCodeSync,
} from '../services/settingsService';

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

  // Set up Android notification channels early
  useEffect(() => {
    setupNotificationChannels();
  }, []);

  // Background in-app update check on startup (Google Play Core)
  useEffect(() => {
    const timer = setTimeout(() => {
      checkForAppUpdate({ mode: 'FLEXIBLE', silent: true }).catch(() => {});
    }, 4000);
    return () => clearTimeout(timer);
  }, []);

  // Listen for user interaction with notifications to navigate to appropriate tab
  useEffect(() => {
    const handleResponse = (response: Notifications.NotificationResponse) => {
      const url = response.notification.request.content.data?.url;
      if (typeof url === 'string') {
        router.push(url as any);
        Notifications.clearLastNotificationResponse();
      }
    };

    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) {
        handleResponse(response);
      }
    });

    const subscription =
      Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => {
      subscription.remove();
    };
  }, [router]);

  useEffect(() => {
    if (isLoadingAuth) return;

    const inLogin = segments[0] === 'login';
    const inJoin = (segments[0] as string) === 'join';

    const timer = setTimeout(() => {
      if (!isSignedIn && !inLogin && !inJoin) {
        try {
          if (router.canDismiss()) {
            router.dismissAll();
          }
        } catch {}
        router.replace('/login');
      } else if (isSignedIn && inLogin) {
        const pendingCode = getPendingInviteCodeSync();
        if (pendingCode) {
          setPendingInviteCodeSync(null);
          router.replace(`/join?code=${encodeURIComponent(pendingCode)}` as any);
        } else {
          router.replace('/(tabs)');
        }
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [isSignedIn, isLoadingAuth, segments, router]);

  return (
    <View
      style={[styles.rootContainer, { backgroundColor: colors.background }]}
    >
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen
          name="login"
          options={{ headerShown: false, animation: 'fade' }}
        />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="settings"
          options={{
            presentation: 'modal',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="join"
          options={{
            presentation: 'modal',
            headerShown: false,
          }}
        />
      </Stack>

      {isLoadingAuth && (
        <View
          style={[styles.splashOverlay, { backgroundColor: colors.background }]}
        >
          <View
            style={[styles.splashBadge, { backgroundColor: colors.primary }]}
          >
            <Ionicons name="heart" size={36} color={colors.onPrimary} />
          </View>
          <Text style={[styles.splashTitle, { color: colors.onSurface }]}>
            Milestone Health
          </Text>
          <Text
            style={[styles.splashSubtitle, { color: colors.onSurfaceVariant }]}
          >
            Child Growth &amp; Health Tracker
          </Text>
          <ActivityIndicator
            size="small"
            color={colors.primary}
            style={styles.spinner}
          />
        </View>
      )}
    </View>
  );
}

function RootApp() {
  const { isDark, colors } = useTheme();

  return (
    <View
      style={[styles.rootContainer, { backgroundColor: colors.background }]}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <NavigationGate />
    </View>
  );
}

export default function RootLayout() {
  const [settingsReady, setSettingsReady] = useState(false);

  // Load preferences from the local-lite KV store before any provider reads them.
  useEffect(() => {
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        setSettingsReady(true);
      }
    };
    hydrateSettings().then(finish, finish);
    const timer = setTimeout(finish, 3000);
    return () => clearTimeout(timer);
  }, []);

  if (!settingsReady) return null;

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
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    zIndex: 9999,
  },
  splashBadge: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  splashTitle: {
    fontSize: 24,
    fontWeight: '800',
  },
  splashSubtitle: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  spinner: {
    marginTop: 24,
  },
});
