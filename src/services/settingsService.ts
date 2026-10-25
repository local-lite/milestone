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
  activeChildId: string | null;
}

export const SETTINGS_KEYS = {
  THEME_MODE: 'kinder_theme_mode',
  WEIGHT_UNIT: 'kinder_setting_weight_unit',
  HEIGHT_UNIT: 'kinder_setting_height_unit',
  TEMP_UNIT: 'kinder_setting_temp_unit',
  DOSE_REMINDERS: 'kinder_setting_dose_reminders',
  MILESTONE_REMINDERS: 'kinder_setting_milestone_reminders',
  ACTIVE_CHILD_ID: 'kinder_active_child_id',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'device',
  weightUnit: 'kg',
  heightUnit: 'cm',
  tempUnit: 'C',
  doseReminders: true,
  milestoneReminders: true,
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

/**
 * Synchronous getters backed by expo-secure-store
 */
export function getThemeModeSync(): ThemeMode {
  const val = readSecureSetting(SETTINGS_KEYS.THEME_MODE);
  if (val === 'light' || val === 'dark' || val === 'device') {
    return val as ThemeMode;
  }
  return DEFAULT_SETTINGS.themeMode;
}

export function setThemeModeSync(mode: ThemeMode): void {
  writeSecureSetting(SETTINGS_KEYS.THEME_MODE, mode);
}

export function getWeightUnitSync(): WeightUnit {
  const val = readSecureSetting(SETTINGS_KEYS.WEIGHT_UNIT);
  if (val === 'kg' || val === 'lbs') return val;
  return DEFAULT_SETTINGS.weightUnit;
}

export function setWeightUnitSync(unit: WeightUnit): void {
  writeSecureSetting(SETTINGS_KEYS.WEIGHT_UNIT, unit);
}

export function getHeightUnitSync(): HeightUnit {
  const val = readSecureSetting(SETTINGS_KEYS.HEIGHT_UNIT);
  if (val === 'cm' || val === 'in') return val;
  return DEFAULT_SETTINGS.heightUnit;
}

export function setHeightUnitSync(unit: HeightUnit): void {
  writeSecureSetting(SETTINGS_KEYS.HEIGHT_UNIT, unit);
}

export function getTempUnitSync(): TemperatureUnit {
  const val = readSecureSetting(SETTINGS_KEYS.TEMP_UNIT);
  if (val === 'C' || val === 'F') return val;
  return DEFAULT_SETTINGS.tempUnit;
}

export function setTempUnitSync(unit: TemperatureUnit): void {
  writeSecureSetting(SETTINGS_KEYS.TEMP_UNIT, unit);
}

export function getDoseRemindersSync(): boolean {
  const val = readSecureSetting(SETTINGS_KEYS.DOSE_REMINDERS);
  if (val !== null) return val === 'true';
  return DEFAULT_SETTINGS.doseReminders;
}

export function setDoseRemindersSync(enabled: boolean): void {
  writeSecureSetting(SETTINGS_KEYS.DOSE_REMINDERS, enabled ? 'true' : 'false');
}

export function getMilestoneRemindersSync(): boolean {
  const val = readSecureSetting(SETTINGS_KEYS.MILESTONE_REMINDERS);
  if (val !== null) return val === 'true';
  return DEFAULT_SETTINGS.milestoneReminders;
}

export function setMilestoneRemindersSync(enabled: boolean): void {
  writeSecureSetting(SETTINGS_KEYS.MILESTONE_REMINDERS, enabled ? 'true' : 'false');
}

export function getActiveChildIdSync(): string | null {
  return readSecureSetting(SETTINGS_KEYS.ACTIVE_CHILD_ID);
}

export function setActiveChildIdSync(childId: string | null): void {
  try {
    if (childId) {
      writeSecureSetting(SETTINGS_KEYS.ACTIVE_CHILD_ID, childId);
    } else {
      SecureStore.deleteItemAsync(SETTINGS_KEYS.ACTIVE_CHILD_ID).catch(() => {});
    }
  } catch (err) {
    console.warn('Failed to save active child id to SecureStore:', err);
  }
}

/**
 * Retrieve all user settings synchronously from SecureStore
 */
export function getAllSettingsSync(): AppSettings {
  return {
    themeMode: getThemeModeSync(),
    weightUnit: getWeightUnitSync(),
    heightUnit: getHeightUnitSync(),
    tempUnit: getTempUnitSync(),
    doseReminders: getDoseRemindersSync(),
    milestoneReminders: getMilestoneRemindersSync(),
    activeChildId: getActiveChildIdSync(),
  };
}
