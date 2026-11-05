import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

const SYNC_TABLES = [
  'children',
  'milestones',
  'vaccines',
  'medications',
  'growth',
  'teeth',
  'visits',
  'symptoms',
] as const;

type SyncTable = (typeof SYNC_TABLES)[number];

function isSyncTable(table: string): table is SyncTable {
  return (SYNC_TABLES as readonly string[]).includes(table);
}

async function requireOwner(ctx: { auth: { getUserIdentity: () => Promise<{ subject: string } | null> } }) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error('Authentication required.');
  return identity.subject;
}

export const pushBatch = mutation({
  args: {
    operations: v.array(v.object({
      id: v.string(),
      tableName: v.string(),
      rowId: v.string(),
      operation: v.string(),
      payload: v.any(),
      timestamp: v.number(),
    })),
  },
  handler: async (ctx, { operations }) => {
    const ownerId = await requireOwner(ctx);
    const metadata = await ctx.db
      .query('syncMeta')
      .withIndex('by_owner', (q) => q.eq('ownerId', ownerId))
      .unique();
    let lastUpdatedAt = metadata?.lastUpdatedAt ?? 0;

    for (const operation of operations) {
      if (!isSyncTable(operation.tableName)) throw new Error('Unsupported sync table.');
      if (!['INSERT', 'UPDATE', 'DELETE'].includes(operation.operation)) {
        throw new Error('Unsupported sync operation.');
      }

      const table = operation.tableName;
      const existing = await ctx.db
        .query(table)
        .withIndex('by_owner_row', (q) =>
          q.eq('ownerId', ownerId).eq('rowId', operation.rowId)
        )
        .unique();

      // Convex mutations can be retried safely after a lost response.
      if (existing?.lastOperationId === operation.id) continue;

      const deleted = operation.operation === 'DELETE';
      const payload = deleted
        ? existing?.payload ?? null
        : { ...(existing?.payload ?? {}), ...(operation.payload ?? {}), id: operation.rowId };
      const updatedAt = Math.max(Date.now(), operation.timestamp, lastUpdatedAt + 1);
      lastUpdatedAt = updatedAt;
      const row = {
        ownerId,
        rowId: operation.rowId,
        payload,
        updatedAt,
        deleted,
        lastOperationId: operation.id,
      };

      if (existing) await ctx.db.replace(existing._id, row);
      else await ctx.db.insert(table, row);
    }

    if (operations.length > 0) {
      if (metadata) await ctx.db.patch(metadata._id, { lastUpdatedAt });
      else await ctx.db.insert('syncMeta', { ownerId, lastUpdatedAt });
    }

    return { success: true };
  },
});

export const pullDeltas = query({
  args: {
    sinceTimestamp: v.number(),
    tables: v.array(v.string()),
  },
  handler: async (ctx, { sinceTimestamp, tables }) => {
    const ownerId = await requireOwner(ctx);
    const changes: Array<{
      tableName: string;
      operation: 'UPDATE' | 'DELETE';
      rowId: string;
      payload: Record<string, unknown> | null;
      timestamp: number;
    }> = [];

    for (const tableName of tables) {
      if (!isSyncTable(tableName)) throw new Error('Unsupported sync table.');
      const rows = await ctx.db
        .query(tableName)
        .withIndex('by_owner_updated', (q) =>
          q.eq('ownerId', ownerId).gt('updatedAt', sinceTimestamp)
        )
        .collect();

      for (const row of rows) {
        changes.push({
          tableName,
          operation: row.deleted ? 'DELETE' : 'UPDATE',
          rowId: row.rowId,
          payload: row.deleted ? null : row.payload,
          timestamp: row.updatedAt,
        });
      }
    }

    const timestamp = changes.reduce(
      (max, change) => Math.max(max, change.timestamp),
      sinceTimestamp
    );
    return { timestamp, changes };
  },
});
