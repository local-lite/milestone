import { useEffect, useMemo } from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import type { AppThemeColors } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

export default function OAuthCallbackScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    WebBrowser.maybeCompleteAuthSession();

    const timer = setTimeout(() => {
      router.replace('/(tabs)');
    }, 800);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.text}>Completing secure sign in...</Text>
    </View>
  );
}

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.background,
      padding: 24,
    },
    text: {
      marginTop: 16,
      fontSize: 12,
      color: colors.onSurfaceVariant,
      fontWeight: '600',
    },
  });
