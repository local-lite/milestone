import type { LocalFirstClient } from 'local-lite';

const indexedClients = new WeakSet<LocalFirstClient>();

export const SEARCH_INDEX_CONFIGS = [
  {
    table: 'visits',
    columns: ['reason', 'pediatricianName', 'clinic', 'diagnosis', 'instructions'],
  },
  {
    table: 'symptoms',
    columns: ['symptomType', 'severity', 'notes'],
  },
  {
    table: 'medications',
    columns: ['name', 'reason', 'notes'],
  },
] as const;

/**
 * Ensures SQLite FTS5 virtual tables exist and are populated for visits,
 * symptoms, and medications. Local-lite automatically keeps these indices
 * in sync on subsequent local mutations and remote pulls.
 */
export async function ensureSearchIndices(
  client: LocalFirstClient,
): Promise<void> {
  if (indexedClients.has(client)) return;
  indexedClients.add(client);

  for (const cfg of SEARCH_INDEX_CONFIGS) {
    try {
      await client.search.createIndex({
        table: cfg.table,
        columns: [...cfg.columns],
      });
      const existing = await client.findMany<
        { id: string } & Record<string, unknown>
      >(cfg.table);
      if (existing.length > 0) {
        await client.search.rebuildIndex(cfg.table, existing);
      }
    } catch (err) {
      // Non-fatal: FTS5 may be unavailable in some web builds.
      console.warn(`[local-lite search] Could not index "${cfg.table}":`, err);
    }
  }
}
