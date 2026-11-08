import type React from 'react';
import { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { KeyboardScrollView } from 'react-native-keyboard-scroll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppThemeColors } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { previewFamilyInvite } from '../services/familyService';

interface JoinFamilyModalProps {
  visible: boolean;
  onClose: () => void;
}

export const JoinFamilyModal: React.FC<JoinFamilyModalProps> = ({
  visible,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { colors, joinExistingFamily, currentUser } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [code, setCode] = useState('');
  const [displayName, setDisplayName] = useState(currentUser?.name || '');
  const [role, setRole] = useState<'parent' | 'caregiver' | 'kid'>('parent');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [preview, setPreview] = useState<Awaited<
    ReturnType<typeof previewFamilyInvite>
  > | null>(null);

  const handleVerify = async () => {
    if (!code.trim()) return;
    setIsVerifying(true);
    setPreview(null);
    try {
      const res = await previewFamilyInvite(
        code,
        currentUser?.id,
        currentUser?.provider,
      );
      setPreview(res);
    } catch {
      setPreview({ found: false, error: 'Could not connect to verify code.' });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleJoin = async () => {
    if (!code.trim()) return;
    setIsJoining(true);
    try {
      const res = await joinExistingFamily(code, displayName.trim(), role);
      if (res.success) {
        if (res.alreadyMember) {
          Alert.alert(
            'Already a Member',
            `You are already a member of "${res.name}".`,
            [{ text: 'OK', onPress: onClose }],
          );
        } else if (res.pendingApproval) {
          Alert.alert(
            'Approval Required',
            `Your request to join "${res.name}" has been sent! The family owner must approve your request before shared child records sync to your device.`,
            [{ text: 'OK', onPress: onClose }],
          );
        } else {
          Alert.alert(
            'Welcome to the Family!',
            `You have joined "${res.name}" as a ${role}. All children and health records will now synchronize with your device.`,
            [{ text: 'OK', onPress: onClose }],
          );
        }
      } else {
        Alert.alert(
          'Unable to Join',
          res.error || 'Please check the invite code and try again.',
        );
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to join family.');
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close join family modal backdrop"
        />
        <View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Join a Family</Text>
              <Text style={styles.subtitle}>
                Enter an invite code to collaborate on child records
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons
                name="close"
                size={24}
                color={colors.onSurfaceVariant}
              />
            </TouchableOpacity>
          </View>

          <KeyboardScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
            extraHeight={0}
          >
            {/* Invite Code Input */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Family Invite Code *</Text>
              <View style={styles.inputWithActionRow}>
                <TextInput
                  style={[styles.input, styles.codeInput]}
                  placeholder="e.g. FAM-9482"
                  placeholderTextColor={colors.onSurfaceVariant}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  value={code}
                  onChangeText={(val) => {
                    setCode(val);
                    if (preview) setPreview(null);
                  }}
                />
                <TouchableOpacity
                  style={[
                    styles.verifyBtn,
                    (!code.trim() || isVerifying) && styles.btnDisabled,
                  ]}
                  onPress={handleVerify}
                  disabled={!code.trim() || isVerifying}
                >
                  {isVerifying ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Text style={styles.verifyBtnText}>Verify</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Preview Banner */}
            {preview && preview.found && (
              <View style={styles.previewSuccessBox}>
                <Ionicons name="checkmark-circle" size={22} color="#10B981" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.previewTitle}>{preview.name}</Text>
                  <Text style={styles.previewSubtitle}>
                    Created by {preview.ownerName} • {preview.memberCount}{' '}
                    active member
                    {preview.memberCount === 1 ? '' : 's'}
                  </Text>
                  {preview.children && preview.children.length > 0 && (
                    <Text style={styles.previewChildrenText}>
                      Children: {preview.children.map((c) => c.name).join(', ')}
                    </Text>
                  )}
                </View>
              </View>
            )}

            {preview && !preview.found && (
              <View style={styles.previewErrorBox}>
                <Ionicons name="alert-circle" size={20} color={colors.error} />
                <Text style={styles.previewErrorText}>
                  {preview.error || 'Invalid code.'}
                </Text>
              </View>
            )}

            {/* Display Name */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Your Name in Family *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Dad, Mom, Aunt Mary, Nanny Jane"
                placeholderTextColor={colors.onSurfaceVariant}
                value={displayName}
                onChangeText={setDisplayName}
              />
            </View>

            {/* Role in Family */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Your Role</Text>
              <View style={styles.roleSelector}>
                {(['parent', 'caregiver', 'kid'] as const).map((r) => {
                  const isSelected = role === r;
                  return (
                    <TouchableOpacity
                      key={r}
                      style={[
                        styles.roleSelectBtn,
                        isSelected && styles.roleSelectBtnActive,
                      ]}
                      onPress={() => setRole(r)}
                    >
                      <Ionicons
                        name={
                          r === 'parent'
                            ? 'shield-checkmark'
                            : r === 'caregiver'
                              ? 'medkit'
                              : 'person'
                        }
                        size={16}
                        color={
                          isSelected ? colors.primary : colors.onSurfaceVariant
                        }
                      />
                      <Text
                        style={[
                          styles.roleSelectText,
                          isSelected && styles.roleSelectTextActive,
                        ]}
                      >
                        {r === 'parent'
                          ? 'Parent'
                          : r === 'caregiver'
                            ? 'Caregiver'
                            : 'Kid'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </KeyboardScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.joinBtn,
                (!code.trim() || isJoining) && styles.btnDisabled,
              ]}
              onPress={handleJoin}
              disabled={!code.trim() || isJoining}
            >
              {isJoining ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <Text style={styles.joinBtnText}>Join Family</Text>
              )}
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
    fieldGroup: {
      marginBottom: 18,
    },
    label: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.onSurfaceVariant,
      marginBottom: 6,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    input: {
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 14,
      color: colors.onSurface,
    },
    codeInput: {
      flex: 1,
      fontWeight: '700',
      letterSpacing: 2,
      fontSize: 16,
    },
    inputWithActionRow: {
      flexDirection: 'row',
      gap: 10,
    },
    verifyBtn: {
      paddingHorizontal: 16,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 12,
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    verifyBtnText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.primary,
    },
    previewSuccessBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      borderWidth: 1,
      borderColor: 'rgba(16, 185, 129, 0.3)',
      borderRadius: 12,
      padding: 14,
      marginBottom: 18,
      gap: 12,
    },
    previewTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onSurface,
      marginBottom: 2,
    },
    previewSubtitle: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
    },
    previewChildrenText: {
      fontSize: 11,
      color: colors.primary,
      fontWeight: '600',
      marginTop: 2,
    },
    previewErrorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'rgba(239, 68, 68, 0.1)',
      borderWidth: 1,
      borderColor: 'rgba(239, 68, 68, 0.3)',
      borderRadius: 12,
      padding: 12,
      marginBottom: 18,
      gap: 10,
    },
    previewErrorText: {
      fontSize: 12,
      color: colors.error,
      flex: 1,
    },
    roleSelector: {
      flexDirection: 'row',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      padding: 4,
      gap: 4,
    },
    roleSelectBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 10,
      borderRadius: 8,
      gap: 6,
    },
    roleSelectBtnActive: {
      backgroundColor: colors.surface,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    roleSelectText: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.onSurfaceVariant,
    },
    roleSelectTextActive: {
      fontWeight: '700',
      color: colors.primary,
    },
    btnDisabled: {
      opacity: 0.5,
    },
    footer: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      paddingTop: 14,
      borderTopWidth: 1,
      borderTopColor: colors.outlineVariant,
      gap: 12,
    },
    cancelBtn: {
      flex: 1,
      paddingVertical: 14,
      alignItems: 'center',
      borderRadius: 12,
      backgroundColor: colors.surfaceVariant,
    },
    cancelBtnText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    joinBtn: {
      flex: 2,
      paddingVertical: 14,
      alignItems: 'center',
      borderRadius: 12,
      backgroundColor: colors.primary,
    },
    joinBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onPrimary,
    },
  });
