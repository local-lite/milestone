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
        message =
          'Client Secret missing';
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
        'Microsoft / OneDrive sign-in requires EXPO_PUBLIC_MICROSOFT_CLIENT_ID in your .env file.\n\nPlease sign in with Google or explore using the Demo Account.',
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
        err?.message || 'Could not complete Microsoft / OneDrive Sign-In. Please check your credentials and try again.'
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
        'GitHub OAuth requires EXPO_PUBLIC_GITHUB_CLIENT_ID and EXPO_PUBLIC_GITHUB_CLIENT_SECRET (or token exchange proxy) in your .env file.\n\nPlease sign in with Google or explore using the Demo Account.',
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
          paddingBottom: Math.max(insets.bottom, 20),
        },
      ]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Hero */}
        <View style={styles.heroSection}>
          <Text style={[styles.appTitle, { color: colors.onSurface }]}>Kinder Health</Text>
          <Text style={[styles.appTagline, { color: colors.onSurfaceVariant }]}>
            Pediatric Development & Clinical Health Surveillance
          </Text>
        </View>

        {/* Feature Highlights Card */}
        <View style={[styles.featuresCard, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
          <View style={styles.featureItem}>
            <View style={[styles.featureIconWrap, { backgroundColor: colors.successContainer }]}>
              <Ionicons name="shield-checkmark" size={20} color={colors.success} />
            </View>
            <View style={styles.featureTextCol}>
              <Text style={[styles.featureTitle, { color: colors.onSurface }]}>On-Device Privacy & Cloud Backup</Text>
              <Text style={[styles.featureDesc, { color: colors.onSurfaceVariant }]}>
                Pediatric records remain secure on your device. When Cloud Backup is activated, database copies are archived directly into your selected cloud storage.
              </Text>

            </View>
          </View>

          <View style={styles.featureDivider} />

          <View style={styles.featureItem}>
            <View style={[styles.featureIconWrap, { backgroundColor: colors.primaryContainer }]}>
              <Ionicons name="ribbon-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.featureTextCol}>
              <Text style={styles.featureTitle}>CDC & AAP Milestone Tracking</Text>
              <Text style={styles.featureDesc}>
                12 age tiers (2 months to 5 years, including 30-month tier) with pediatric red-flag developmental indicators.
              </Text>
            </View>
          </View>

          <View style={styles.featureDivider} />

          <View style={styles.featureItem}>
            <View style={[styles.featureIconWrap, { backgroundColor: colors.warningContainer }]}>
              <Ionicons name="medkit-outline" size={20} color={colors.warning} />
            </View>
            <View style={styles.featureTextCol}>
              <Text style={styles.featureTitle}>ACIP & WHO Vaccine Schedules</Text>
              <Text style={styles.featureDesc}>
                Complete childhood immunizations with automatic dose timelines and reminder logs.
              </Text>
            </View>
          </View>
        </View>

        {/* Error Notice */}
        {authError && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={18} color={colors.error} />
            <Text style={styles.errorText}>
              {authError.message || 'Authentication error. Please try again.'}
            </Text>
          </View>
        )}

        {/* Sign In Actions */}
        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={[styles.primaryGoogleBtn, isAnyLoading && styles.btnDisabled]}
            onPress={handleGoogleSignIn}
            disabled={isAnyLoading}
            activeOpacity={0.8}
            accessibilityLabel="Sign in with Google"
          >
            {loadingProvider === 'google' ? (
              <ActivityIndicator size="small" color={colors.onPrimary} />
            ) : (
              <>
                <View style={styles.providerIconBg}>
                  <Ionicons name="logo-google" size={18} color={colors.primary} />
                </View>
                <Text style={styles.primaryGoogleBtnText}>Sign in with Google</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Sign In with Microsoft / OneDrive */}
          <TouchableOpacity
            style={[styles.microsoftBtn, isAnyLoading && styles.btnDisabled]}
            onPress={handleMicrosoftSignIn}
            disabled={isAnyLoading}
            activeOpacity={0.8}
            accessibilityLabel="Sign in with Microsoft or OneDrive"
          >
            {loadingProvider === 'microsoft' ? (
              <ActivityIndicator size="small" color={colors.onPrimary} />
            ) : (
              <>
                <View style={styles.providerIconBg}>
                  <Ionicons name="logo-windows" size={17} color="#0F6CBD" />
                </View>
                <Text style={styles.microsoftBtnText}>Sign in with Microsoft / OneDrive</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Sign In with GitHub */}
          <TouchableOpacity
            style={[styles.githubBtn, isAnyLoading && styles.btnDisabled]}
            onPress={handleGitHubSignIn}
            disabled={isAnyLoading}
            activeOpacity={0.8}
            accessibilityLabel="Sign in with GitHub"
          >
            {loadingProvider === 'github' ? (
              <ActivityIndicator size="small" color={colors.onPrimary} />
            ) : (
              <>
                <View style={styles.providerIconBg}>
                  <Ionicons name="logo-github" size={18} color="#24292F" />
                </View>
                <Text style={styles.githubBtnText}>Sign in with GitHub</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Or Divider */}
          <View style={styles.orDividerRow}>
            <View style={[styles.orLine, { backgroundColor: colors.outlineVariant }]} />
            <Text style={[styles.orText, { color: colors.onSurfaceVariant }]}>OR OFFLINE ACCESS</Text>
            <View style={[styles.orLine, { backgroundColor: colors.outlineVariant }]} />
          </View>

          {/* Quick Demo Access (for reviewers / offline testing) */}
          <TouchableOpacity
            style={[
              styles.demoBtn,
              { backgroundColor: colors.surfaceVariant, borderColor: colors.outlineVariant },
              isAnyLoading && styles.btnDisabled,
            ]}
            onPress={handleDemoSignIn}
            disabled={isAnyLoading}
            activeOpacity={0.7}
            accessibilityLabel="Explore as Demo Parent"
          >
            {isDemoSigningIn ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <>
                <Ionicons name="person-circle-outline" size={20} color={colors.onSurface} style={{ marginRight: 6 }} />
                <Text style={[styles.demoBtnText, { color: colors.onSurface }]}>Explore with Demo Parent</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Disclaimer / Notice */}
        <View style={styles.footerNote}>
          <Ionicons name="lock-closed" size={13} color={colors.onSurfaceVariant} style={{ marginRight: 4 }} />
          <Text style={styles.footerNoteText}>
            Sign in is required to initialize your personal SQLite clinical vault.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: 20,
      paddingTop: 24,
      paddingBottom: 24,
      justifyContent: 'center',
    },
    heroSection: {
      alignItems: 'center',
      marginBottom: 28,
    },
    appTitle: {
      fontSize: 28,
      fontWeight: '800',
      color: colors.onSurface,
      letterSpacing: -0.5,
    },
    appTagline: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      marginTop: 6,
      maxWidth: 290,
      lineHeight: 20,
    },
    featuresCard: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      paddingHorizontal: 16,
      paddingVertical: 8,
      marginBottom: 24,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
    },
    featureItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingVertical: 12,
    },
    featureIconWrap: {
      width: 38,
      height: 38,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 14,
      marginTop: 2,
    },
    featureTextCol: {
      flex: 1,
    },
    featureTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.onSurface,
    },
    featureDesc: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 2,
      lineHeight: 17,
    },
    featureDivider: {
      height: 1,
      backgroundColor: colors.outlineVariant,
    },
    errorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.errorContainer,
      borderRadius: 12,
      padding: 12,
      marginBottom: 16,
      gap: 8,
    },
    errorText: {
      fontSize: 12,
      color: colors.error,
      flex: 1,
      fontWeight: '600',
    },
    actionsSection: {
      gap: 12,
      marginBottom: 16,
    },
    primaryGoogleBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
      paddingVertical: 13,
      borderRadius: 16,
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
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
      fontSize: 12,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    microsoftBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0F6CBD',
      paddingVertical: 13,
      borderRadius: 16,
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
    },
    microsoftBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    githubBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#24292F',
      paddingVertical: 13,
      borderRadius: 16,
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
    },
    githubBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    orDividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginVertical: 4,
    },
    orLine: {
      flex: 1,
      height: 1,
      backgroundColor: colors.outlineVariant,
    },
    orText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.onSurfaceVariant,
      marginHorizontal: 10,
      letterSpacing: 0.5,
    },
    demoBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      paddingVertical: 13,
      borderRadius: 16,
      borderWidth: 1.5,
      borderColor: colors.outlineVariant,
    },
    demoBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.onSurface,
    },
    btnDisabled: {
      opacity: 0.6,
    },
    footerNote: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 8,
    },
    footerNoteText: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
    },
  });
