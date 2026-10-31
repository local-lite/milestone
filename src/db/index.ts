import { defineSyncConfig, createSyncClient, LocalFirstClient } from 'local-lite';
import type { RelationshipDefinition } from 'local-lite';
import * as SQLite from 'expo-sqlite';

export const DEFAULT_DB_NAME = 'milestone.db';

let activeUserId: string | null = null;

export function setActiveDatabaseUser(userId: string | null): void {
  activeUserId = userId;
}

export function getActiveDatabaseUser(): string | null {
  return activeUserId;
}

export function getDatabaseName(userId?: string | null): string {
  const uid = userId !== undefined ? userId : activeUserId;
  if (!uid) {
    return 'milestone_unauthenticated.db';
  }
  if (uid === 'demo-parent-001' || uid === 'demo') {
    return 'milestone_demo.db';
  }
  // Sanitize for safe filesystem filename
  const safeId = uid.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `milestone_user_${safeId}.db`;
}

const clientPromises = new Map<string, Promise<LocalFirstClient>>();

/** Configure relationship delete behavior here; references targets the parent table's id. */
export const APP_RELATIONSHIPS: RelationshipDefinition[] = [
  { table: 'milestones', foreignKey: 'childId', references: 'children', onDelete: 'cascade' },
  { table: 'vaccines', foreignKey: 'childId', references: 'children', onDelete: 'cascade' },
  { table: 'medications', foreignKey: 'childId', references: 'children', onDelete: 'cascade' },
  { table: 'growth', foreignKey: 'childId', references: 'children', onDelete: 'cascade' },
  { table: 'teeth', foreignKey: 'childId', references: 'children', onDelete: 'cascade' },
  { table: 'visits', foreignKey: 'childId', references: 'children', onDelete: 'cascade' },
  { table: 'symptoms', foreignKey: 'childId', references: 'children', onDelete: 'cascade' },
];

export function getSyncClient(userId?: string | null): Promise<LocalFirstClient> {
  const dbName = getDatabaseName(userId);
  let promise = clientPromises.get(dbName);

  if (!promise) {
    const config = defineSyncConfig({
      database: () => SQLite.openDatabaseAsync(dbName),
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
      relationships: APP_RELATIONSHIPS,
      autoSchema: true,
      localOnly: true,
      autoStart: false,
      jsonColumns: {
        children: ['allergies'],
        medications: ['doseHistory'],
      },
      autoHydrateJSON: true,
    });

    promise = createSyncClient(config).catch((err) => {
      clientPromises.delete(dbName);
      throw err;
    });

    clientPromises.set(dbName, promise);
  }

  return promise;
}

export function resetSyncClientCache(userId?: string | null): void {
  if (userId !== undefined) {
    const dbName = getDatabaseName(userId);
    clientPromises.delete(dbName);
  } else {
    clientPromises.clear();
  }
}
