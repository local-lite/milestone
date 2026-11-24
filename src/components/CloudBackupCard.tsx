import { Ionicons } from '@expo/vector-icons';
import type { LocalFirstClient } from 'local-lite';
import { useGoogleDriveBackup } from 'local-lite/react';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type { AppThemeColors } from '../constants/theme';
import { getSyncClient } from '../db';
import { googleDriveBackupClient } from '../services/backupService';

interface CloudBackupCardProps {
  colors: AppThemeColors;
  userId?: string | null;
  provider?: 'google' | 'github' | 'local' | 'demo';
  onRestored?: () => void;
}

function formatBytes(size?: number): string {
  if (!size) return '';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Google Drive cloud backup & restore section powered by local-lite
 * (`GoogleDriveBackupClient` + `useGoogleDriveBackup`), supporting optional
 * AES-256-GCM passphrase encryption.
 */
export function CloudBackupCard({
  colors,
  userId,
  provider,
  onRestored,
}: CloudBackupCardProps) {
  const [client, setClient] = useState<LocalFirstClient | null>(null);
  const [passphrase, setPassphrase] = useState('');

  useEffect(() => {
    if (!userId) return;
    let active = true;
    getSyncClient(userId, provider)
      .then((c) => {
        if (active) setClient(c);
      })
      .catch(() => {
        if (active) setClient(null);
      });
    return () => {
      active = false;
    };
  }, [userId, provider]);

  const activeClient = userId ? client : null;

  const {
    isConnected,
    isLoading,
    isBackingUp,
    isRestoring,
    backups,
    lastBackupAt,
    error,
    connect,
    disconnect,
    refreshBackups,
    backup,
    restore,
    deleteBackup,
  } = useGoogleDriveBackup(googleDriveBackupClient, activeClient ?? undefined, {
    passphrase: passphrase.trim() || undefined,
  });

  const styles = useMemo(() => createStyles(colors), [colors]);
  const busy = isLoading || isBackingUp || isRestoring;

  const handleBackup = async () => {
    try {
      const name = await backup({
        fileName: `milestone-backup-${Date.now()}.db`,
        passphrase: passphrase.trim() || undefined,
      });
      Alert.alert(
        'Backup Complete',
        `Saved ${name} to your Google Drive app folder.`,
      );
    } catch (err) {
      Alert.alert(
        'Backup Failed',
        err instanceof Error ? err.message : 'Could not upload backup.',
      );
    }
  };

  const handleRestore = (fileId: string, fileName: string) => {
    Alert.alert(
      'Restore Backup?',
      `Replace your local records with "${fileName}"? If this backup was encrypted, enter the same passphrase first.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          style: 'destructive',
          onPress: async () => {
            try {
              await restore(fileId, {
                passphrase: passphrase.trim() || undefined,
              });
              onRestored?.();
              Alert.alert(
                'Restore Complete',
                'Your local database has been restored.',
              );
            } catch (err) {
              Alert.alert(
                'Restore Failed',
                err instanceof Error
                  ? err.message
                  : 'Could not restore backup. Check your passphrase.',
              );
            }
          },
        },
      ],
    );
  };

  const handleDelete = (fileId: string, fileName: string) => {
    Alert.alert('Delete Cloud Backup?', `Delete "${fileName}" from Drive?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void deleteBackup(fileId).catch(() => {});
        },
      },
    ]);
  };

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Google Drive Backups</Text>
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Ionicons
            name={isConnected ? 'cloud-done-outline' : 'cloud-upload-outline'}
            size={22}
            color={isConnected ? colors.primary : colors.onSurfaceVariant}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>
              {isConnected
                ? 'Google Drive Connected'
                : 'Google Drive Backups'}
            </Text>
            <Text style={styles.subtitle}>
              {isConnected
                ? lastBackupAt
                  ? `Last backup: ${new Date(lastBackupAt).toLocaleString()}`
                  : `${backups.length} backup${backups.length === 1 ? '' : 's'} in Drive app folder`
                : 'Save a private backup of your family’s records to your Google Drive'}
            </Text>
          </View>
        </View>

        {!isConnected ? (
          <TouchableOpacity
            style={[styles.primaryBtn, busy && { opacity: 0.6 }]}
            onPress={() => {
              void connect();
            }}
            disabled={busy}
            activeOpacity={0.8}
          >
            {busy ? (
              <ActivityIndicator color={colors.onPrimary} size="small" />
            ) : (
              <Text style={styles.primaryBtnText}>Connect Google Drive</Text>
            )}
          </TouchableOpacity>
        ) : (
          <>
            <TextInput
              style={styles.input}
              placeholder="Optional backup password (for extra privacy)"
              placeholderTextColor={colors.onSurfaceVariant}
              secureTextEntry
              autoCapitalize="none"
              value={passphrase}
              onChangeText={setPassphrase}
            />

            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={[styles.primaryBtn, { flex: 1 }, busy && { opacity: 0.6 }]}
                onPress={handleBackup}
                disabled={busy || !client}
                activeOpacity={0.8}
              >
                {isBackingUp ? (
                  <ActivityIndicator color={colors.onPrimary} size="small" />
                ) : (
                  <Text style={styles.primaryBtnText}>Backup Now</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => {
                  void refreshBackups();
                }}
                disabled={busy}
              >
                <Ionicons name="refresh" size={18} color={colors.onSurface} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => {
                  void disconnect();
                }}
                disabled={busy}
              >
                <Ionicons
                  name="log-out-outline"
                  size={18}
                  color={colors.error}
                />
              </TouchableOpacity>
            </View>

            {backups.length > 0 && (
              <View style={styles.list}>
                {backups.slice(0, 5).map((file) => (
                  <View key={file.id} style={styles.backupRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.backupName} numberOfLines={1}>
                        {file.name}
                      </Text>
                      <Text style={styles.backupMeta}>
                        {formatBytes(file.size)}
                        {file.modifiedAt
                          ? ` • ${new Date(file.modifiedAt).toLocaleDateString()}`
                          : ''}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.smallBtn}
                      onPress={() => handleRestore(file.id, file.name)}
                      disabled={busy}
                    >
                      <Text style={styles.smallBtnText}>Restore</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.iconBtn}
                      onPress={() => handleDelete(file.id, file.name)}
                      disabled={busy}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={16}
                        color={colors.error}
                      />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        {error ? <Text style={styles.error}>{error.message}</Text> : null}
      </View>
    </View>
  );
}

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    section: { marginBottom: 20 },
    sectionTitle: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.onSurfaceVariant,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 8,
      marginLeft: 4,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      padding: 16,
      gap: 12,
    },
    headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    title: { fontSize: 15, fontWeight: '700', color: colors.onSurface },
    subtitle: { fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
    input: {
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 14,
      color: colors.onSurface,
    },
    actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    primaryBtn: {
      backgroundColor: colors.primary,
      borderRadius: 10,
      paddingVertical: 11,
      paddingHorizontal: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryBtnText: {
      color: colors.onPrimary,
      fontWeight: '700',
      fontSize: 14,
    },
    secondaryBtn: {
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      borderRadius: 10,
      padding: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    list: { gap: 8, marginTop: 4 },
    backupRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingTop: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.outlineVariant,
    },
    backupName: { fontSize: 13, fontWeight: '600', color: colors.onSurface },
    backupMeta: { fontSize: 11, color: colors.onSurfaceVariant },
    smallBtn: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      backgroundColor: colors.primaryContainer,
    },
    smallBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.primary,
    },
    iconBtn: { padding: 6 },
    error: { color: colors.error, fontSize: 12 },
  });
