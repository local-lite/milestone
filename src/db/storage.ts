import AsyncStorage from 'expo-sqlite/kv-store';

export const STORAGE_KEYS = {
  ACTIVE_CHILD_ID: '@kinder_active_child_id_v1',
};

export async function getStoredActiveChildId(userId?: string | null): Promise<string | null> {
  const key = userId ? `${STORAGE_KEYS.ACTIVE_CHILD_ID}_${userId}` : STORAGE_KEYS.ACTIVE_CHILD_ID;
  return AsyncStorage.getItem(key);
}

export async function setStoredActiveChildId(id: string, userId?: string | null): Promise<void> {
  const key = userId ? `${STORAGE_KEYS.ACTIVE_CHILD_ID}_${userId}` : STORAGE_KEYS.ACTIVE_CHILD_ID;
  return AsyncStorage.setItem(key, id);
}
