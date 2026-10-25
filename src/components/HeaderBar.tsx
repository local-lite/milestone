import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { THEME } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { ChildSwitcherModal } from './ChildSwitcherModal';
import { ShareChildModal } from './ShareChildModal';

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
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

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
          ) : showChildSelector && !activeChild ? (
            <TouchableOpacity
              style={styles.childSelector}
              onPress={() => setIsSwitcherOpen(true)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.avatar,
                  { backgroundColor: THEME.colors.primaryLight },
                ]}
              >
                <Ionicons name="add" size={18} color={THEME.colors.primary} />
              </View>
              <View style={styles.childMeta}>
                <View style={styles.nameRow}>
                  <Text style={styles.childName} numberOfLines={1}>
                    Kinder Health
                  </Text>
                  <Ionicons name="chevron-down" size={14} color={THEME.colors.textSecondary} />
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

          {/* Right Action: Quick Allergy Alert or Switcher Button */}
          <View style={styles.rightActions}>
            {activeChild && (
              <TouchableOpacity
                style={styles.shareIconBtn}
                onPress={() => setIsShareOpen(true)}
                activeOpacity={0.7}
                accessibilityLabel="Share Child Access"
              >
                <Ionicons name="people-outline" size={17} color={THEME.colors.primary} />
                {activeChild.shares && activeChild.shares.length > 0 && (
                  <View style={styles.shareBadge}>
                    <Text style={styles.shareBadgeText}>{activeChild.shares.length}</Text>
                  </View>
                )}
              </TouchableOpacity>
            )}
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
                <Ionicons name="person" size={18} color={THEME.colors.textPrimary} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {activeChild?.role === 'viewer' && (
        <TouchableOpacity
          style={styles.viewerBanner}
          onPress={() => setIsShareOpen(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="eye-outline" size={13} color="#7E22CE" />
          <Text style={styles.viewerBannerText}>
            Pediatrician Mode (Read-Only) • Tap to switch
          </Text>
        </TouchableOpacity>
      )}
      {activeChild?.role === 'editor' && (
        <TouchableOpacity
          style={styles.editorBanner}
          onPress={() => setIsShareOpen(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="medical-outline" size={13} color="#15803D" />
          <Text style={styles.editorBannerText}>
            Caregiver Mode (Logging Enabled) • Tap to switch
          </Text>
        </TouchableOpacity>
      )}

      <ChildSwitcherModal
        visible={isSwitcherOpen}
        onClose={() => setIsSwitcherOpen(false)}
      />

      <ShareChildModal
        visible={isShareOpen}
        child={activeChild}
        onClose={() => setIsShareOpen(false)}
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
  profileBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: THEME.colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: THEME.colors.primary,
  },
  profileAvatar: {
    width: '100%',
    height: '100%',
  },
  profileInitialWrap: {
    width: '100%',
    height: '100%',
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInitialText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  shareIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  shareBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: THEME.colors.primary,
    borderRadius: 8,
    minWidth: 15,
    height: 15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  shareBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
  viewerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FAF5FF',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3E8FF',
  },
  viewerBannerText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#7E22CE',
  },
  editorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F0FDF4',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#DCFCE7',
  },
  editorBannerText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#15803D',
  },
});