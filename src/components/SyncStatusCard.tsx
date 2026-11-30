import { Ionicons } from '@expo/vector-icons';
import type { LocalFirstClient } from 'local-lite';
import { useSyncMetrics, useSyncStatus } from 'local-lite/react';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import type { AppThemeColors } from '../constants/theme';
import { getSyncClient } from '../db';

interface SyncStatusCardProps {
  colors: AppThemeColors;
  userId?: string | null;
  provider?: 'google' | 'github' | 'local' | 'demo';
  cloudSyncEnabled: boolean;
  onToggleCloudSync?: (enabled: boolean) => void;
}

function formatTime(ts: number | null | undefined): string {
  if (!ts) return 'Never';
  return new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Live sync health for the signed-in account, driven by local-lite hooks. */
export function SyncStatusCard({
  colors,
  userId,
  provider,
  cloudSyncEnabled,
  onToggleCloudSync,
}: SyncStatusCardProps) {
  const [client, setClient] = useState<LocalFirstClient | null>(null);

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
  }, [userId, provider, cloudSyncEnabled]);

  const activeClient = userId ? client : null;
  const status = useSyncStatus(activeClient);
  const { metrics } = useSyncMetrics(activeClient, 5000);
  const styles = useMemo(() => createStyles(colors), [colors]);

  let label =
    provider === 'local'
      ? 'On-device only (sign in with Google to sync)'
      : 'Saved on this device only';
  let icon: keyof typeof Ionicons.glyphMap = 'phone-portrait-outline';
  let tint = colors.onSurfaceVariant;
  if (cloudSyncEnabled && provider !== 'local' && provider !== 'demo') {
    if (!status.isOnline) {
      label = 'Offline: changes will sync when back online';
      icon = 'cloud-offline-outline';
      tint = colors.onSurfaceVariant;
    } else {
      label = 'Up to date';
      icon = 'cloud-done-outline';
      tint = colors.primary;
    }
  }

  const failed = metrics?.outboxFailedCount ?? 0;
  const lastError = metrics?.lastPushError || metrics?.lastPullError;

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Sync Status</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <Ionicons name={icon} size={22} color={tint} />
          <Text style={[styles.label, { flex: 1 }]}>{label}</Text>
          {onToggleCloudSync && (
            <Switch
              value={cloudSyncEnabled && provider !== 'local' && provider !== 'demo'}
              onValueChange={onToggleCloudSync}
              disabled={!userId || provider === 'demo' || provider === 'local'}
              trackColor={{
                false: colors.outlineVariant,
                true: colors.primary,
              }}
            />
          )}
        </View>
        {cloudSyncEnabled && provider !== 'local' && provider !== 'demo' && (
          <View style={styles.details}>
            <View style={styles.detailsRow}>
              <Text style={styles.detail}>
                Pending changes: {status.pendingCount}
                {failed > 0 ? ` (${failed} failed)` : ''}
              </Text>
              <Text style={styles.detail}>
                Last sync: {formatTime(status.lastSyncedAt)}
              </Text>
            </View>
            {lastError ? (
              <Text style={[styles.detail, { color: colors.error }]}>
                {lastError}
              </Text>
            ) : null}
          </View>
        )}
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
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    label: { fontSize: 15, fontWeight: '600', color: colors.onSurface },
    details: { marginTop: 10, gap: 4 },
    detailsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    detail: { fontSize: 13, color: colors.onSurfaceVariant },
  });
