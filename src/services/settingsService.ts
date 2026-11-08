import * as SecureStore from 'expo-secure-store';
import type { ThemeMode } from '../constants/theme';

export type WeightUnit = 'kg' | 'lbs';
export type HeightUnit = 'cm' | 'in';
export type TemperatureUnit = 'C' | 'F';

export interface AppSettings {
  themeMode: ThemeMode;
  weightUnit: WeightUnit;
  heightUnit: HeightUnit;
  tempUnit: TemperatureUnit;
  doseReminders: boolean;
  milestoneReminders: boolean;
  cloudSyncEnabled: boolean;
  activeChildId: string | null;
}

export const SETTINGS_KEYS = {
  THEME_MODE: 'kinder_theme_mode',
  WEIGHT_UNIT: 'kinder_setting_weight_unit',
  HEIGHT_UNIT: 'kinder_setting_height_unit',
  TEMP_UNIT: 'kinder_setting_temp_unit',
  DOSE_REMINDERS: 'kinder_setting_dose_reminders',
  MILESTONE_REMINDERS: 'kinder_setting_milestone_reminders',
  CLOUD_SYNC_ENABLED: 'kinder_setting_cloud_sync_enabled',
  ACTIVE_CHILD_ID: 'kinder_active_child_id',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'device',
  weightUnit: 'kg',
  heightUnit: 'cm',
  tempUnit: 'C',
  doseReminders: true,
  milestoneReminders: true,
  cloudSyncEnabled: false,
  activeChildId: null,
};

function readSecureSetting(key: string): string | null {
  try {
    return SecureStore.getItem(key);
  } catch {
    return null;
  }
}

function writeSecureSetting(key: string, value: string): void {
  try {
    SecureStore.setItem(key, value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED,
    });
  } catch (err) {
    console.warn(`Failed to save secure setting "${key}":`, err);
  }
}

function getSetting<T>(
  key: string,
  defaultValue: T,
  isValid?: (val: string) => boolean,
): T {
  const val = readSecureSetting(key);
  if (val === null) return defaultValue;
  if (typeof defaultValue === 'boolean')
    return (val === 'true') as unknown as T;
  if (isValid && !isValid(val)) return defaultValue;
  return val as unknown as T;
}

function setSetting(key: string, value: string | boolean): void {
  writeSecureSetting(
    key,
    typeof value === 'boolean' ? (value ? 'true' : 'false') : value,
  );
}

export const getThemeModeSync = (): ThemeMode =>
  getSetting(
    SETTINGS_KEYS.THEME_MODE,
    DEFAULT_SETTINGS.themeMode,
    (v) => v === 'light' || v === 'dark' || v === 'device',
  );

export const setThemeModeSync = (mode: ThemeMode) =>
  setSetting(SETTINGS_KEYS.THEME_MODE, mode);

export const getWeightUnitSync = (): WeightUnit =>
  getSetting(
    SETTINGS_KEYS.WEIGHT_UNIT,
    DEFAULT_SETTINGS.weightUnit,
    (v) => v === 'kg' || v === 'lbs',
  );

export const setWeightUnitSync = (unit: WeightUnit) =>
  setSetting(SETTINGS_KEYS.WEIGHT_UNIT, unit);

export const getHeightUnitSync = (): HeightUnit =>
  getSetting(
    SETTINGS_KEYS.HEIGHT_UNIT,
    DEFAULT_SETTINGS.heightUnit,
    (v) => v === 'cm' || v === 'in',
  );

export const setHeightUnitSync = (unit: HeightUnit) =>
  setSetting(SETTINGS_KEYS.HEIGHT_UNIT, unit);

export const getTempUnitSync = (): TemperatureUnit =>
  getSetting(
    SETTINGS_KEYS.TEMP_UNIT,
    DEFAULT_SETTINGS.tempUnit,
    (v) => v === 'C' || v === 'F',
  );

export const setTempUnitSync = (unit: TemperatureUnit) =>
  setSetting(SETTINGS_KEYS.TEMP_UNIT, unit);

export const getDoseRemindersSync = (): boolean =>
  getSetting(SETTINGS_KEYS.DOSE_REMINDERS, DEFAULT_SETTINGS.doseReminders);

export const setDoseRemindersSync = (enabled: boolean) =>
  setSetting(SETTINGS_KEYS.DOSE_REMINDERS, enabled);

export const getMilestoneRemindersSync = (): boolean =>
  getSetting(
    SETTINGS_KEYS.MILESTONE_REMINDERS,
    DEFAULT_SETTINGS.milestoneReminders,
  );

export const setMilestoneRemindersSync = (enabled: boolean) =>
  setSetting(SETTINGS_KEYS.MILESTONE_REMINDERS, enabled);

export const getCloudSyncEnabledSync = (): boolean =>
  getSetting(
    SETTINGS_KEYS.CLOUD_SYNC_ENABLED,
    DEFAULT_SETTINGS.cloudSyncEnabled,
  );

export const setCloudSyncEnabledSync = (enabled: boolean) =>
  setSetting(SETTINGS_KEYS.CLOUD_SYNC_ENABLED, enabled);

export const getActiveChildIdSync = (): string | null =>
  readSecureSetting(SETTINGS_KEYS.ACTIVE_CHILD_ID);

export const setActiveChildIdSync = (childId: string | null) => {
  if (childId) {
    writeSecureSetting(SETTINGS_KEYS.ACTIVE_CHILD_ID, childId);
  } else {
    SecureStore.deleteItemAsync(SETTINGS_KEYS.ACTIVE_CHILD_ID).catch(() => {});
  }
};

export function getAllSettingsSync(): AppSettings {
  return {
    themeMode: getThemeModeSync(),
    weightUnit: getWeightUnitSync(),
    heightUnit: getHeightUnitSync(),
    tempUnit: getTempUnitSync(),
    doseReminders: getDoseRemindersSync(),
    milestoneReminders: getMilestoneRemindersSync(),
    cloudSyncEnabled: getCloudSyncEnabledSync(),
    activeChildId: getActiveChildIdSync(),
  };
}
