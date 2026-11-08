import React, { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { KeyboardScrollView } from 'react-native-keyboard-scroll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppThemeColors } from '../constants/theme';
import { useApp } from '../context/AppContext';

interface InviteFamilyModalProps {
  visible: boolean;
  onClose: () => void;
}

export const InviteFamilyModal: React.FC<InviteFamilyModalProps> = ({ visible, onClose }) => {
  const insets = useSafeAreaInsets();
  const { colors, family, childrenList } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [copied, setCopied] = useState(false);

  const inviteCode = family?.inviteCode || 'FAM-DEMO';
  const familyName = family?.name || 'My Family';

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Join our family "${familyName}" on the Milestone tracker app! Use invite code: ${inviteCode} to view and track our children's health records.`,
        title: `Join ${familyName} on Milestone`,
      });
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      console.warn('Share error:', err);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close invite family modal backdrop"
        />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Invite to Family</Text>
              <Text style={styles.subtitle}>Share children & health records with co-parents or caregivers</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
          </View>

          <KeyboardScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
            extraHeight={0}
          >
            {/* Family Badge */}
            <View style={styles.familyBadgeContainer}>
              <View style={styles.avatarIcon}>
                <Ionicons name="people" size={32} color={colors.primary} />
              </View>
              <Text style={styles.familyNameText}>{familyName}</Text>
              <Text style={styles.familyInfoText}>
                Anyone with this invite code can join this family and collaborate on child records.
              </Text>
            </View>

            {/* Children in Family Card */}
            {childrenList.length > 0 && (
              <View style={styles.sharedChildrenCard}>
                <Text style={styles.sharedChildrenLabel}>CHILDREN IN THIS FAMILY ({childrenList.length})</Text>
                <View style={styles.childrenChipsRow}>
                  {childrenList.map((c) => (
                    <View key={c.id} style={styles.childChip}>
                      <Text style={styles.childChipText}>
                        {c.gender === 'boy' ? '👦' : c.gender === 'girl' ? '👧' : '✨'} {c.name}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Invite Code Display Card */}
            <View style={styles.codeCard}>
              <Text style={styles.codeCardLabel}>FAMILY INVITE CODE</Text>
              <Text style={styles.codeText}>{inviteCode}</Text>
              <TouchableOpacity
                style={styles.shareCodeBtn}
                onPress={handleShare}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={copied ? 'checkmark-circle' : 'share-social-outline'}
                  size={18}
                  color={colors.onPrimary}
                />
                <Text style={styles.shareCodeBtnText}>
                  {copied ? 'Invite Shared!' : 'Share Invite Code'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Role Explanation Cards */}
            <Text style={styles.sectionHeader}>FAMILY ROLES & ACCESS</Text>

            <View style={styles.roleCard}>
              <View style={[styles.roleIconBadge, { backgroundColor: '#3B82F6' }]}>
                <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
              </View>
              <View style={styles.roleInfo}>
                <Text style={styles.roleTitle}>Parent / Guardian</Text>
                <Text style={styles.roleDesc}>
                  Full management: add/edit children, log growth, doses, vaccines, and invite others.
                </Text>
              </View>
            </View>

            <View style={styles.roleCard}>
              <View style={[styles.roleIconBadge, { backgroundColor: '#10B981' }]}>
                <Ionicons name="medkit" size={18} color="#FFFFFF" />
              </View>
              <View style={styles.roleInfo}>
                <Text style={styles.roleTitle}>Caregiver / Nanny</Text>
                <Text style={styles.roleDesc}>
                  Daily logging: give medication doses, track symptoms, log growth, and record visits.
                </Text>
              </View>
            </View>

            <View style={styles.roleCard}>
              <View style={[styles.roleIconBadge, { backgroundColor: '#8B5CF6' }]}>
                <Ionicons name="person" size={18} color="#FFFFFF" />
              </View>
              <View style={styles.roleInfo}>
                <Text style={styles.roleTitle}>Child (Own Device)</Text>
                <Text style={styles.roleDesc}>
                  Personal view: see their milestones, growth charts, teeth eruptions, and vaccines.
                </Text>
              </View>
            </View>
          </KeyboardScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.doneBtn} onPress={onClose}>
              <Text style={styles.doneBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.6)',
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      maxHeight: '90%',
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 20,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
    },
    title: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.onSurface,
    },
    subtitle: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    closeBtn: {
      padding: 6,
    },
    body: {
      flexShrink: 1,
    },
    bodyContent: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 24,
    },
    familyBadgeContainer: {
      alignItems: 'center',
      marginBottom: 20,
    },
    avatarIcon: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.surfaceVariant,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 10,
    },
    familyNameText: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.onSurface,
      marginBottom: 4,
    },
    familyInfoText: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      paddingHorizontal: 16,
      lineHeight: 18,
    },
    sharedChildrenCard: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      marginBottom: 16,
    },
    sharedChildrenLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.onSurfaceVariant,
      letterSpacing: 0.5,
      marginBottom: 8,
    },
    childrenChipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    childChip: {
      backgroundColor: colors.surface,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    childChipText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.onSurface,
    },
    codeCard: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 16,
      padding: 20,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      marginBottom: 24,
    },
    codeCardLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.onSurfaceVariant,
      letterSpacing: 1,
      marginBottom: 8,
    },
    codeText: {
      fontSize: 32,
      fontWeight: '800',
      color: colors.primary,
      letterSpacing: 4,
      marginBottom: 16,
    },
    shareCodeBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.primary,
      paddingVertical: 12,
      paddingHorizontal: 24,
      borderRadius: 12,
    },
    shareCodeBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    sectionHeader: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.onSurfaceVariant,
      letterSpacing: 0.5,
      marginBottom: 12,
    },
    roleCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceVariant,
      padding: 14,
      borderRadius: 12,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      gap: 12,
    },
    roleIconBadge: {
      width: 36,
      height: 36,
      borderRadius: 18,
      justifyContent: 'center',
      alignItems: 'center',
    },
    roleInfo: {
      flex: 1,
    },
    roleTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.onSurface,
      marginBottom: 2,
    },
    roleDesc: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      lineHeight: 15,
    },
    footer: {
      paddingHorizontal: 20,
      paddingTop: 14,
      borderTopWidth: 1,
      borderTopColor: colors.outlineVariant,
    },
    doneBtn: {
      paddingVertical: 14,
      alignItems: 'center',
      borderRadius: 12,
      backgroundColor: colors.surfaceVariant,
    },
    doneBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onSurface,
    },
  });

