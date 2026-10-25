import Storage from 'expo-sqlite/kv-store';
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

/**
 * Synchronous getters backed by expo-sqlite/kv-store (instant zero-flicker startup)
 */
export function getThemeModeSync(): ThemeMode {
  try {
    const val = Storage.getItemSync(SETTINGS_KEYS.THEME_MODE);
    if (val === 'light' || val === 'dark' || val === 'device') {
      return val as ThemeMode;
    }
  } catch {
    // Non-fatal fallback
  }
  return DEFAULT_SETTINGS.themeMode;
}

export function setThemeModeSync(mode: ThemeMode): void {
  try {
    Storage.setItemSync(SETTINGS_KEYS.THEME_MODE, mode);
  } catch (err) {
    console.warn('Failed to save theme mode to kv-store:', err);
  }
}

export function getWeightUnitSync(): WeightUnit {
  try {
    const val = Storage.getItemSync(SETTINGS_KEYS.WEIGHT_UNIT);
    if (val === 'kg' || val === 'lbs') return val;
  } catch {}
  return DEFAULT_SETTINGS.weightUnit;
}

export function setWeightUnitSync(unit: WeightUnit): void {
  try {
    Storage.setItemSync(SETTINGS_KEYS.WEIGHT_UNIT, unit);
  } catch (err) {
    console.warn('Failed to save weight unit to kv-store:', err);
  }
}

export function getHeightUnitSync(): HeightUnit {
  try {
    const val = Storage.getItemSync(SETTINGS_KEYS.HEIGHT_UNIT);
    if (val === 'cm' || val === 'in') return val;
  } catch {}
  return DEFAULT_SETTINGS.heightUnit;
}

export function setHeightUnitSync(unit: HeightUnit): void {
  try {
    Storage.setItemSync(SETTINGS_KEYS.HEIGHT_UNIT, unit);
  } catch (err) {
    console.warn('Failed to save height unit to kv-store:', err);
  }
}

export function getTempUnitSync(): TemperatureUnit {
  try {
    const val = Storage.getItemSync(SETTINGS_KEYS.TEMP_UNIT);
    if (val === 'C' || val === 'F') return val;
  } catch {}
  return DEFAULT_SETTINGS.tempUnit;
}

export function setTempUnitSync(unit: TemperatureUnit): void {
  try {
    Storage.setItemSync(SETTINGS_KEYS.TEMP_UNIT, unit);
  } catch (err) {
    console.warn('Failed to save temp unit to kv-store:', err);
  }
}

export function getDoseRemindersSync(): boolean {
  try {
    const val = Storage.getItemSync(SETTINGS_KEYS.DOSE_REMINDERS);
    if (val !== null) return val === 'true';
  } catch {}
  return DEFAULT_SETTINGS.doseReminders;
}

export function setDoseRemindersSync(enabled: boolean): void {
  try {
    Storage.setItemSync(SETTINGS_KEYS.DOSE_REMINDERS, enabled ? 'true' : 'false');
  } catch (err) {
    console.warn('Failed to save dose reminders to kv-store:', err);
  }
}

export function getMilestoneRemindersSync(): boolean {
  try {
    const val = Storage.getItemSync(SETTINGS_KEYS.MILESTONE_REMINDERS);
    if (val !== null) return val === 'true';
  } catch {}
  return DEFAULT_SETTINGS.milestoneReminders;
}

export function setMilestoneRemindersSync(enabled: boolean): void {
  try {
    Storage.setItemSync(SETTINGS_KEYS.MILESTONE_REMINDERS, enabled ? 'true' : 'false');
  } catch (err) {
    console.warn('Failed to save milestone reminders to kv-store:', err);
  }
}

export function getActiveChildIdSync(): string | null {
  try {
    return Storage.getItemSync(SETTINGS_KEYS.ACTIVE_CHILD_ID);
  } catch {}
  return null;
}

export function setActiveChildIdSync(childId: string | null): void {
  try {
    if (childId) {
      Storage.setItemSync(SETTINGS_KEYS.ACTIVE_CHILD_ID, childId);
    } else {
      Storage.removeItemSync(SETTINGS_KEYS.ACTIVE_CHILD_ID);
    }
  } catch (err) {
    console.warn('Failed to save active child id to kv-store:', err);
  }
}

/**
 * Retrieve all user settings synchronously from kv-store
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
