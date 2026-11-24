import { Ionicons } from '@expo/vector-icons';
import type React from 'react';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type { AppThemeColors } from '../constants/theme';
import { changeLocalPassword } from '../auth/local';

interface ChangePasswordModalProps {
  visible: boolean;
  userId: string;
  colors: AppThemeColors;
  onClose: () => void;
}

const MIN_LENGTH = 8;

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  visible,
  userId,
  colors,
  onClose,
}) => {
  const styles = useMemo(() => createStyles(colors), [colors]);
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
    if (newPassword.length < MIN_LENGTH)
      return setError(`New password must be at least ${MIN_LENGTH} characters.`);
    if (newPassword !== confirm) return setError('Passwords do not match.');
    setBusy(true);
    setError(null);
    try {
      await changeLocalPassword(userId, oldPassword, newPassword);
      Alert.alert('Password updated', 'Your password has been changed.');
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
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={close}
    >
      <Pressable style={styles.backdrop} onPress={close}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.header}>
            <Text style={styles.title}>Change Password</Text>
            <TouchableOpacity onPress={close} hitSlop={10}>
              <Ionicons name="close" size={22} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.input}
            placeholder="Current password"
            placeholderTextColor={colors.onSurfaceVariant}
            secureTextEntry
            autoCapitalize="none"
            value={oldPassword}
            onChangeText={setOldPassword}
          />
          <TextInput
            style={styles.input}
            placeholder="New password"
            placeholderTextColor={colors.onSurfaceVariant}
            secureTextEntry
            autoCapitalize="none"
            value={newPassword}
            onChangeText={setNewPassword}
          />
          <TextInput
            style={styles.input}
            placeholder="Confirm new password"
            placeholderTextColor={colors.onSurfaceVariant}
            secureTextEntry
            autoCapitalize="none"
            value={confirm}
            onChangeText={setConfirm}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.button, busy && { opacity: 0.6 }]}
            onPress={submit}
            disabled={busy}
            activeOpacity={0.8}
          >
            {busy ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Text style={styles.buttonText}>Update Password</Text>
            )}
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.45)',
      justifyContent: 'center',
      padding: 24,
    },
    sheet: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 20,
      gap: 12,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    title: { fontSize: 18, fontWeight: '700', color: colors.onSurface },
    input: {
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      color: colors.onSurface,
    },
    error: { color: colors.error, fontSize: 13 },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: 'center',
    },
    buttonText: { color: colors.onPrimary, fontWeight: '700', fontSize: 15 },
  });
