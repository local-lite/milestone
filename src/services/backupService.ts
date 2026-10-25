import AsyncStorage from 'expo-sqlite/kv-store';
import { type CloudBackupFile } from 'local-lite/backups';

import { googleAuthClient, microsoftAuthClient } from '../auth';
import { getSyncClient } from '../db';

export type { CloudBackupFile };
export type DriveProvider = 'google' | 'onedrive';


export interface BackupPreferences {
  isEnabled: boolean;
  driveProvider: DriveProvider;
  lastBackupTime: string | null;
  lastBackupFileName: string | null;
}

const STORAGE_KEY_ENABLED = 'kinder_backup_enabled';
const STORAGE_KEY_PROVIDER = 'kinder_backup_drive_provider';
const STORAGE_KEY_LAST_TIME = 'kinder_backup_last_time';
const STORAGE_KEY_LAST_FILE = 'kinder_backup_last_file';

export const googleDriveBackupClient = googleAuthClient.createDriveBackupClient();

export const oneDriveBackupClient = microsoftAuthClient.createOneDriveBackupClient();


export function getBackupClient(provider: DriveProvider) {
  return provider === 'onedrive' ? oneDriveBackupClient : googleDriveBackupClient;
}

export async function getBackupPreferences(): Promise<BackupPreferences> {
  try {
    const [enabledStr, providerStr, lastTime, lastFile] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEY_ENABLED),
      AsyncStorage.getItem(STORAGE_KEY_PROVIDER),
      AsyncStorage.getItem(STORAGE_KEY_LAST_TIME),
      AsyncStorage.getItem(STORAGE_KEY_LAST_FILE),
    ]);

    const isEnabled = enabledStr === 'true';
    const driveProvider: DriveProvider =
      providerStr === 'onedrive' ? 'onedrive' : 'google';

    return {
      isEnabled,
      driveProvider,
      lastBackupTime: lastTime || null,
      lastBackupFileName: lastFile || null,
    };
  } catch (err) {
    console.warn('Failed to load backup preferences:', err);
    return {
      isEnabled: false,
      driveProvider: 'google',
      lastBackupTime: null,
      lastBackupFileName: null,
    };
  }
}

export async function setBackupEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY_ENABLED, enabled ? 'true' : 'false');
}

export async function setDriveProvider(provider: DriveProvider): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY_PROVIDER, provider);
}

export async function createCloudBackup(
  userId?: string | null,
  providerOverride?: DriveProvider
): Promise<{ fileName: string; timestamp: string }> {
  const prefs = await getBackupPreferences();
  const provider = providerOverride || prefs.driveProvider;
  const backupClient = getBackupClient(provider);

  const isConnected = await backupClient.isConnected();
  if (!isConnected) {
    const connected = await backupClient.connect();
    if (!connected) {
      const driveLabel = provider === 'onedrive' ? 'Microsoft OneDrive' : 'Google Drive';
      throw new Error(`Please authenticate with ${driveLabel} before initiating a backup.`);
    }
  }

  const localClient = await getSyncClient(userId);

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const safeUser = userId ? userId.replace(/[^a-zA-Z0-9_-]/g, '_') : 'parent';
  const fileName = `milestone_${safeUser}_${timestamp}.db`;

  if (!backupClient.backup) {
    throw new Error('Backup operation is not supported by the selected client.');
  }

  await backupClient.backup(localClient, { fileName });

  const nowIso = new Date().toISOString();
  await Promise.all([
    AsyncStorage.setItem(STORAGE_KEY_LAST_TIME, nowIso),
    AsyncStorage.setItem(STORAGE_KEY_LAST_FILE, fileName),
  ]);

  return { fileName, timestamp: nowIso };
}

export async function listCloudBackups(
  providerOverride?: DriveProvider
): Promise<CloudBackupFile[]> {
  const prefs = await getBackupPreferences();
  const provider = providerOverride || prefs.driveProvider;
  const backupClient = getBackupClient(provider);

  const isConnected = await backupClient.isConnected();
  if (!isConnected) {
    return [];
  }

  return backupClient.list();
}

export async function restoreCloudBackup(
  fileIdOrName: string,
  userId?: string | null,
  providerOverride?: DriveProvider
): Promise<void> {
  const prefs = await getBackupPreferences();
  const provider = providerOverride || prefs.driveProvider;
  const backupClient = getBackupClient(provider);

  const isConnected = await backupClient.isConnected();
  if (!isConnected) {
    const connected = await backupClient.connect();
    if (!connected) {
      const driveLabel = provider === 'onedrive' ? 'Microsoft OneDrive' : 'Google Drive';
      throw new Error(`Please authenticate with ${driveLabel} before restoring a backup.`);
    }
  }

  const localClient = await getSyncClient(userId);

  if (!backupClient.restore) {
    throw new Error('Restore operation is not supported by the selected client.');
  }

  await backupClient.restore(localClient, fileIdOrName);
}

export async function deleteCloudBackup(
  fileIdOrName: string,
  providerOverride?: DriveProvider
): Promise<void> {
  const prefs = await getBackupPreferences();
  const provider = providerOverride || prefs.driveProvider;
  const backupClient = getBackupClient(provider);

  if (backupClient.deleteBackup) {
    await backupClient.deleteBackup(fileIdOrName);
  } else if (backupClient.delete) {
    await backupClient.delete(fileIdOrName);
  }
}

export async function isDriveConnected(providerOverride?: DriveProvider): Promise<boolean> {
  try {
    const prefs = await getBackupPreferences();
    const provider = providerOverride || prefs.driveProvider;
    const backupClient = getBackupClient(provider);
    return await backupClient.isConnected();
  } catch {
    return false;
  }
}

export async function connectDrive(providerOverride?: DriveProvider): Promise<boolean> {
  const prefs = await getBackupPreferences();
  const provider = providerOverride || prefs.driveProvider;
  const backupClient = getBackupClient(provider);
  return await backupClient.connect();
}


