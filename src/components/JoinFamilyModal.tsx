import type React from 'react';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { previewFamilyInvite } from '../services/familyService';
import { ModalSheet, createFormStyles } from './ModalSheet';

interface JoinFamilyModalProps {
  visible: boolean;
  onClose: () => void;
}

const ROLES: { value: 'parent' | 'caregiver' | 'kid'; label: string }[] = [
  { value: 'parent', label: 'Parent' },
  { value: 'caregiver', label: 'Caregiver' },
  { value: 'kid', label: 'Family Member' },
];

export const JoinFamilyModal: React.FC<JoinFamilyModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors, joinExistingFamily, currentUser } = useApp();
  const s = useMemo(() => createFormStyles(colors), [colors]);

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
      setPreview(
        await previewFamilyInvite(code, currentUser?.id, currentUser?.provider),
      );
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
        Alert.alert(
          res.pendingApproval ? 'Request Sent' : 'Joined Family!',
          res.pendingApproval
            ? `Your request to join "${res.name}" was sent. Once approved, shared records will appear here.`
            : `You joined "${res.name}". Shared child records will sync to your device.`,
          [{ text: 'OK', onPress: onClose }],
        );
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
    <ModalSheet
      visible={visible}
      title="Join a Family"
      subtitle="Enter an invite code to share child records"
      onClose={onClose}
      onSave={handleJoin}
      saveLabel={isJoining ? 'Joining...' : 'Join Family'}
      saveDisabled={isJoining || !code.trim()}
    >
      <View style={s.fieldGroup}>
        <Text style={s.label}>Invite Code *</Text>
        <View style={styles.codeRow}>
          <TextInput
            style={[s.input, { flex: 1 }]}
            placeholder="e.g. FAM-ABCD"
            placeholderTextColor={colors.onSurfaceVariant}
            autoCapitalize="characters"
            value={code}
            onChangeText={setCode}
          />
          <TouchableOpacity
            style={[
              styles.verifyBtn,
              { backgroundColor: colors.primaryContainer },
            ]}
            onPress={handleVerify}
            disabled={isVerifying || !code.trim()}
          >
            {isVerifying ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Text
                style={{
                  color: colors.primary,
                  fontWeight: '700',
                  fontSize: 13,
                }}
              >
                Check
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {preview && (
        <View
          style={[
            styles.previewBox,
            {
              backgroundColor: preview.found
                ? colors.successContainer
                : colors.errorContainer,
            },
          ]}
        >
          <Text
            style={{
              fontWeight: '700',
              fontSize: 13,
              color: preview.found ? colors.onSuccessContainer : colors.error,
            }}
          >
            {preview.found
              ? `Found: ${preview.name} (${preview.memberCount ?? 1} member${(preview.memberCount ?? 1) === 1 ? '' : 's'})`
              : preview.error || 'Invite code not found.'}
          </Text>
        </View>
      )}

      <View style={s.fieldGroup}>
        <Text style={s.label}>Your Display Name</Text>
        <TextInput
          style={s.input}
          placeholder="e.g. Mom, Dad, Grandma"
          placeholderTextColor={colors.onSurfaceVariant}
          value={displayName}
          onChangeText={setDisplayName}
        />
      </View>

      <View style={s.fieldGroup}>
        <Text style={s.label}>Your Role</Text>
        <View style={s.chipRow}>
          {ROLES.map((r) => (
            <TouchableOpacity
              key={r.value}
              style={[s.chip, role === r.value && s.chipActive]}
              onPress={() => setRole(r.value)}
            >
              <Text style={[s.chipText, role === r.value && s.chipTextActive]}>
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ModalSheet>
  );
};

const styles = StyleSheet.create({
  codeRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  verifyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewBox: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
});
