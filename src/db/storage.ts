import AsyncStorage from 'expo-sqlite/kv-store';

export const STORAGE_KEYS = {
  ACTIVE_CHILD_ID: '@kinder_active_child_id_v1',
};

export async function getStoredActiveChildId(): Promise<string | null> {
  return AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_CHILD_ID);
}

export async function setStoredActiveChildId(id: string): Promise<void> {
  return AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_CHILD_ID, id);
}
