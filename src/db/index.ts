import { defineSyncConfig, createSyncClient, LocalFirstClient } from 'local-lite';
import * as SQLite from 'expo-sqlite';

export const DB_NAME = 'milestone.db';

export const syncConfig = defineSyncConfig({
  database: () => SQLite.openDatabaseAsync(DB_NAME),
  tables: [
    'children',
    'milestones',
    'vaccines',
    'medications',
    'growth',
    'teeth',
    'visits',
    'symptoms',
  ],
  autoSchema: true,
  localOnly: true,
  autoStart: false,
  jsonColumns: {
    children: ['allergies'],
    medications: ['doseHistory'],
  },
  autoHydrateJSON: true,
});

let clientPromise: Promise<LocalFirstClient> | null = null;

export function getSyncClient(): Promise<LocalFirstClient> {
  if (!clientPromise) {
    clientPromise = createSyncClient(syncConfig).catch((err) => {
      clientPromise = null;
      throw err;
    });
  }
  return clientPromise;
}
