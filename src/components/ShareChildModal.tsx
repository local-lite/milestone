import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Alert,
  TouchableWithoutFeedback,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { Child, ChildRole } from '../types';

interface ShareChildModalProps {
  visible: boolean;
  child: Child | null;
  onClose: () => void;
}

export const ShareChildModal: React.FC<ShareChildModalProps> = ({
  visible,
  child,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const {
    shareChild,
    removeShare,
    updateShareRole,
    setChildActiveRole,
    currentUser,
  } = useApp();

  const [inviteEmail, setInviteEmail] = useState('');
  const [selectedRole, setSelectedRole] = useState<ChildRole>('viewer');

  if (!child) return null;

  const currentRole = child.role || 'owner';
  const shares = child.shares || [];

  const handleInvite = () => {
    if (!inviteEmail.trim() || !inviteEmail.includes('@')) {
      Alert.alert('Invalid Email', 'Please enter a valid email address to share access.');
      return;
    }

    // Check if already shared with this email
    if (shares.some((s) => s.email.toLowerCase() === inviteEmail.trim().toLowerCase())) {
      Alert.alert('Already Shared', 'This email is already in the collaborators list.');
      return;
    }

    shareChild(child.id, inviteEmail.trim(), selectedRole);
    setInviteEmail('');
    Alert.alert(
      'Access Shared',
      `Invitation sent to ${inviteEmail.trim()} as ${selectedRole === 'editor' ? 'Caregiver (Editor)' : 'Pediatrician / Family (Viewer)'}.`
    );
  };

  const handleRemove = (shareId: string, email: string) => {
    Alert.alert(
      'Revoke Access',
      `Are you sure you want to revoke access for ${email}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke',
          style: 'destructive',
          onPress: () => removeShare(child.id, shareId),
        },
      ]
    );
  };

  const handleRoleChange = (newRole: ChildRole) => {
    setChildActiveRole(child.id, newRole);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
              {/* Drag Handle */}
              <View style={styles.handleBar} />

              {/* Header */}
              <View style={styles.header}>
                <View style={styles.headerInfo}>
                  <View style={[styles.avatar, { backgroundColor: child.avatarColor || THEME.colors.primary }]}>
                    <Text style={styles.avatarText}>{child.name.charAt(0)}</Text>
                  </View>
                  <View>
                    <Text style={styles.title}>Share {child.name}&apos;s Profile</Text>
                    <Text style={styles.subtitle}>Manage family, caregivers & doctors</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
                  <Ionicons name="close" size={24} color={THEME.colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
                {/* Real-time RBAC Simulation / Role Preview */}
                <View style={styles.rolePreviewCard}>
                  <View style={styles.rolePreviewHeader}>
                    <Ionicons name="shield-checkmark" size={18} color={THEME.colors.primary} />
                    <Text style={styles.rolePreviewTitle}>Your Active Role (local-lite/access)</Text>
                  </View>
                  <Text style={styles.rolePreviewDesc}>
                    Switch your active role to test how permissions, edit locks, and deletions adapt in real time:
                  </Text>

                  <View style={styles.roleButtonsRow}>
                    <TouchableOpacity
                      style={[
                        styles.roleChip,
                        currentRole === 'owner' && styles.roleChipActive,
                      ]}
                      onPress={() => handleRoleChange('owner')}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.roleChipText, currentRole === 'owner' && styles.roleChipTextActive]}>
                        👑 Parent (Owner)
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.roleChip,
                        currentRole === 'editor' && styles.roleChipActive,
                      ]}
                      onPress={() => handleRoleChange('editor')}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.roleChipText, currentRole === 'editor' && styles.roleChipTextActive]}>
                        🩺 Caregiver (Editor)
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.roleChip,
                        currentRole === 'viewer' && styles.roleChipActive,
                      ]}
                      onPress={() => handleRoleChange('viewer')}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.roleChipText, currentRole === 'viewer' && styles.roleChipTextActive]}>
                        👁️ Doctor (Viewer)
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Invite Collaborator Section */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Invite Collaborator</Text>
                  <View style={styles.inviteForm}>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter email (e.g. pediatrician@clinic.com)"
                      placeholderTextColor={THEME.colors.textMuted}
                      value={inviteEmail}
                      onChangeText={setInviteEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />

                    {/* Role Picker for Invite */}
                    <View style={styles.pickerRow}>
                      <TouchableOpacity
                        style={[
                          styles.roleOption,
                          selectedRole === 'editor' && styles.roleOptionSelected,
                        ]}
                        onPress={() => setSelectedRole('editor')}
                        activeOpacity={0.7}
                      >
                        <Ionicons
                          name="create-outline"
                          size={16}
                          color={selectedRole === 'editor' ? THEME.colors.primary : THEME.colors.textSecondary}
                        />
                        <View style={styles.roleOptionTextCol}>
                          <Text
                            style={[
                              styles.roleOptionTitle,
                              selectedRole === 'editor' && styles.roleOptionTitleSelected,
                            ]}
                          >
                            Caregiver (Editor)
                          </Text>
                          <Text style={styles.roleOptionSub}>Can log meds, growth & symptoms</Text>
                        </View>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.roleOption,
                          selectedRole === 'viewer' && styles.roleOptionSelected,
                        ]}
                        onPress={() => setSelectedRole('viewer')}
                        activeOpacity={0.7}
                      >
                        <Ionicons
                          name="eye-outline"
                          size={16}
                          color={selectedRole === 'viewer' ? THEME.colors.primary : THEME.colors.textSecondary}
                        />
                        <View style={styles.roleOptionTextCol}>
                          <Text
                            style={[
                              styles.roleOptionTitle,
                              selectedRole === 'viewer' && styles.roleOptionTitleSelected,
                            ]}
                          >
                            Pediatrician (Viewer)
                          </Text>
                          <Text style={styles.roleOptionSub}>Read-only access to clinical charts</Text>
                        </View>
                      </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      style={styles.sendInviteBtn}
                      onPress={handleInvite}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="paper-plane-outline" size={16} color="#FFFFFF" />
                      <Text style={styles.sendInviteBtnText}>Send Access Invitation</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Members with Access */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>People with Access ({shares.length + 1})</Text>

                  {/* Primary Owner */}
                  <View style={styles.memberCard}>
                    <View style={styles.memberAvatar}>
                      <Text style={styles.memberAvatarText}>
                        {(currentUser?.name || 'You').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.memberInfo}>
                      <View style={styles.memberNameRow}>
                        <Text style={styles.memberName}>{currentUser?.name || 'Primary Parent'}</Text>
                        <View style={[styles.badge, { backgroundColor: '#E0F2FE' }]}>
                          <Text style={[styles.badgeText, { color: '#0369A1' }]}>👑 Owner</Text>
                        </View>
                      </View>
                      <Text style={styles.memberEmail}>{currentUser?.email || 'Primary Account'}</Text>
                    </View>
                  </View>

                  {/* Collaborators List */}
                  {shares.map((share) => (
                    <View key={share.id} style={styles.memberCard}>
                      <View style={[styles.memberAvatar, { backgroundColor: '#F1F5F9' }]}>
                        <Ionicons
                          name={share.role === 'editor' ? 'medical' : 'person'}
                          size={18}
                          color={THEME.colors.textSecondary}
                        />
                      </View>
                      <View style={styles.memberInfo}>
                        <View style={styles.memberNameRow}>
                          <Text style={styles.memberName} numberOfLines={1}>
                            {share.email}
                          </Text>
                          <TouchableOpacity
                            onPress={() =>
                              updateShareRole(
                                child.id,
                                share.id,
                                share.role === 'editor' ? 'viewer' : 'editor'
                              )
                            }
                            style={[
                              styles.badge,
                              {
                                backgroundColor:
                                  share.role === 'editor' ? '#DCFCE7' : '#F3E8FF',
                              },
                            ]}
                            activeOpacity={0.7}
                          >
                            <Text
                              style={[
                                styles.badgeText,
                                {
                                  color:
                                    share.role === 'editor' ? '#15803D' : '#7E22CE',
                                },
                              ]}
                            >
                              {share.role === 'editor' ? '🩺 Editor' : '👁️ Viewer'} ▾
                            </Text>
                          </TouchableOpacity>
                        </View>
                        <Text style={styles.memberEmail}>Invited {share.invitedAt}</Text>
                      </View>

                      <TouchableOpacity
                        style={styles.revokeBtn}
                        onPress={() => handleRemove(share.id, share.email)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="trash-outline" size={16} color={THEME.colors.danger} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  handleBar: {
    width: 44,
    height: 5,
    backgroundColor: '#CBD5E1',
    borderRadius: 3,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  rolePreviewCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 20,
  },
  rolePreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  rolePreviewTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  rolePreviewDesc: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    lineHeight: 17,
    marginBottom: 10,
  },
  roleButtonsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  roleChip: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleChipActive: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },
  roleChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
    textAlign: 'center',
  },
  roleChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  section: {
    marginBottom: 22,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    marginBottom: 10,
  },
  inviteForm: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: THEME.colors.textPrimary,
  },
  pickerRow: {
    gap: 8,
  },
  roleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  roleOptionSelected: {
    borderColor: THEME.colors.primary,
    backgroundColor: '#F0F9FF',
  },
  roleOptionTextCol: {
    flex: 1,
  },
  roleOptionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.textPrimary,
  },
  roleOptionTitleSelected: {
    color: THEME.colors.primary,
    fontWeight: '700',
  },
  roleOptionSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 1,
  },
  sendInviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.colors.primary,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 4,
  },
  sendInviteBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  memberAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    fontSize: 15,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  memberInfo: {
    flex: 1,
  },
  memberNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '600',
    color: THEME.colors.textPrimary,
    flex: 1,
  },
  memberEmail: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  revokeBtn: {
    padding: 6,
  },
});
