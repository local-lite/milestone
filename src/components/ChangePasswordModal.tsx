import type React from 'react';
import { useMemo, useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import { changeLocalPassword } from '../auth/local';
import type { AppThemeColors } from '../constants/theme';
import { ModalSheet, createFormStyles } from './ModalSheet';

interface ChangePasswordModalProps {
  visible: boolean;
  userId: string;
  colors: AppThemeColors;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  visible,
  userId,
  colors,
  onClose,
}) => {
  const s = useMemo(() => createFormStyles(colors), [colors]);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setOldPassword('');
    setNewPassword('');
    setConfirm('');
    setError(null);
    onClose();
  };

  const submit = async () => {
    if (!oldPassword) return setError('Enter your current password.');
    if (newPassword.length < 8)
      return setError('New password must be at least 8 characters.');
    if (newPassword !== confirm) return setError('Passwords do not match.');
    setBusy(true);
    setError(null);
    try {
      await changeLocalPassword(userId, oldPassword, newPassword);
      Alert.alert('Password Updated', 'Your password has been changed.');
      close();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not change the password.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalSheet
      visible={visible}
      title="Change Password"
      subtitle="Update your account password on this device"
      onClose={close}
      onSave={() => void submit()}
      saveLabel={busy ? 'Updating...' : 'Update Password'}
      saveDisabled={busy}
    >
      <View style={s.fieldGroup}>
        <Text style={s.label}>Current Password</Text>
        <TextInput
          style={s.input}
          placeholder="Current password"
          placeholderTextColor={colors.onSurfaceVariant}
          secureTextEntry
          autoCapitalize="none"
          value={oldPassword}
          onChangeText={setOldPassword}
        />
      </View>
      <View style={s.fieldGroup}>
        <Text style={s.label}>New Password</Text>
        <TextInput
          style={s.input}
          placeholder="At least 8 characters"
          placeholderTextColor={colors.onSurfaceVariant}
          secureTextEntry
          autoCapitalize="none"
          value={newPassword}
          onChangeText={setNewPassword}
        />
      </View>
      <View style={s.fieldGroup}>
        <Text style={s.label}>Confirm New Password</Text>
        <TextInput
          style={s.input}
          placeholder="Re-enter new password"
          placeholderTextColor={colors.onSurfaceVariant}
          secureTextEntry
          autoCapitalize="none"
          value={confirm}
          onChangeText={setConfirm}
        />
      </View>
      {error ? (
        <Text style={{ color: colors.error, fontSize: 13 }}>{error}</Text>
      ) : null}
    </ModalSheet>
  );
};
