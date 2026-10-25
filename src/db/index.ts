import { defineSyncConfig, createSyncClient, LocalFirstClient } from 'local-lite';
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

/**
 * Patch LocalFirstClient.prototype.importDatabase to resolve an upstream bug where
 * rows[0] (an object) was passed as primaryKey string to ensureTable, triggering
 * "replace is not a function" -> "undefined is not a function".
 * This implementation properly calls ensureColumns for all snapshot rows and columns.
 */
function patchLocalLiteImportDatabase(): void {
  const proto = LocalFirstClient.prototype as any;
  if (!proto || proto._importDatabasePatched) return;

  proto.importDatabase = async function (data: Uint8Array): Promise<void> {
    if (!data || data.length === 0) {
      throw new Error('Cannot restore an empty database snapshot.');
    }
    await this.initialize();

    if (typeof this.db?.importDatabase === 'function') {
      await this.db.importDatabase(data);
      this.schemaManager?.clearCache();
      this.events?.emit('reset', { dropTables: false });
      return;
    }

    // Check if data is raw SQLite binary (starts with "SQLite format 3\0")
    const isSqlite =
      data.length > 16 &&
      data[0] === 0x53 &&
      data[1] === 0x51 &&
      data[2] === 0x4c &&
      data[3] === 0x69 &&
      data[4] === 0x74 &&
      data[5] === 0x65 &&
      data[6] === 0x20 &&
      data[7] === 0x66 &&
      data[8] === 0x6f &&
      data[9] === 0x72 &&
      data[10] === 0x6d &&
      data[11] === 0x61 &&
      data[12] === 0x74 &&
      data[13] === 0x20 &&
      data[14] === 0x33 &&
      data[15] === 0x00;

    if (isSqlite) {
      if (typeof this.db?.load === 'function') {
        await this.db.load(data);
        this.schemaManager?.clearCache();
        this.events?.emit('reset', { dropTables: false });
        return;
      }
      throw new Error(
        'Direct SQLite binary snapshot import requires an adapter with native import/load support.'
      );
    }

    // Parse portable JSON backup snapshot
    try {
      const text = new TextDecoder().decode(data);
      const parsed = JSON.parse(text);
      if (parsed.tables && typeof parsed.tables === 'object') {
        const primaryKey = this.primaryKey || 'id';
        await this.db.transaction(async (tx: any) => {
          for (const [table, rows] of Object.entries(parsed.tables)) {
            const safeTable = `"${table.replace(/"/g, '""')}"`;
            if (Array.isArray(rows) && rows.length > 0) {
              // Ensure table and all columns from snapshot rows exist
              for (const row of rows) {
                if (row && typeof row === 'object') {
                  if (typeof this.schemaManager?.ensureColumns === 'function') {
                    await this.schemaManager.ensureColumns(tx, table, row, primaryKey);
                  }
                }
              }

              // Clear existing records before restoring snapshot data
              await tx.execute(`DELETE FROM ${safeTable}`);

              // Insert all snapshot rows with safe parameterization
              for (const row of rows) {
                if (!row || typeof row !== 'object') continue;
                const cols = Object.keys(row as object);
                if (cols.length === 0) continue;

                const safeCols = cols.map((c) => `"${c.replace(/"/g, '""')}"`).join(', ');
                const placeholders = cols.map(() => '?').join(', ');
                const values = cols.map((c) => {
                  const val = (row as any)[c];
                  return val !== null && typeof val === 'object' && !(val instanceof Uint8Array)
                    ? JSON.stringify(val)
                    : val;
                });

                await tx.execute(
                  `INSERT INTO ${safeTable} (${safeCols}) VALUES (${placeholders})`,
                  values
                );
              }
            } else {
              try {
                await tx.execute(`DELETE FROM ${safeTable}`);
              } catch {
                // Table may not exist yet
              }
            }
          }
        });

        this.schemaManager?.clearCache();
        this.events?.emit('reset', { dropTables: false });
        return;
      }
    } catch (err: any) {
      throw new Error(`Failed to import backup snapshot: ${err?.message || err}`);
    }
  };

  proto._importDatabasePatched = true;
}

patchLocalLiteImportDatabase();

