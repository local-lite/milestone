import React, { useEffect } from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { THEME } from '../constants/theme';

export default function OAuthCallbackScreen() {
  const router = useRouter();

  useEffect(() => {
    // If opened in a web popup, maybeCompleteAuthSession sends URL to opener and closes popup
    WebBrowser.maybeCompleteAuthSession();

    // In case of full page redirect in same window, navigate back to app root
    const timer = setTimeout(() => {
      router.replace('/(tabs)');
    }, 800);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={THEME.colors.primary} />
      <Text style={styles.text}>Completing secure sign in...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.background,
    padding: 24,
  },
  text: {
    marginTop: 16,
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.textSecondary,
    fontWeight: '600',
  },
});
