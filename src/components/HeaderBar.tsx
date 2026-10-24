import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { THEME } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { ChildSwitcherModal } from './ChildSwitcherModal';

interface HeaderBarProps {
  title?: string;
  subtitle?: string;
  showChildSelector?: boolean;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  title,
  subtitle,
  showChildSelector = true,
}) => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { activeChild, activeAge, googleUser } = useApp();
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);

  return (
    <>
      <View
        style={[
          styles.safeArea,
          {
            paddingTop: insets.top,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}
      >
        <View style={styles.container}>
          {showChildSelector && activeChild ? (
            <TouchableOpacity
              style={styles.childSelector}
              onPress={() => setIsSwitcherOpen(true)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.avatar,
                  { backgroundColor: activeChild.avatarColor || THEME.colors.primary },
                ]}
              >
                <Text style={styles.avatarText}>{activeChild.name.charAt(0)}</Text>
              </View>
              <View style={styles.childMeta}>
                <View style={styles.nameRow}>
                  <Text style={styles.childName} numberOfLines={1}>
                    {activeChild.name}
                  </Text>
                  <Ionicons name="chevron-down" size={14} color={THEME.colors.textSecondary} />
                </View>
                <Text style={styles.childAge}>
                  {activeAge.formatted}
                </Text>
              </View>
            </TouchableOpacity>
          ) : (
            <View>
              <Text style={styles.headerTitle}>{title || 'Kinder Health'}</Text>
              {subtitle && <Text style={styles.headerSubtitle}>{subtitle}</Text>}
            </View>
          )}

          {/* Right Action: Quick Allergy Alert or Switcher Button */}
          <View style={styles.rightActions}>
            {activeChild?.allergies && activeChild.allergies.length > 0 && (
              <View style={styles.allergyTag}>
                <Ionicons name="warning" size={13} color={THEME.colors.danger} />
                <Text style={styles.allergyText}>
                  {activeChild.allergies.length} {activeChild.allergies.length === 1 ? 'Allergy' : 'Allergies'}
                </Text>
              </View>
            )}
            {googleUser ? (
              <TouchableOpacity
                style={styles.googleUserBtn}
                onPress={() => router.push('/settings')}
                activeOpacity={0.7}
                accessibilityLabel="Google Account Profile"
              >
                {googleUser.picture ? (
                  <Image source={{ uri: googleUser.picture }} style={styles.googleAvatar} />
                ) : (
                  <View style={styles.googleInitialWrap}>
                    <Text style={styles.googleInitialText}>{googleUser.name.charAt(0).toUpperCase()}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.googleSignInBtn}
                onPress={() => router.push('/settings')}
                activeOpacity={0.7}
                accessibilityLabel="Sign in with Google"
              >
                <Ionicons name="logo-google" size={13} color={THEME.colors.primary} />
                <Text style={styles.googleSignInText}>Sign in</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.menuBtn}
              onPress={() => router.push('/settings')}
              activeOpacity={0.7}
              accessibilityLabel="Settings"
            >
              <Ionicons name="settings-outline" size={20} color={THEME.colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ChildSwitcherModal
        visible={isSwitcherOpen}
        onClose={() => setIsSwitcherOpen(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: THEME.colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: THEME.colors.cardBackground,
  },
  childSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  childMeta: {
    justifyContent: 'center',
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  childName: {
    fontSize: THEME.typography.sizes.md,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  childAge: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: THEME.typography.sizes.lg,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  allergyTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.dangerLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
    gap: 4,
  },
  allergyText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.danger,
  },
  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleUserBtn: {
    marginRight: 6,
    borderRadius: THEME.radii.full,
    padding: 2,
    borderWidth: 1.5,
    borderColor: THEME.colors.primary,
  },
  googleAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  googleInitialWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleInitialText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  googleSignInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: THEME.radii.full,
    backgroundColor: THEME.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginRight: 6,
  },
  googleSignInText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
});