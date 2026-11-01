import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppThemeColors } from '../constants/theme';
import { useApp, type CloudBackupFile } from '../context/AppContext';

interface BackupVaultModalProps {
  visible: boolean;
  onClose: () => void;
}

export const BackupVaultModal: React.FC<BackupVaultModalProps> = ({ visible, onClose }) => {
  const insets = useSafeAreaInsets();
  const {
    isBackupEnabled,
    toggleBackupEnabled,
    driveProvider,
    changeDriveProvider,
    lastBackupTime,
    lastBackupFileName,
    fetchBackupsList,
    restoreBackup,
    deleteBackup,
    triggerBackup,
    isBackingUp,
    isRestoring,
    colors,
  } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [backups, setBackups] = useState<CloudBackupFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [restoringFileId, setRestoringFileId] = useState<string | null>(null);

  const driveLabel = driveProvider === 'onedrive' ? 'Microsoft OneDrive' : 'Google Drive';

  const formattedLastBackup = useMemo(() => {
    if (!lastBackupTime) return 'No backups created yet';
    try {
      return new Date(lastBackupTime).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return lastBackupTime;
    }
  }, [lastBackupTime]);

  const loadBackups = useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await fetchBackupsList();
      setBackups(list || []);
    } catch (err: any) {
      console.warn('Failed to list backups:', err);
      Alert.alert(
        'Cloud Drive Connection',
        `Could not retrieve backups from ${driveLabel}. Please check your connection or sign in. ${err?.message ? `(${err.message})` : ''}`
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchBackupsList, driveLabel]);

  useEffect(() => {
    let active = true;
    if (!visible) return;

    const timer = setTimeout(() => {
      if (active) {
        loadBackups();
      }
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [visible, loadBackups]);

  const handleRestore = (item: CloudBackupFile) => {
    Alert.alert(
      'Restore Database Snapshot',
      `Restore all records from "${item.name}"? Current data on this device will be replaced with the data in this snapshot.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore Database',
          style: 'destructive',
          onPress: async () => {
            setRestoringFileId(item.id || item.name);
            try {
              await restoreBackup(item.id || item.name);
              Alert.alert('Database Restored', `Successfully loaded database snapshot from ${item.name}.`);
              onClose();
            } catch (err: any) {
              Alert.alert('Restore Failed', err?.message || 'Failed to restore database snapshot.');
            } finally {
              setRestoringFileId(null);
            }
          },
        },
      ]
    );
  };

  const handleDelete = (item: CloudBackupFile) => {
    Alert.alert(
      'Delete Backup',
      `Are you sure you want to permanently delete "${item.name}" from ${driveLabel}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteBackup(item.id || item.name);
              await loadBackups();
            } catch (err: any) {
              Alert.alert('Delete Failed', err?.message || 'Failed to delete backup file.');
            }
          },
        },
      ]
    );
  };

  const handleBackupNow = async () => {
    try {
      const res = await triggerBackup();
      Alert.alert('Backup Created', `Created SQLite database snapshot "${res.fileName}" in ${driveLabel}.`);
      await loadBackups();
    } catch (err: any) {
      Alert.alert('Backup Failed', err?.message || 'Unable to create cloud backup.');
    }
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close vault modal backdrop"
        />
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom + 16, 28) },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTextCol}>
              <Text style={styles.title}>Cloud Backup & Vault</Text>
              <Text style={styles.subtitle}>
                Archive Data snapshots to your cloud drive
              </Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={loadBackups}
                style={styles.iconBtn}
                accessibilityLabel="Refresh backups"
                disabled={isLoading}
              >
                <Ionicons name="refresh" size={20} color={colors.onSurfaceVariant} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onClose}
                style={styles.iconBtn}
                accessibilityLabel="Close vault modal"
              >
                <Ionicons name="close" size={24} color={colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Scrollable Body */}
          <ScrollView
            style={styles.scrollList}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled={true}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            overScrollMode="never"
            bounces={true}
          >
                {/* 1. Activation Switch Card */}
                <View style={styles.card}>
                  <View style={styles.switchRow}>
                    <View style={styles.switchIconWrap}>
                      <Ionicons
                        name={isBackupEnabled ? 'cloud-done' : 'cloud-offline-outline'}
                        size={22}
                        color={isBackupEnabled ? colors.primary : colors.onSurfaceVariant}
                      />
                    </View>
                    <View style={styles.switchTextCol}>
                      <Text style={styles.switchTitle}>Activate Cloud Backup</Text>
                      <Text style={styles.switchSubtitle}>
                        Enable cloud backup options for your chosen drive. Backups are created when you tap Back Up Now.
                      </Text>
                    </View>
                    <Switch
                      value={isBackupEnabled}
                      onValueChange={(val) => toggleBackupEnabled(val)}
                      trackColor={{ false: colors.outlineVariant, true: colors.primary }}
                    />
                  </View>
                </View>

                {isBackupEnabled ? (
                  <>
                    {/* 2. Select Storage Drive */}
                    <View style={styles.card}>
                      <Text style={styles.sectionHeading}>Select Cloud Drive</Text>
                      <View style={styles.driveRow}>
                        {/* Google Drive */}
                        <TouchableOpacity
                          style={[
                            styles.driveBtn,
                            driveProvider === 'google' && [
                              styles.driveBtnActive,
                              {
                                borderColor: colors.primary,
                                backgroundColor: colors.primaryContainer,
                              },
                            ],
                          ]}
                          onPress={() => {
                            changeDriveProvider('google');
                          }}
                          activeOpacity={0.7}
                        >
                          <View style={styles.driveBtnHeader}>
                            <Ionicons
                              name="logo-google"
                              size={20}
                              color={driveProvider === 'google' ? colors.primary : colors.onSurfaceVariant}
                            />
                            {driveProvider === 'google' && (
                              <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                            )}
                          </View>
                          <Text
                            style={[
                              styles.driveBtnTitle,
                              driveProvider === 'google' && { color: colors.primary, fontWeight: '700' },
                            ]}
                          >
                            Google Drive
                          </Text>
                          <Text style={styles.driveBtnSub}>backups/*.db</Text>
                        </TouchableOpacity>

                        {/* OneDrive */}
                        <TouchableOpacity
                          style={[
                            styles.driveBtn,
                            driveProvider === 'onedrive' && [
                              styles.driveBtnActive,
                              {
                                borderColor: colors.primary,
                                backgroundColor: colors.primaryContainer,
                              },
                            ],
                          ]}
                          onPress={() => {
                            changeDriveProvider('onedrive');
                          }}
                          activeOpacity={0.7}
                        >
                          <View style={styles.driveBtnHeader}>
                            <Ionicons
                              name="logo-windows"
                              size={20}
                              color={driveProvider === 'onedrive' ? colors.primary : colors.onSurfaceVariant}
                            />
                            {driveProvider === 'onedrive' && (
                              <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                            )}
                          </View>
                          <Text
                            style={[
                              styles.driveBtnTitle,
                              driveProvider === 'onedrive' && { color: colors.primary, fontWeight: '700' },
                            ]}
                          >
                            OneDrive
                          </Text>
                          <Text style={styles.driveBtnSub}>approot/backups/*.db</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* 3. Database Snapshot Details */}
                    <View style={styles.card}>
                      <View style={styles.dbInfoHead}>
                        <View style={styles.dbBadge}>
                          <Ionicons name="server-outline" size={14} color={colors.primary} />
                          <Text style={styles.dbBadgeText}>SQLite 3 (.db)</Text>
                        </View>
                        <Text style={styles.targetLabel}>Drive: {driveLabel}</Text>
                      </View>

                      <View style={styles.infoLine}>
                        <Text style={styles.infoKey}>Last Snapshot:</Text>
                        <Text style={styles.infoVal}>{formattedLastBackup}</Text>
                      </View>

                      {lastBackupFileName ? (
                        <View style={styles.infoLine}>
                          <Text style={styles.infoKey}>Latest File:</Text>
                          <Text style={styles.infoFile} numberOfLines={1}>
                            {lastBackupFileName}
                          </Text>
                        </View>
                      ) : null}

                      {/* Immediate Backup Action Button */}
                      <TouchableOpacity
                        style={[styles.primaryBackupBtn, { backgroundColor: colors.primary }]}
                        onPress={handleBackupNow}
                        activeOpacity={0.8}
                        disabled={isBackingUp}
                      >
                        {isBackingUp ? (
                          <ActivityIndicator size="small" color={colors.onPrimary} />
                        ) : (
                          <>
                            <Ionicons name="cloud-upload" size={17} color={colors.onPrimary} />
                            <Text style={[styles.primaryBackupBtnText, { color: colors.onPrimary }]}>
                              Back Up Now
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>

                    {/* 4. Archives Stored in Drive */}
                    <View style={styles.card}>
                      <Text style={styles.sectionHeading}>Archived Snapshots on {driveLabel}</Text>

                      {isLoading ? (
                        <View style={styles.centerLoading}>
                          <ActivityIndicator size="small" color={colors.primary} />
                          <Text style={styles.loadingText}>Fetching .db archives...</Text>
                        </View>
                      ) : backups.length === 0 ? (
                        <View style={styles.emptyContainer}>
                          <Ionicons name="cube-outline" size={32} color={colors.primary} />
                          <Text style={styles.emptyTitle}>No .db Backups Found</Text>
                          <Text style={styles.emptySubtitle}>
                            You have not archived any SQLite database snapshots to {driveLabel} yet. Tap &quot;Back Up Now&quot; above to create one.
                          </Text>

                        </View>
                      ) : (
                        <View style={styles.archivesList}>
                          {backups.map((item) => {
                            const isItemRestoring = restoringFileId === (item.id || item.name);
                            return (
                              <View key={item.id || item.name} style={styles.archiveItem}>
                                <View style={styles.archiveMeta}>
                                  <Text style={styles.archiveName} numberOfLines={1}>
                                    {item.name}
                                  </Text>
                                  <View style={styles.archiveSubRow}>
                                    {item.modifiedAt ? (
                                      <Text style={styles.archiveSubText}>
                                        {formatDate(item.modifiedAt)}
                                      </Text>
                                    ) : null}
                                    {item.size ? (
                                      <Text style={styles.archiveSubText}>
                                        • {formatSize(item.size)}
                                      </Text>
                                    ) : null}
                                  </View>
                                </View>

                                <View style={styles.archiveActions}>
                                  <TouchableOpacity
                                    style={styles.deleteIconBtn}
                                    onPress={() => handleDelete(item)}
                                    activeOpacity={0.7}
                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                  >
                                    <Ionicons name="trash-outline" size={17} color={colors.error} />
                                  </TouchableOpacity>

                                  <TouchableOpacity
                                    style={[styles.restoreBtn, { backgroundColor: colors.primary }]}
                                    onPress={() => handleRestore(item)}
                                    activeOpacity={0.8}
                                    disabled={isItemRestoring || isRestoring}
                                  >
                                    {isItemRestoring ? (
                                      <ActivityIndicator size="small" color={colors.onPrimary} />
                                    ) : (
                                      <>
                                        <Ionicons name="download-outline" size={14} color={colors.onPrimary} />
                                        <Text style={[styles.restoreBtnText, { color: colors.onPrimary }]}>
                                          Restore
                                        </Text>
                                      </>
                                    )}
                                  </TouchableOpacity>
                                </View>
                              </View>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  </>
                ) : (
                  <View style={styles.card}>
                    <View style={styles.disabledPrompt}>
                      <Ionicons name="shield-checkmark-outline" size={28} color={colors.onSurfaceVariant} />
                      <Text style={styles.disabledPromptTitle}>Cloud Backup is Off</Text>
                      <Text style={styles.disabledPromptText}>
                        Turn this on to choose a drive and create a backup when you tap Back Up Now. Nothing is uploaded while this setting is off.
                      </Text>
                    </View>
                  </View>
                )}


                {/* Storage & Privacy Disclaimer */}
                <View style={styles.disclaimerBox}>
                  <Ionicons name="information-circle-outline" size={16} color={colors.primary} style={{ marginTop: 2 }} />
                  <Text style={styles.disclaimerBoxText}>
                    {isBackupEnabled
                      ? `Backups contain a copy of this profile's SQLite database, which may include sensitive child health information. A backup is uploaded to your selected ${driveLabel} account only when you tap Back Up Now. Automatic Convex record sync is separate. Manage the backup copy and its access through that cloud provider.`
                      : 'Backups contain a copy of this profile’s SQLite database and may include sensitive child health information. No Drive backup is uploaded unless you enable this feature and tap Back Up Now. Automatic Convex record sync is separate.'}
                  </Text>
                </View>
            </ScrollView>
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
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      maxHeight: '85%',
      paddingHorizontal: 20,
      paddingTop: 20,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
    },
    headerTextCol: {
      flex: 1,
      paddingRight: 12,
    },
    title: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.onSurface,
      letterSpacing: -0.2,
    },
    subtitle: {
      fontSize: 13,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    iconBtn: {
      padding: 6,
      borderRadius: 9999,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scrollList: {
      marginTop: 12,
      maxHeight: 460,
    },
    scrollContent: {
      paddingBottom: 16,
      gap: 12,
    },
    card: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    switchIconWrap: {
      width: 40,
      height: 40,
      borderRadius: 10,
      backgroundColor: colors.primaryContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    switchTextCol: {
      flex: 1,
    },
    switchTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
    },
    switchSubtitle: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 2,
      lineHeight: 16,
    },
    sectionHeading: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.onSurfaceVariant,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 10,
    },
    driveRow: {
      flexDirection: 'row',
      gap: 10,
    },
    driveBtn: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 12,
      borderWidth: 1.5,
      borderColor: colors.outlineVariant,
    },
    driveBtnActive: {
      borderWidth: 1.5,
    },
    driveBtnHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    driveBtnTitle: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.onSurface,
    },
    driveBtnSub: {
      fontSize: 10,
      color: colors.onSurfaceVariant,
      marginTop: 2,
      fontFamily: 'monospace',
    },
    dbInfoHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    dbBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
    },
    dbBadgeText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.primary,
    },
    targetLabel: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
    },
    infoLine: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    infoKey: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
    },
    infoVal: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.onSurface,
    },
    infoFile: {
      fontSize: 11,
      fontWeight: '500',
      color: colors.primary,
      fontFamily: 'monospace',
      maxWidth: '65%',
    },
    primaryBackupBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 12,
      borderRadius: 12,
      marginTop: 10,
    },
    primaryBackupBtnText: {
      fontSize: 14,
      fontWeight: '700',
    },
    centerLoading: {
      paddingVertical: 20,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    loadingText: {
      fontSize: 13,
      color: colors.onSurfaceVariant,
    },
    emptyContainer: {
      paddingVertical: 16,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    emptyTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onSurface,
    },
    emptySubtitle: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 16,
      paddingHorizontal: 12,
    },
    archivesList: {
      gap: 8,
    },
    archiveItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.surface,
      borderRadius: 10,
      padding: 10,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      gap: 8,
    },
    archiveMeta: {
      flex: 1,
    },
    archiveName: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.onSurface,
      fontFamily: 'monospace',
    },
    archiveSubRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 3,
      gap: 4,
    },
    archiveSubText: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
    },
    archiveActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    deleteIconBtn: {
      padding: 6,
      borderRadius: 6,
    },
    restoreBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
    },
    restoreBtnText: {
      fontSize: 12,
      fontWeight: '600',
    },
    disabledPrompt: {
      paddingVertical: 14,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    disabledPromptTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onSurface,
    },
    disabledPromptText: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 17,
      paddingHorizontal: 8,
    },
    disclaimerBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      marginTop: 6,
    },
    disclaimerBoxText: {
      flex: 1,
      fontSize: 12,
      color: colors.onSurfaceVariant,
      lineHeight: 17,
    },
  });

