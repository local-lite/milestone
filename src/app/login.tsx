import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppThemeColors } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { AUTH_PROVIDERS } from '../constants/authConfig';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const {
    signInWithGoogle,
    signInWithMicrosoft,
    signInWithGitHub,
    signInAsDemoUser,
    isLoadingAuth,
    authError,
    colors,
  } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const [isDemoSigningIn, setIsDemoSigningIn] = useState(false);

  const handleGoogleSignIn = async () => {
    try {
      setLoadingProvider('google');
      await signInWithGoogle();
    } catch (err: any) {
      const rawMessage = err?.message || '';
      let message = rawMessage || 'Could not complete Google Sign-In. You may try again or use another provider.';

      if (rawMessage.toLowerCase().includes('client_secret is missing')) {
        message = 'Client Secret missing';
      }

      Alert.alert(
        'Sign In Failed',
        message,
        rawMessage.toLowerCase().includes('client_secret is missing')
          ? [
            { text: 'Use Demo Account', onPress: handleDemoSignIn },
            { text: 'OK', style: 'cancel' },
          ]
          : [{ text: 'OK' }]
      );
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleMicrosoftSignIn = async () => {
    if (!process.env.EXPO_PUBLIC_MICROSOFT_CLIENT_ID) {
      Alert.alert(
        'Microsoft OAuth Not Configured',
        'Microsoft sign-in requires EXPO_PUBLIC_MICROSOFT_CLIENT_ID in your .env file.\n\nPlease sign in with Google or explore using the Demo Account.',
        [
          { text: 'Use Demo Account', onPress: handleDemoSignIn },
          { text: 'OK', style: 'cancel' },
        ]
      );
      return;
    }

    try {
      setLoadingProvider('microsoft');
      await signInWithMicrosoft();
    } catch (err: any) {
      Alert.alert(
        'Sign In Failed',
        err?.message || 'Could not complete Microsoft Sign-In. Please check your credentials and try again.'
      );
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleGitHubSignIn = async () => {
    if (
      !process.env.EXPO_PUBLIC_GITHUB_CLIENT_ID ||
      (!process.env.EXPO_PUBLIC_GITHUB_CLIENT_SECRET && !process.env.EXPO_PUBLIC_GITHUB_TOKEN_EXCHANGE_URL)
    ) {
      Alert.alert(
        'GitHub OAuth Not Configured',
        'GitHub OAuth requires EXPO_PUBLIC_GITHUB_CLIENT_ID and EXPO_PUBLIC_GITHUB_CLIENT_SECRET in your .env file.\n\nPlease sign in with Google or explore using the Demo Account.',
        [
          { text: 'Use Demo Account', onPress: handleDemoSignIn },
          { text: 'OK', style: 'cancel' },
        ]
      );
      return;
    }

    try {
      setLoadingProvider('github');
      await signInWithGitHub();
    } catch (err: any) {
      Alert.alert(
        'Sign In Failed',
        err?.message || 'Could not complete GitHub Sign-In. Please check your network and try again.'
      );
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleDemoSignIn = async () => {
    try {
      setLoadingProvider('demo');
      setIsDemoSigningIn(true);
      await signInAsDemoUser();
    } catch (err: any) {
      Alert.alert('Demo Sign In Failed', err?.message || 'Could not sign in with demo profile.');
    } finally {
      setIsDemoSigningIn(false);
      setLoadingProvider(null);
    }
  };

  const isAnyLoading = isLoadingAuth || isDemoSigningIn || loadingProvider !== null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Brand Header */}
        <View style={styles.topSection}>
          <View style={[styles.heroIconBadge, { backgroundColor: colors.primaryContainer }]}>
            <Ionicons name="heart" size={36} color={colors.primary} />
          </View>
          <Text style={[styles.appTitle, { color: colors.onSurface }]}>Milestone Health</Text>
          <Text style={[styles.appTagline, { color: colors.onSurfaceVariant }]}>
            Pediatric Health & Developmental Milestones
          </Text>

          {/* Minimal Trust Badge */}
          <View style={[styles.trustBadge, { backgroundColor: colors.surfaceVariant, borderColor: colors.outlineVariant }]}>
            <Ionicons name="shield-checkmark" size={14} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={[styles.trustBadgeText, { color: colors.onSurfaceVariant }]}>
              Local-first storage • Cloud sync for signed-in accounts • CDC Guidelines
            </Text>
          </View>
        </View>

        {/* Auth Error Banner if applicable */}
        {authError && (
          <View style={[styles.errorBanner, { backgroundColor: colors.errorContainer }]}>
            <Ionicons name="alert-circle" size={18} color={colors.error} />
            <Text style={[styles.errorText, { color: colors.error }]}>
              {authError.message || 'Authentication error. Please try again.'}
            </Text>
          </View>
        )}

        {/* Sign In Actions */}
        <View style={styles.bottomSection}>
          <View style={styles.actionsCard}>
            {/* Primary Google Sign In */}
            {AUTH_PROVIDERS.google.active && (
              <TouchableOpacity
                style={[
                  styles.primaryGoogleBtn,
                  { backgroundColor: colors.primary },
                  isAnyLoading && styles.btnDisabled,
                ]}
                onPress={handleGoogleSignIn}
                disabled={isAnyLoading}
                activeOpacity={0.85}
                accessibilityLabel="Sign in with Google"
              >
                {loadingProvider === 'google' ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <>
                    <View style={styles.providerIconBg}>
                      <Ionicons name="logo-google" size={18} color={colors.primary} />
                    </View>
                    <Text style={[styles.primaryGoogleBtnText, { color: colors.onPrimary }]}>
                      Continue with Google
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {/* Microsoft Sign In (Full Width) */}
            {AUTH_PROVIDERS.microsoft.active && (
              <TouchableOpacity
                style={[
                  styles.providerBtn,
                  { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
                  isAnyLoading && styles.btnDisabled,
                ]}
                onPress={handleMicrosoftSignIn}
                disabled={isAnyLoading}
                activeOpacity={0.8}
                accessibilityLabel="Sign in with Microsoft"
              >
                {loadingProvider === 'microsoft' ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <>
                    <Ionicons name="logo-windows" size={18} color="#0F6CBD" style={{ marginRight: 10 }} />
                    <Text style={[styles.providerBtnText, { color: colors.onSurface }]}>
                      Continue with Microsoft
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {/* GitHub Sign In (Full Width) */}
            {AUTH_PROVIDERS.github.active && (
              <TouchableOpacity
                style={[
                  styles.providerBtn,
                  { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
                  isAnyLoading && styles.btnDisabled,
                ]}
                onPress={handleGitHubSignIn}
                disabled={isAnyLoading}
                activeOpacity={0.8}
                accessibilityLabel="Sign in with GitHub"
              >
                {loadingProvider === 'github' ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <>
                    <Ionicons name="logo-github" size={19} color={colors.onSurface} style={{ marginRight: 10 }} />
                    <Text style={[styles.providerBtnText, { color: colors.onSurface }]}>
                      Continue with GitHub
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {/* Subtle Divider (only shown if demo and at least one social provider are active) */}
            {AUTH_PROVIDERS.demo.active &&
              (AUTH_PROVIDERS.google.active || AUTH_PROVIDERS.microsoft.active || AUTH_PROVIDERS.github.active) && (
                <View style={styles.orDividerRow}>
                  <View style={[styles.orLine, { backgroundColor: colors.outlineVariant }]} />
                  <Text style={[styles.orText, { color: colors.onSurfaceVariant }]}>or</Text>
                  <View style={[styles.orLine, { backgroundColor: colors.outlineVariant }]} />
                </View>
              )}

            {/* Demo Parent / Reviewer Access */}
            {AUTH_PROVIDERS.demo.active && (
              <TouchableOpacity
                style={[
                  styles.demoBtn,
                  { backgroundColor: colors.surfaceVariant, borderColor: colors.outlineVariant },
                  isAnyLoading && styles.btnDisabled,
                ]}
                onPress={handleDemoSignIn}
                disabled={isAnyLoading}
                activeOpacity={0.75}
                accessibilityLabel="Explore with Demo Profile"
              >
                {isDemoSigningIn ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <>
                    <Ionicons name="person-circle-outline" size={18} color={colors.onSurface} style={{ marginRight: 8 }} />
                    <Text style={[styles.demoBtnText, { color: colors.onSurface }]}>Explore Demo Profile</Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {/* Fallback if no providers are enabled */}
            {!AUTH_PROVIDERS.google.active &&
              !AUTH_PROVIDERS.microsoft.active &&
              !AUTH_PROVIDERS.github.active &&
              !AUTH_PROVIDERS.demo.active && (
                <View style={{ padding: 16, alignItems: 'center' }}>
                  <Text style={{ color: colors.onSurfaceVariant, textAlign: 'center', fontSize: 14 }}>
                    No sign-in methods are currently enabled.
                  </Text>
                </View>
              )}
          </View>

          {/* Footer Privacy Note */}
          <View style={styles.footerNote}>
            <Ionicons name="lock-closed-outline" size={12} color={colors.onSurfaceVariant} style={{ marginRight: 5 }} />
            <Text style={[styles.footerNoteText, { color: colors.onSurfaceVariant }]}>
              Clinical data is encrypted and saved locally on your device
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: 24,
      paddingVertical: 24,
      justifyContent: 'center',
    },
    topSection: {
      alignItems: 'center',
      marginBottom: 24,
    },
    heroIconBadge: {
      width: 64,
      height: 64,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 3,
    },
    appTitle: {
      fontSize: 26,
      fontWeight: '800',
      letterSpacing: -0.5,
      textAlign: 'center',
    },
    appTagline: {
      fontSize: 14,
      fontWeight: '500',
      textAlign: 'center',
      marginTop: 6,
      maxWidth: 290,
      lineHeight: 20,
    },
    trustBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      borderWidth: 1,
      marginTop: 14,
    },
    trustBadgeText: {
      fontSize: 12,
      fontWeight: '600',
    },
    errorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 14,
      padding: 12,
      marginBottom: 16,
      gap: 10,
    },
    errorText: {
      fontSize: 13,
      flex: 1,
      fontWeight: '600',
    },
    bottomSection: {
      paddingBottom: 0,
    },
    actionsCard: {
      gap: 12,
    },
    primaryGoogleBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 14,
      borderRadius: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
    },
    providerIconBg: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
    },
    primaryGoogleBtnText: {
      fontSize: 15,
      fontWeight: '700',
    },
    providerBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 14,
      borderRadius: 16,
      borderWidth: 1,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.03,
      shadowRadius: 3,
      elevation: 1,
    },
    providerBtnText: {
      fontSize: 14,
      fontWeight: '600',
    },
    orDividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginVertical: 4,
    },
    orLine: {
      flex: 1,
      height: 1,
    },
    orText: {
      fontSize: 12,
      fontWeight: '500',
      marginHorizontal: 12,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    demoBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 13,
      borderRadius: 14,
      borderWidth: 1,
    },
    demoBtnText: {
      fontSize: 13,
      fontWeight: '600',
    },
    btnDisabled: {
      opacity: 0.6,
    },
    footerNote: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 18,
    },
    footerNoteText: {
      fontSize: 12,
      fontWeight: '500',
      textAlign: 'center',
    },
  });
