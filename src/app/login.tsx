import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardScrollView } from "react-native-keyboard-scroll";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AUTH_PROVIDERS } from "../constants/authConfig";
import type { AppThemeColors } from "../constants/theme";
import { useApp } from "../context/AppContext";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const {
    signInWithGoogle,
    signInWithGitHub,
    signInAsDemoUser,
    signInWithLocal,
    signUpWithLocal,
    isLoadingAuth,
    authError,
    colors,
  } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const [isDemoSigningIn, setIsDemoSigningIn] = useState(false);

  // Local Auth Form State
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleLocalSubmit = async () => {
    setLocalError(null);
    const trimmedEmail = email.trim();
    const trimmedPassword = password;

    if (!trimmedEmail) {
      setLocalError("Please enter your email or username.");
      return;
    }
    if (!trimmedPassword) {
      setLocalError("Please enter your password.");
      return;
    }

    if (authMode === "signup") {
      if (trimmedPassword.length < 6) {
        setLocalError("Password must be at least 6 characters.");
        return;
      }
      try {
        setLoadingProvider("local");
        await signUpWithLocal(
          trimmedEmail,
          trimmedPassword,
          displayName.trim() || undefined,
        );
      } catch (err: any) {
        setLocalError(
          err?.message ||
            "Could not create account. Account may already exist.",
        );
      } finally {
        setLoadingProvider(null);
      }
    } else {
      try {
        setLoadingProvider("local");
        await signInWithLocal(trimmedEmail, trimmedPassword);
      } catch (err: any) {
        setLocalError(
          err?.message || "Invalid credentials or account does not exist.",
        );
      } finally {
        setLoadingProvider(null);
      }
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoadingProvider("google");
      await signInWithGoogle();
    } catch (err: any) {
      const rawMessage = err?.message || "";
      let message =
        rawMessage ||
        "Could not complete Google Sign-In. You may try again or use another provider.";

      if (rawMessage.toLowerCase().includes("client_secret is missing")) {
        message = "Client Secret missing";
      }

      Alert.alert(
        "Sign In Failed",
        message,
        rawMessage.toLowerCase().includes("client_secret is missing")
          ? [
              { text: "Use Demo Account", onPress: handleDemoSignIn },
              { text: "OK", style: "cancel" },
            ]
          : [{ text: "OK" }],
      );
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleGitHubSignIn = async () => {
    if (
      !process.env.EXPO_PUBLIC_GITHUB_CLIENT_ID ||
      (!process.env.EXPO_PUBLIC_GITHUB_CLIENT_SECRET &&
        !process.env.EXPO_PUBLIC_GITHUB_TOKEN_EXCHANGE_URL)
    ) {
      Alert.alert(
        "GitHub OAuth Not Configured",
        "GitHub OAuth requires EXPO_PUBLIC_GITHUB_CLIENT_ID and EXPO_PUBLIC_GITHUB_CLIENT_SECRET in your configuration.\n\nPlease sign in with a local account, Google, or explore using the Demo Account.",
        [
          { text: "Use Demo Account", onPress: handleDemoSignIn },
          { text: "OK", style: "cancel" },
        ],
      );
      return;
    }

    try {
      setLoadingProvider("github");
      await signInWithGitHub();
    } catch (err: any) {
      Alert.alert(
        "Sign In Failed",
        err?.message ||
          "Could not complete GitHub Sign-In. Please check your network and try again.",
      );
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleDemoSignIn = async () => {
    try {
      setLoadingProvider("demo");
      setIsDemoSigningIn(true);
      await signInAsDemoUser();
    } catch (err: any) {
      Alert.alert(
        "Demo Sign In Failed",
        err?.message || "Could not sign in with demo profile.",
      );
    } finally {
      setIsDemoSigningIn(false);
      setLoadingProvider(null);
    }
  };

  const isAnyLoading =
    isLoadingAuth || isDemoSigningIn || loadingProvider !== null;
  const isLocalLoading = loadingProvider === "local";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 16,
            paddingBottom: Math.max(insets.bottom, 24),
          },
        ]}
        showsVerticalScrollIndicator={false}
        extraHeight={0}
      >
        {/* Brand Header */}
        <View style={styles.topSection}>
          <View
            style={[
              styles.heroIconBadge,
              { backgroundColor: colors.primaryContainer },
            ]}
          >
            <Ionicons name="heart" size={32} color={colors.primary} />
          </View>
          <Text style={[styles.appTitle, { color: colors.onSurface }]}>
            Milestone Health
          </Text>
          <Text style={[styles.appTagline, { color: colors.onSurfaceVariant }]}>
            Pediatric Health & Developmental Milestones
          </Text>

          {/* Minimal Trust Badge */}
          <View
            style={[
              styles.trustBadge,
              {
                backgroundColor: colors.surfaceVariant,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            <Ionicons
              name="shield-checkmark"
              size={14}
              color={colors.primary}
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.trustBadgeText,
                { color: colors.onSurfaceVariant },
              ]}
            >
              {AUTH_PROVIDERS.local?.active
                ? "Local SQLite auth • Private on-device vault"
                : "Local-first storage • Cloud sync for signed-in accounts"}
            </Text>
          </View>
        </View>

        {/* Global or Local Error Banner */}
        {(localError || authError) && (
          <View
            style={[
              styles.errorBanner,
              { backgroundColor: colors.errorContainer },
            ]}
          >
            <Ionicons name="alert-circle" size={18} color={colors.error} />
            <Text style={[styles.errorText, { color: colors.error }]}>
              {localError ||
                authError?.message ||
                "Authentication error. Please try again."}
            </Text>
          </View>
        )}

        {/* Local Authentication Form (local-lite LocalAuthEngine) */}
        {AUTH_PROVIDERS.local?.active && (
          <View
            style={[
              styles.localAuthCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            {/* Mode Switch Tabs */}
            <View
              style={[
                styles.tabBar,
                { backgroundColor: colors.surfaceVariant },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  authMode === "signin" && [
                    styles.tabBtnActive,
                    { backgroundColor: colors.surface },
                  ],
                ]}
                onPress={() => {
                  setAuthMode("signin");
                  setLocalError(null);
                }}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.tabBtnText,
                    {
                      color:
                        authMode === "signin"
                          ? colors.primary
                          : colors.onSurfaceVariant,
                    },
                    authMode === "signin" && styles.tabBtnTextActive,
                  ]}
                >
                  Sign In
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  authMode === "signup" && [
                    styles.tabBtnActive,
                    { backgroundColor: colors.surface },
                  ],
                ]}
                onPress={() => {
                  setAuthMode("signup");
                  setLocalError(null);
                }}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.tabBtnText,
                    {
                      color:
                        authMode === "signup"
                          ? colors.primary
                          : colors.onSurfaceVariant,
                    },
                    authMode === "signup" && styles.tabBtnTextActive,
                  ]}
                >
                  Create Account
                </Text>
              </TouchableOpacity>
            </View>

            {/* Form Fields */}
            <View style={styles.formFields}>
              {authMode === "signup" && (
                <View style={styles.inputGroup}>
                  <Text
                    style={[
                      styles.inputLabel,
                      { color: colors.onSurfaceVariant },
                    ]}
                  >
                    Parent / Caregiver Name
                  </Text>
                  <View
                    style={[
                      styles.inputWrapper,
                      {
                        borderColor: colors.outlineVariant,
                        backgroundColor: colors.surfaceVariant,
                      },
                    ]}
                  >
                    <Ionicons
                      name="person-outline"
                      size={18}
                      color={colors.onSurfaceVariant}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[styles.textInput, { color: colors.onSurface }]}
                      placeholder="e.g. Sarah Smith (optional)"
                      placeholderTextColor={colors.onSurfaceVariant}
                      value={displayName}
                      onChangeText={setDisplayName}
                      autoCapitalize="words"
                      editable={!isAnyLoading}
                    />
                  </View>
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text
                  style={[
                    styles.inputLabel,
                    { color: colors.onSurfaceVariant },
                  ]}
                >
                  Email or Username
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    {
                      borderColor: colors.outlineVariant,
                      backgroundColor: colors.surfaceVariant,
                    },
                  ]}
                >
                  <Ionicons
                    name="mail-outline"
                    size={18}
                    color={colors.onSurfaceVariant}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[styles.textInput, { color: colors.onSurface }]}
                    placeholder="name@example.com"
                    placeholderTextColor={colors.onSurfaceVariant}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isAnyLoading}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text
                  style={[
                    styles.inputLabel,
                    { color: colors.onSurfaceVariant },
                  ]}
                >
                  Password
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    {
                      borderColor: colors.outlineVariant,
                      backgroundColor: colors.surfaceVariant,
                    },
                  ]}
                >
                  <Ionicons
                    name="key-outline"
                    size={18}
                    color={colors.onSurfaceVariant}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[styles.textInput, { color: colors.onSurface }]}
                    placeholder="Enter password"
                    placeholderTextColor={colors.onSurfaceVariant}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isAnyLoading}
                  />
                  <TouchableOpacity
                    style={styles.eyeBtn}
                    onPress={() => setShowPassword((prev) => !prev)}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name={showPassword ? "eye-off-outline" : "eye-outline"}
                      size={18}
                      color={colors.onSurfaceVariant}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Submit Button */}
              <TouchableOpacity
                style={[
                  styles.primarySubmitBtn,
                  { backgroundColor: colors.primary },
                  isAnyLoading && styles.btnDisabled,
                ]}
                onPress={handleLocalSubmit}
                disabled={isAnyLoading}
                activeOpacity={0.85}
              >
                {isLocalLoading ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <>
                    <Ionicons
                      name={
                        authMode === "signin"
                          ? "log-in-outline"
                          : "person-add-outline"
                      }
                      size={18}
                      color={colors.onPrimary}
                      style={{ marginRight: 8 }}
                    />
                    <Text
                      style={[
                        styles.primarySubmitBtnText,
                        { color: colors.onPrimary },
                      ]}
                    >
                      {authMode === "signin"
                        ? "Sign In to Vault"
                        : "Create Local Account"}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Alternative Providers / OAuth */}
        <View style={styles.bottomSection}>
          {AUTH_PROVIDERS.local?.active &&
            (AUTH_PROVIDERS.google.active ||
              AUTH_PROVIDERS.github.active ||
              AUTH_PROVIDERS.demo.active) && (
              <View style={styles.orDividerRow}>
                <View
                  style={[
                    styles.orLine,
                    { backgroundColor: colors.outlineVariant },
                  ]}
                />
                <Text
                  style={[styles.orText, { color: colors.onSurfaceVariant }]}
                >
                  or continue with
                </Text>
                <View
                  style={[
                    styles.orLine,
                    { backgroundColor: colors.outlineVariant },
                  ]}
                />
              </View>
            )}

          <View style={styles.actionsCard}>
            {/* Google Sign In */}
            {AUTH_PROVIDERS.google.active &&
              (AUTH_PROVIDERS.local?.active ? (
                <TouchableOpacity
                  style={[
                    styles.providerBtn,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.outlineVariant,
                    },
                    isAnyLoading && styles.btnDisabled,
                  ]}
                  onPress={handleGoogleSignIn}
                  disabled={isAnyLoading}
                  activeOpacity={0.8}
                  accessibilityLabel="Sign in with Google"
                >
                  {loadingProvider === "google" ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <>
                      <Ionicons
                        name="logo-google"
                        size={18}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                      />
                      <Text
                        style={[
                          styles.providerBtnText,
                          { color: colors.onSurface },
                        ]}
                      >
                        Continue with Google
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              ) : (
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
                  {loadingProvider === "google" ? (
                    <ActivityIndicator size="small" color={colors.onPrimary} />
                  ) : (
                    <>
                      <View style={styles.providerIconBg}>
                        <Ionicons
                          name="logo-google"
                          size={18}
                          color={colors.primary}
                        />
                      </View>
                      <Text
                        style={[
                          styles.primaryGoogleBtnText,
                          { color: colors.onPrimary },
                        ]}
                      >
                        Continue with Google
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              ))}

            {/* GitHub Sign In */}
            {AUTH_PROVIDERS.github.active && (
              <TouchableOpacity
                style={[
                  styles.providerBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.outlineVariant,
                  },
                  isAnyLoading && styles.btnDisabled,
                ]}
                onPress={handleGitHubSignIn}
                disabled={isAnyLoading}
                activeOpacity={0.8}
                accessibilityLabel="Sign in with GitHub"
              >
                {loadingProvider === "github" ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <>
                    <Ionicons
                      name="logo-github"
                      size={19}
                      color={colors.onSurface}
                      style={{ marginRight: 10 }}
                    />
                    <Text
                      style={[
                        styles.providerBtnText,
                        { color: colors.onSurface },
                      ]}
                    >
                      Continue with GitHub
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {/* Divider before Demo (only when local is NOT active and social providers exist) */}
            {!AUTH_PROVIDERS.local?.active &&
              AUTH_PROVIDERS.demo.active &&
              (AUTH_PROVIDERS.google.active ||
                AUTH_PROVIDERS.github.active) && (
                <View style={styles.orDividerRow}>
                  <View
                    style={[
                      styles.orLine,
                      { backgroundColor: colors.outlineVariant },
                    ]}
                  />
                  <Text
                    style={[styles.orText, { color: colors.onSurfaceVariant }]}
                  >
                    or
                  </Text>
                  <View
                    style={[
                      styles.orLine,
                      { backgroundColor: colors.outlineVariant },
                    ]}
                  />
                </View>
              )}

            {/* Demo Parent / Reviewer Access */}
            {AUTH_PROVIDERS.demo.active && (
              <TouchableOpacity
                style={[
                  styles.demoBtn,
                  {
                    backgroundColor: colors.surfaceVariant,
                    borderColor: colors.outlineVariant,
                  },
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
                    <Ionicons
                      name="person-circle-outline"
                      size={18}
                      color={colors.onSurface}
                      style={{ marginRight: 8 }}
                    />
                    <Text
                      style={[styles.demoBtnText, { color: colors.onSurface }]}
                    >
                      Explore Demo Profile
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {/* Fallback if no providers are enabled */}
            {!AUTH_PROVIDERS.local?.active &&
              !AUTH_PROVIDERS.google.active &&
              !AUTH_PROVIDERS.github.active &&
              !AUTH_PROVIDERS.demo.active && (
                <View style={{ padding: 16, alignItems: "center" }}>
                  <Text
                    style={{
                      color: colors.onSurfaceVariant,
                      textAlign: "center",
                      fontSize: 14,
                    }}
                  >
                    No sign-in methods are currently enabled.
                  </Text>
                </View>
              )}
          </View>

          {/* Footer Privacy Note */}
          <View style={styles.footerNote}>
            <Ionicons
              name="lock-closed-outline"
              size={12}
              color={colors.onSurfaceVariant}
              style={{ marginRight: 5 }}
            />
            <Text
              style={[
                styles.footerNoteText,
                { color: colors.onSurfaceVariant },
              ]}
            >
              Clinical data is encrypted and saved locally on your device
            </Text>
          </View>
        </View>
      </KeyboardScrollView>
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
      paddingHorizontal: 20,
      justifyContent: "center",
    },
    topSection: {
      alignItems: "center",
      marginBottom: 16,
    },
    heroIconBadge: {
      width: 58,
      height: 58,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 10,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.12,
      shadowRadius: 6,
      elevation: 2,
    },
    appTitle: {
      fontSize: 24,
      fontWeight: "800",
      letterSpacing: -0.4,
      textAlign: "center",
    },
    appTagline: {
      fontSize: 13,
      fontWeight: "500",
      textAlign: "center",
      marginTop: 4,
      maxWidth: 290,
      lineHeight: 18,
    },
    trustBadge: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
      borderWidth: 1,
      marginTop: 10,
    },
    trustBadgeText: {
      fontSize: 11,
      fontWeight: "600",
    },
    errorBanner: {
      flexDirection: "row",
      alignItems: "center",
      borderRadius: 12,
      padding: 12,
      marginBottom: 14,
      gap: 8,
    },
    errorText: {
      fontSize: 13,
      flex: 1,
      fontWeight: "600",
    },
    localAuthCard: {
      borderRadius: 18,
      borderWidth: 1,
      padding: 16,
      marginBottom: 16,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 8,
      elevation: 1,
    },
    tabBar: {
      flexDirection: "row",
      borderRadius: 12,
      padding: 3,
      marginBottom: 14,
    },
    tabBtn: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
    },
    tabBtnActive: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 2,
      elevation: 1,
    },
    tabBtnText: {
      fontSize: 13,
      fontWeight: "600",
    },
    tabBtnTextActive: {
      fontWeight: "700",
    },
    formFields: {
      gap: 12,
    },
    inputGroup: {
      gap: 4,
    },
    inputLabel: {
      fontSize: 12,
      fontWeight: "600",
      marginLeft: 2,
    },
    inputWrapper: {
      flexDirection: "row",
      alignItems: "center",
      borderRadius: 12,
      borderWidth: 1,
      paddingHorizontal: 12,
      height: 44,
    },
    inputIcon: {
      marginRight: 8,
    },
    textInput: {
      flex: 1,
      fontSize: 14,
      paddingVertical: 0,
    },
    eyeBtn: {
      padding: 4,
    },
    primarySubmitBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 13,
      borderRadius: 14,
      marginTop: 4,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 2,
    },
    primarySubmitBtnText: {
      fontSize: 14,
      fontWeight: "700",
    },
    bottomSection: {
      paddingBottom: 0,
    },
    actionsCard: {
      gap: 10,
    },
    primaryGoogleBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 14,
      borderRadius: 16,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
    },
    providerIconBg: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: "#FFFFFF",
      alignItems: "center",
      justifyContent: "center",
      marginRight: 10,
    },
    primaryGoogleBtnText: {
      fontSize: 15,
      fontWeight: "700",
    },
    providerBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 12,
      borderRadius: 14,
      borderWidth: 1,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.03,
      shadowRadius: 3,
      elevation: 1,
    },
    providerBtnText: {
      fontSize: 13,
      fontWeight: "600",
    },
    orDividerRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 12,
    },
    orLine: {
      flex: 1,
      height: 1,
    },
    orText: {
      fontSize: 11,
      fontWeight: "600",
      marginHorizontal: 10,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    demoBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 12,
      borderRadius: 14,
      borderWidth: 1,
    },
    demoBtnText: {
      fontSize: 13,
      fontWeight: "600",
    },
    btnDisabled: {
      opacity: 0.6,
    },
    footerNote: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      marginTop: 14,
    },
    footerNoteText: {
      fontSize: 11,
      fontWeight: "500",
      textAlign: "center",
    },
  });
