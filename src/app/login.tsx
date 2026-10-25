import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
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
import { THEME } from '../constants/theme';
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
    isDark,
  } = useApp();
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
          <Text style={[styles.appTitle, { color: colors.textPrimary }]}>Kinder Health</Text>
          <Text style={[styles.appTagline, { color: colors.textMuted }]}>
            Pediatric Development & Clinical Health Surveillance
          </Text>
        </View>

        {/* Feature Highlights Card */}
        <View style={[styles.featuresCard, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <View style={styles.featureItem}>
            <View style={[styles.featureIconWrap, { backgroundColor: colors.successLight }]}>
              <Ionicons name="shield-checkmark" size={20} color={colors.success} />
            </View>
            <View style={styles.featureTextCol}>
              <Text style={[styles.featureTitle, { color: colors.textPrimary }]}>100% On-Device Privacy</Text>
              <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>
                All pediatric vitals, medication logs, and records live strictly on your device inside SQLite.
              </Text>
            </View>
          </View>

          <View style={styles.featureDivider} />

          <View style={styles.featureItem}>
            <View style={[styles.featureIconWrap, { backgroundColor: '#E0F2FE' }]}>
              <Ionicons name="ribbon-outline" size={20} color="#0369A1" />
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
            <View style={[styles.featureIconWrap, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="medkit-outline" size={20} color="#B45309" />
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
            <Ionicons name="alert-circle" size={18} color={THEME.colors.danger} />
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
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <View style={styles.providerIconBg}>
                  <Ionicons name="logo-google" size={18} color={THEME.colors.primary} />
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
              <ActivityIndicator size="small" color="#FFFFFF" />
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
              <ActivityIndicator size="small" color="#FFFFFF" />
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
            <View style={[styles.orLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.orText, { color: colors.textMuted }]}>OR OFFLINE ACCESS</Text>
            <View style={[styles.orLine, { backgroundColor: colors.border }]} />
          </View>

          {/* Quick Demo Access (for reviewers / offline testing) */}
          <TouchableOpacity
            style={[
              styles.demoBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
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
                <Ionicons name="person-circle-outline" size={20} color={colors.textPrimary} style={{ marginRight: 6 }} />
                <Text style={[styles.demoBtnText, { color: colors.textPrimary }]}>Explore with Demo Parent</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Disclaimer / Notice */}
        <View style={styles.footerNote}>
          <Ionicons name="lock-closed" size={13} color={THEME.colors.textMuted} style={{ marginRight: 4 }} />
          <Text style={styles.footerNoteText}>
            Sign in is required to initialize your personal SQLite clinical vault.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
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
    color: THEME.colors.textPrimary,
    letterSpacing: -0.5,
  },
  appTagline: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 290,
    lineHeight: 20,
  },
  featuresCard: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 24,
    ...THEME.shadows.subtle,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
  },
  featureIconWrap: {
    width: 38,
    height: 38,
    borderRadius: THEME.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    marginTop: 2,
  },
  featureTextCol: {
    flex: 1,
  },
  featureTitle: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  featureDesc: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  featureDivider: {
    height: 1,
    backgroundColor: THEME.colors.border,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.dangerLight,
    borderRadius: THEME.radii.md,
    padding: 12,
    marginBottom: 16,
    gap: 8,
  },
  errorText: {
    fontSize: 12,
    color: THEME.colors.danger,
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
    backgroundColor: THEME.colors.primary,
    paddingVertical: 13,
    borderRadius: THEME.radii.lg,
    ...THEME.shadows.card,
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
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  microsoftBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F6CBD',
    paddingVertical: 13,
    borderRadius: THEME.radii.lg,
    ...THEME.shadows.card,
  },
  microsoftBtnText: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  githubBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#24292F',
    paddingVertical: 13,
    borderRadius: THEME.radii.lg,
    ...THEME.shadows.card,
  },
  githubBtnText: {
    fontSize: THEME.typography.sizes.sm,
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
    backgroundColor: THEME.colors.border,
  },
  orText: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    marginHorizontal: 10,
    letterSpacing: 0.5,
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.cardBackground,
    paddingVertical: 13,
    borderRadius: THEME.radii.lg,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
  },
  demoBtnText: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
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
    color: THEME.colors.textMuted,
    textAlign: 'center',
  },
});
