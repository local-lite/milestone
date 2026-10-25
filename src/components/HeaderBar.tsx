import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { THEME, type ThemeColors } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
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
  const { activeChild, activeAge, currentUser } = useApp();
  const { colors } = useTheme();
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const styles = useMemo(() => createStyles(colors), [colors]);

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
                  { backgroundColor: activeChild.avatarColor || colors.primary },
                ]}
              >
                <Text style={styles.avatarText}>{activeChild.name.charAt(0)}</Text>
              </View>
              <View style={styles.childMeta}>
                <View style={styles.nameRow}>
                  <Text style={styles.childName} numberOfLines={1}>
                    {activeChild.name}
                  </Text>
                  <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
                </View>
                <Text style={styles.childAge}>
                  {activeAge.formatted}
                </Text>
              </View>
            </TouchableOpacity>
          ) : showChildSelector && !activeChild ? (
            <TouchableOpacity
              style={styles.childSelector}
              onPress={() => setIsSwitcherOpen(true)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.avatar,
                  { backgroundColor: colors.primaryLight },
                ]}
              >
                <Ionicons name="add" size={18} color={colors.primary} />
              </View>
              <View style={styles.childMeta}>
                <View style={styles.nameRow}>
                  <Text style={styles.childName} numberOfLines={1}>
                    Kinder Health
                  </Text>
                  <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
                </View>
                <Text style={styles.childAge}>
                  + Add Child Profile
                </Text>
              </View>
            </TouchableOpacity>
          ) : (
            <View>
              <Text style={styles.headerTitle}>{title || 'Kinder Health'}</Text>
              {subtitle && <Text style={styles.headerSubtitle}>{subtitle}</Text>}
            </View>
          )}

          {/* Right Action: Quick Profile / Settings Button */}
          <View style={styles.rightActions}>
            <TouchableOpacity
              style={styles.profileBtn}
              onPress={() => router.push('/settings')}
              activeOpacity={0.7}
              accessibilityLabel="User Profile & Settings"
            >
              {currentUser?.picture ? (
                <Image source={{ uri: currentUser.picture }} style={styles.profileAvatar} />
              ) : currentUser?.name ? (
                <View style={styles.profileInitialWrap}>
                  <Text style={styles.profileInitialText}>
                    {currentUser.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
              ) : (
                <Ionicons name="person" size={18} color={colors.textPrimary} />
              )}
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

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    safeArea: {
      backgroundColor: colors.cardBackground,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: colors.cardBackground,
    },
    childSelector: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
      paddingVertical: 4,
      paddingHorizontal: 8,
      borderRadius: THEME.radii.lg,
      backgroundColor: colors.surfaceSubtle,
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
      color: colors.textPrimary,
    },
    childAge: {
      fontSize: THEME.typography.sizes.xs,
      color: colors.textSecondary,
      fontWeight: '500',
    },
    headerTitle: {
      fontSize: THEME.typography.sizes.lg,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    headerSubtitle: {
      fontSize: THEME.typography.sizes.xs,
      color: colors.textMuted,
    },
    rightActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    profileBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      overflow: 'hidden',
      backgroundColor: colors.surfaceSubtle,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: colors.primary,
    },
    profileAvatar: {
      width: '100%',
      height: '100%',
    },
    profileInitialWrap: {
      width: '100%',
      height: '100%',
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    profileInitialText: {
      fontSize: 14,
      fontWeight: '700',
      color: '#FFFFFF',
    },
  });