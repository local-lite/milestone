import { LocalFirstClient, RemoteDBAdapter } from 'local-lite/core';
import { ExpoSQLiteAdapter } from 'local-lite/expo-sqlite';
import * as SQLite from 'expo-sqlite';

export const DB_NAME = 'milestone.db';

// Standalone offline remote adapter — completely avoids cloud dependencies (Supabase/Firebase/Convex)
const offlineRemoteAdapter: RemoteDBAdapter = {
  pushChanges: async () => true,
  fetchChanges: async () => ({ changes: [], timestamp: Date.now() }),
  subscribeToLiveChanges: () => () => {},
};

let clientPromise: Promise<LocalFirstClient> | null = null;

export function getSyncClient(): Promise<LocalFirstClient> {
  if (!clientPromise) {
    clientPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      const local = new ExpoSQLiteAdapter(db);
      const client = new LocalFirstClient({
        local,
        remote: offlineRemoteAdapter,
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
        autoStart: false,
        jsonColumns: {
          children: ['allergies'],
          medications: ['doseHistory'],
        },
        autoHydrateJSON: true,
      });

      await client.initialize();
      return client;
    })();
  }
  return clientPromise;
}
