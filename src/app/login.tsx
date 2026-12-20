import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { KeyboardScrollView } from 'react-native-keyboard-scroll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  confirmLocalPasswordReset,
  requestLocalPasswordReset,
} from '../auth/local';
import { ModalSheet, createFormStyles } from '../components/ModalSheet';
import { AUTH_PROVIDERS } from '../constants/authConfig';
import type { AppThemeColors } from '../constants/theme';
import { useApp } from '../context/AppContext';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const {
    signInWithGoogle,
    signInAsDemoUser,
    signInWithLocal,
    signUpWithLocal,
    isDemoEnabled,
    remoteConfig,
    isLoadingAuth,
    authError,
    colors,
  } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const formStyles = useMemo(() => createFormStyles(colors), [colors]);

  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Forgot Password Modal State
  const [resetOpen, setResetOpen] = useState(false);
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetInfo, setResetInfo] = useState<string | null>(null);

  const isAnyLoading = isLoadingAuth || loadingProvider !== null;
  const showLocal =
    AUTH_PROVIDERS.local.active && remoteConfig.localAuthEnabled;
  const showGoogle =
    AUTH_PROVIDERS.google.active && remoteConfig.googleAuthEnabled;
  const hasSocialProviders = showGoogle;

  const handleLocalSubmit = async () => {
    setLocalError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) return setLocalError('Please enter your email.');
    if (!password) return setLocalError('Please enter your password.');
    if (authMode === 'signup' && password.length < 8) {
      return setLocalError('Password must be at least 8 characters.');
    }

    try {
      setLoadingProvider('local');
      if (authMode === 'signup') {
        await signUpWithLocal(
          trimmedEmail,
          password,
          displayName.trim() || undefined,
        );
      } else {
        await signInWithLocal(trimmedEmail, password);
      }
    } catch (err: any) {
      setLocalError(
        err?.message ||
          (authMode === 'signup'
            ? 'Could not create account. It may already exist.'
            : 'Invalid email or password.'),
      );
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleDemoSignIn = async () => {
    try {
      setLoadingProvider('demo');
      await signInAsDemoUser();
    } catch (err: any) {
      Alert.alert(
        'Demo Sign In Failed',
        err?.message || 'Could not sign in with demo profile.',
      );
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoadingProvider('google');
      await signInWithGoogle();
    } catch (err: any) {
      const msg = err?.message || 'Could not complete Google Sign-In.';
      Alert.alert('Sign In Failed', msg);
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleForgotPassword = () => {
    setResetEmail(email.trim());
    setResetCode('');
    setResetNewPassword('');
    setResetError(null);
    setResetInfo(null);
    setResetStep('request');
    setResetOpen(true);
  };

  const handleSendResetCode = async () => {
    if (!resetEmail.trim().includes('@')) {
      setResetError('Please enter a valid email address.');
      return;
    }
    setResetBusy(true);
    setResetError(null);
    try {
      const msg = await requestLocalPasswordReset(resetEmail);
      setResetInfo(msg);
      setResetStep('confirm');
    } catch (err: any) {
      setResetError(err?.message || 'Could not send reset code.');
    } finally {
      setResetBusy(false);
    }
  };

  const handleConfirmReset = async () => {
    if (!/^\d{6}$/.test(resetCode.trim())) {
      setResetError('Enter the 6-digit code sent to your email.');
      return;
    }
    if (resetNewPassword.length < 8) {
      setResetError('New password must be at least 8 characters.');
      return;
    }
    setResetBusy(true);
    setResetError(null);
    try {
      await confirmLocalPasswordReset(resetEmail, resetCode, resetNewPassword);
      setEmail(resetEmail.trim());
      setPassword('');
      setResetOpen(false);
      Alert.alert(
        'Password Reset',
        'Your password has been updated. You can now sign in with your new password.',
      );
    } catch (err: any) {
      setResetError(err?.message || 'Could not reset password.');
    } finally {
      setResetBusy(false);
    }
  };

  const toggleMode = () => {
    setLocalError(null);
    setAuthMode((m) => (m === 'signin' ? 'signup' : 'signin'));
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.scrollContent,
          {
            minHeight: windowHeight,
            paddingTop: insets.top + 16,
            paddingBottom: Math.max(insets.bottom, 24),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        extraHeight={0}
      >
        <View style={styles.formWrap}>
          {/* Header */}
          <Text style={styles.title}>
            {authMode === 'signin' ? 'Welcome Back' : 'Create Account'}
          </Text>
          <Text style={styles.subtitle}>
            {authMode === 'signin'
              ? "Sign in to track your child's milestones"
              : "Create an account to track your child's milestones"}
          </Text>

          {/* Error Banner */}
          {(localError || authError) && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color={colors.error} />
              <Text style={styles.errorText}>
                {localError ||
                  authError?.message ||
                  'Authentication error. Please try again.'}
              </Text>
            </View>
          )}

          {/* Local Email / Password Form */}
          {showLocal && (
            <View style={styles.inputsGroup}>
              {authMode === 'signup' && (
                <View style={styles.inputBox}>
                  <Ionicons
                    name="person"
                    size={18}
                    color={colors.onSurface}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Full Name (optional)"
                    placeholderTextColor={colors.onSurfaceVariant}
                    value={displayName}
                    onChangeText={setDisplayName}
                    editable={!isAnyLoading}
                    autoCapitalize="words"
                  />
                </View>
              )}

              <View style={styles.inputBox}>
                <Ionicons
                  name="mail"
                  size={18}
                  color={colors.onSurface}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Email"
                  placeholderTextColor={colors.onSurfaceVariant}
                  value={email}
                  onChangeText={setEmail}
                  editable={!isAnyLoading}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={styles.inputBox}>
                <Ionicons
                  name="lock-closed"
                  size={18}
                  color={colors.onSurface}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Password"
                  placeholderTextColor={colors.onSurfaceVariant}
                  value={password}
                  onChangeText={setPassword}
                  editable={!isAnyLoading}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((v) => !v)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off' : 'eye'}
                    size={20}
                    color={colors.onSurface}
                    style={styles.inputIcon}
                  />
                </TouchableOpacity>
              </View>

              {authMode === 'signin' && (
                <TouchableOpacity
                  style={styles.forgotBtn}
                  onPress={handleForgotPassword}
                  disabled={isAnyLoading}
                >
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.primaryBtn, isAnyLoading && styles.disabledBtn]}
                onPress={handleLocalSubmit}
                disabled={isAnyLoading}
                activeOpacity={0.85}
              >
                {loadingProvider === 'local' ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {authMode === 'signin' ? 'Sign In' : 'Sign Up'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* OR Divider */}
          {showLocal && (hasSocialProviders || isDemoEnabled) && (
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>
          )}

          {/* Social & Demo Buttons */}
          {(hasSocialProviders || isDemoEnabled) && (
            <View style={styles.socialGroup}>
              {showGoogle && (
                <TouchableOpacity
                  style={[styles.socialBtn, isAnyLoading && styles.disabledBtn]}
                  onPress={handleGoogleSignIn}
                  disabled={isAnyLoading}
                  activeOpacity={0.75}
                >
                  {loadingProvider === 'google' ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <>
                      <Ionicons
                        name="logo-google"
                        size={19}
                        color={colors.primary}
                      />
                      <Text style={styles.socialBtnText}>
                        Continue with Google
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}

              {isDemoEnabled && (
                <TouchableOpacity
                  style={[styles.tonalBtn, isAnyLoading && styles.disabledBtn]}
                  onPress={handleDemoSignIn}
                  disabled={isAnyLoading}
                  activeOpacity={0.75}
                >
                  {loadingProvider === 'demo' ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.onPrimaryContainer}
                    />
                  ) : (
                    <>
                      <Ionicons
                        name="person-circle-outline"
                        size={20}
                        color={colors.onPrimaryContainer}
                      />
                      <Text style={styles.tonalBtnText}>Try Demo Account</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Footer Toggle */}
          {showLocal && (
            <View style={styles.footerRow}>
              <Text style={styles.footerText}>
                {authMode === 'signin'
                  ? "Don't have an account? "
                  : 'Already have an account? '}
              </Text>
              <TouchableOpacity onPress={toggleMode} disabled={isAnyLoading}>
                <Text style={styles.footerLink}>
                  {authMode === 'signin' ? 'Sign Up' : 'Sign In'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </KeyboardScrollView>

      <ModalSheet
        visible={resetOpen}
        title="Reset Password"
        subtitle={
          resetStep === 'request'
            ? 'We will email you a 6-digit reset code'
            : 'Enter the 6-digit code and choose a new password'
        }
        onClose={() => setResetOpen(false)}
        onSave={
          resetStep === 'request' ? handleSendResetCode : handleConfirmReset
        }
        saveLabel={
          resetBusy
            ? 'Please wait...'
            : resetStep === 'request'
              ? 'Send Reset Code'
              : 'Reset Password'
        }
        saveDisabled={resetBusy}
      >
        {resetInfo && resetStep === 'confirm' ? (
          <Text
            style={{
              fontSize: 13,
              color: colors.onSurfaceVariant,
              marginBottom: 12,
            }}
          >
            {resetInfo}
          </Text>
        ) : null}

        <View style={formStyles.fieldGroup}>
          <Text style={formStyles.label}>Email</Text>
          <TextInput
            style={formStyles.input}
            placeholder="you@example.com"
            placeholderTextColor={colors.onSurfaceVariant}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={resetStep === 'request' && !resetBusy}
            value={resetEmail}
            onChangeText={setResetEmail}
          />
        </View>

        {resetStep === 'confirm' && (
          <>
            <View style={formStyles.fieldGroup}>
              <Text style={formStyles.label}>6-Digit Reset Code</Text>
              <TextInput
                style={formStyles.input}
                placeholder="123456"
                placeholderTextColor={colors.onSurfaceVariant}
                keyboardType="number-pad"
                maxLength={6}
                editable={!resetBusy}
                value={resetCode}
                onChangeText={setResetCode}
              />
            </View>
            <View style={formStyles.fieldGroup}>
              <Text style={formStyles.label}>New Password</Text>
              <TextInput
                style={formStyles.input}
                placeholder="At least 8 characters"
                placeholderTextColor={colors.onSurfaceVariant}
                secureTextEntry
                autoCapitalize="none"
                editable={!resetBusy}
                value={resetNewPassword}
                onChangeText={setResetNewPassword}
              />
            </View>
          </>
        )}

        {resetError ? (
          <Text style={{ color: colors.error, fontSize: 13 }}>
            {resetError}
          </Text>
        ) : null}
      </ModalSheet>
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
      justifyContent: 'center',
      paddingHorizontal: 20,
    },
    formWrap: {
      flex: 1,
      justifyContent: 'center',
      width: '100%',
      maxWidth: 440,
      alignSelf: 'center',
    },
    title: {
      fontSize: 30,
      fontWeight: '800',
      color: colors.onSurface,
      textAlign: 'center',
      letterSpacing: -0.5,
    },
    subtitle: {
      fontSize: 15,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      marginTop: 6,
      marginBottom: 28,
    },
    errorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.errorContainer,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginBottom: 14,
    },
    errorText: {
      flex: 1,
      fontSize: 13,
      color: colors.error,
      fontWeight: '500',
    },
    inputsGroup: {
      gap: 14,
    },
    inputBox: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 52,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.outline,
      backgroundColor: colors.surface,
      paddingHorizontal: 14,
      gap: 12,
    },
    inputIcon: {
      opacity: 0.72,
    },
    input: {
      flex: 1,
      fontSize: 15,
      color: colors.onSurface,
    },
    forgotBtn: {
      alignSelf: 'flex-end',
      marginTop: -2,
    },
    forgotText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.primary,
    },
    primaryBtn: {
      height: 48,
      borderRadius: 8,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 6,
    },
    primaryBtnText: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    disabledBtn: {
      opacity: 0.65,
    },
    dividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginVertical: 20,
      gap: 12,
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: colors.outlineVariant,
    },
    dividerText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.onSurfaceVariant,
      letterSpacing: 0.5,
    },
    socialGroup: {
      gap: 12,
    },
    socialBtn: {
      height: 48,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.outline,
      backgroundColor: colors.surface,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
    },
    socialBtnText: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.onSurface,
    },
    footerRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 24,
    },
    footerText: {
      fontSize: 14,
      color: colors.onSurfaceVariant,
    },
    footerLink: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.primary,
    },
    tonalBtn: {
      height: 48,
      borderRadius: 8,
      backgroundColor: colors.primaryContainer,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
    },
    tonalBtnText: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.onPrimaryContainer,
    },
  });
