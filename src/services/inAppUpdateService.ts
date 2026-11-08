import { Alert, Platform } from 'react-native';
import NativeInAppUpdates from 'native-in-app-updates';

export type UpdateCheckResult =
  'UPDATE_STARTED' | 'NO_UPDATE_AVAILABLE' | 'NOT_SUPPORTED' | 'ERROR';

export type UpdateMode = 'FLEXIBLE' | 'IMMEDIATE';

export interface CheckForUpdateOptions {
  mode?: UpdateMode;
  silent?: boolean;
}

/**
 * Checks if in-app updates via Google Play Core are supported on this device/platform.
 */
export function isUpdateSupported(): boolean {
  return (
    Platform.OS === 'android' &&
    typeof NativeInAppUpdates?.checkAndPromptForUpdate === 'function'
  );
}

/**
 * Checks for available updates and prompts the user using Google Play In-App Updates.
 *
 * @param options.mode 'FLEXIBLE' (downloads in background) or 'IMMEDIATE' (full-screen blocking update)
 * @param options.silent If true, suppresses "No updates available" alerts (ideal for startup/background checks).
 */
export async function checkForAppUpdate(
  options: CheckForUpdateOptions = {},
): Promise<UpdateCheckResult> {
  const { mode = 'FLEXIBLE', silent = true } = options;

  if (!isUpdateSupported()) {
    if (!silent) {
      Alert.alert(
        'Updates Not Supported',
        'In-app updates are available on Android devices installed via the Google Play Store.',
      );
    }
    return 'NOT_SUPPORTED';
  }

  try {
    const result = await NativeInAppUpdates.checkAndPromptForUpdate(mode);

    if (result === 'UPDATE_STARTED') {
      return 'UPDATE_STARTED';
    }

    if (result === 'NO_UPDATE_AVAILABLE') {
      if (!silent) {
        Alert.alert(
          'Up to Date',
          'You are using the latest version of Milestone Health.',
        );
      }
      return 'NO_UPDATE_AVAILABLE';
    }

    return 'NO_UPDATE_AVAILABLE';
  } catch (error: any) {
    console.warn('In-app update check failed:', error?.message || error);
    if (!silent) {
      Alert.alert(
        'Update Check',
        'Could not check for updates right now. Please verify your internet connection and Google Play Services.',
      );
    }
    return 'ERROR';
  }
}

/**
 * Checks the status of a flexible update on Android.
 * Returns 'DOWNLOADED' | 'DOWNLOADING' | 'UNKNOWN'
 */
export async function getFlexibleUpdateStatus(): Promise<string> {
  if (!isUpdateSupported()) return 'UNKNOWN';
  try {
    return await NativeInAppUpdates.getFlexibleUpdateStatus();
  } catch {
    return 'UNKNOWN';
  }
}

/**
 * Completes a downloaded flexible update, restarting the app.
 */
export async function completeFlexibleUpdate(): Promise<void> {
  if (!isUpdateSupported()) return;
  try {
    await NativeInAppUpdates.completeFlexibleUpdate();
  } catch (error: any) {
    console.warn(
      'Failed to complete flexible update:',
      error?.message || error,
    );
  }
}
