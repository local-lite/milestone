import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

const SYNCED_ROW_TABLES = [
  'children',
  'milestones',
  'vaccines',
  'medications',
  'growth',
  'teeth',
  'visits',
  'symptoms',
  'doctors',
] as const;

const SYNC_TABLES = [
  ...SYNCED_ROW_TABLES,
  'families',
  'family_members',
] as const;

type SyncedRowTable = (typeof SYNCED_ROW_TABLES)[number];
type SyncTable = (typeof SYNC_TABLES)[number];

function isSyncedRowTable(table: string): table is SyncedRowTable {
  return (SYNCED_ROW_TABLES as readonly string[]).includes(table);
}

const hasChildName = (payload: any) =>
  typeof payload?.name === 'string' && payload.name.trim().length > 0;

function isSyncTable(table: string): table is SyncTable {
  return (SYNC_TABLES as readonly string[]).includes(table);
}

async function requireUser(ctx: {
  auth: { getUserIdentity: () => Promise<{ subject: string } | null> };
}) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error('Authentication required.');
  return identity.subject;
}

async function getUserFamilyMemberships(ctx: any, userId: string) {
  const memberships = await ctx.db
    .query('familyMembers')
    .withIndex('by_user', (q: any) => q.eq('userId', userId))
    .collect();
  return memberships.filter((m: any) => !m.status || m.status === 'active');
}

async function getUserRevokedMemberships(ctx: any, userId: string) {
  const memberships = await ctx.db
    .query('familyMembers')
    .withIndex('by_user', (q: any) => q.eq('userId', userId))
    .collect();
  return memberships.filter((m: any) => m.status === 'revoked');
}

export const pushBatch = mutation({
  args: {
    operations: v.array(
      v.object({
        id: v.string(),
        tableName: v.string(),
        rowId: v.string(),
        operation: v.string(),
        payload: v.any(),
        timestamp: v.number(),
      }),
    ),
  },
  handler: async (ctx, { operations }) => {
    const userId = await requireUser(ctx);
    const memberships = await getUserFamilyMemberships(ctx, userId);
    const activeFamilyIds = new Set(
      memberships.map((m: any) => m.familyId as string),
    );
    const revokedMemberships = await getUserRevokedMemberships(ctx, userId);
    const revokedFamilyIds = new Set(
      revokedMemberships
        .map((m: any) => m.familyId as string)
        .filter((id: string) => !activeFamilyIds.has(id)),
    );
    const primaryFamilyId = memberships[0]?.familyId as string | undefined;

    const metadata = await ctx.db
      .query('syncMeta')
      .withIndex('by_owner', (q) => q.eq('ownerId', userId))
      .unique();
    let lastUpdatedAt = metadata?.lastUpdatedAt ?? 0;

    for (const operation of operations) {
      if (!isSyncTable(operation.tableName))
        throw new Error('Unsupported sync table.');
      if (!['INSERT', 'UPDATE', 'DELETE'].includes(operation.operation)) {
        throw new Error('Unsupported sync operation.');
      }

      // Families and family_members map to Convex's structured tables.
      // Invite creation, joins, and approvals stay server-validated in convex/families.ts;
      // owner renames pushed from offline clients are applied here safely.
      if (!isSyncedRowTable(operation.tableName)) {
        if (
          operation.tableName === 'families' &&
          operation.operation === 'UPDATE' &&
          typeof operation.payload?.name === 'string'
        ) {
          const fam = await ctx.db
            .query('families')
            .filter((q) => q.eq(q.field('_id'), operation.rowId))
            .first();
          if (fam && fam.ownerId === userId) {
            await ctx.db.patch(fam._id, {
              name: operation.payload.name.trim(),
            });
          }
        }
        continue;
      }

      const table = operation.tableName;

      // Determine target familyId:
      // 1. From operation payload
      // 2. Or from primary family of user
      let targetFamilyId: string | undefined = operation.payload?.familyId;
      if (!targetFamilyId && operation.payload?.childId) {
        const childRow = await ctx.db
          .query('children')
          .filter((q) => q.eq(q.field('rowId'), operation.payload.childId))
          .first();
        if (childRow?.familyId) {
          targetFamilyId = childRow.familyId;
        }
      }
      if (!targetFamilyId && primaryFamilyId) {
        targetFamilyId = primaryFamilyId;
      }

      // Block stale/offline writes targeting a family the user was revoked from.
      if (targetFamilyId && revokedFamilyIds.has(targetFamilyId)) {
        continue;
      }

      // Find existing row:
      // Search by owner + rowId, or if familyId is known, search within family
      let existing = await ctx.db
        .query(table)
        .withIndex('by_owner_row', (q) =>
          q.eq('ownerId', userId).eq('rowId', operation.rowId),
        )
        .unique();

      if (!existing && targetFamilyId) {
        const familyRows = await ctx.db
          .query(table)
          .withIndex('by_family_updated', (q) =>
            q.eq('familyId', targetFamilyId),
          )
          .filter((q) => q.eq(q.field('rowId'), operation.rowId))
          .first();
        if (familyRows) {
          existing = familyRows;
        }
      }

      // Block edits/deletes against an existing row belonging to a revoked or
      // non-member family so removed users cannot alter shared records.
      if (
        existing?.familyId &&
        (revokedFamilyIds.has(existing.familyId) ||
          !activeFamilyIds.has(existing.familyId))
      ) {
        continue;
      }

      // Convex mutations can be retried safely after a lost response.
      if (existing?.lastOperationId === operation.id) continue;

      const deleted = operation.operation === 'DELETE';
      if (
        table === 'children' &&
        !deleted &&
        !existing &&
        !hasChildName(operation.payload)
      )
        continue;

      const payload = deleted
        ? (existing?.payload ?? null)
        : {
            ...(existing?.payload ?? {}),
            ...(operation.payload ?? {}),
            id: operation.rowId,
            familyId: targetFamilyId || existing?.familyId,
          };

      const updatedAt = Math.max(
        Date.now(),
        operation.timestamp,
        lastUpdatedAt + 1,
      );
      lastUpdatedAt = updatedAt;
      const row = {
        ownerId: existing?.ownerId || userId,
        familyId: targetFamilyId || existing?.familyId,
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
      else await ctx.db.insert('syncMeta', { ownerId: userId, lastUpdatedAt });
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
    const userId = await requireUser(ctx);
    const memberships = await getUserFamilyMemberships(ctx, userId);
    const userFamilyIds = memberships.map((m: any) => m.familyId as string);
    const activeFamilyIdSet = new Set(userFamilyIds);
    const revokedMemberships = await getUserRevokedMemberships(ctx, userId);
    const revokedByFamilyId = new Map<string, number>();
    for (const m of revokedMemberships) {
      const famId = m.familyId as string;
      if (!activeFamilyIdSet.has(famId)) {
        const ts = m.revokedAt || Date.now();
        const prev = revokedByFamilyId.get(famId) ?? 0;
        if (ts > prev) revokedByFamilyId.set(famId, ts);
      }
    }

    const changesByRowId = new Map<
      string,
      {
        tableName: string;
        operation: 'UPDATE' | 'DELETE';
        rowId: string;
        payload: Record<string, unknown> | null;
        timestamp: number;
      }
    >();

    for (const tableName of tables) {
      if (!isSyncTable(tableName)) throw new Error('Unsupported sync table.');

      if (tableName === 'families') {
        for (const familyId of userFamilyIds) {
          const fam = await ctx.db
            .query('families')
            .filter((q) => q.eq(q.field('_id'), familyId))
            .first();
          if (fam) {
            const rowId = String(fam._id);
            const ts = fam.createdAt || Date.now();
            changesByRowId.set(`families:${rowId}`, {
              tableName: 'families',
              operation: 'UPDATE',
              rowId,
              payload: {
                id: rowId,
                name: fam.name,
                ownerId: fam.ownerId,
                inviteCode: fam.inviteCode,
                createdAt: fam.createdAt,
              },
              timestamp: ts,
            });
          }
        }
        // Emit DELETE tombstones for revoked families so local SQLite purges them.
        for (const [revokedFamilyId, revokedAt] of revokedByFamilyId) {
          changesByRowId.set(`families:${revokedFamilyId}`, {
            tableName: 'families',
            operation: 'DELETE',
            rowId: revokedFamilyId,
            payload: null,
            timestamp: Math.max(revokedAt, sinceTimestamp + 1),
          });
        }
        continue;
      }

      if (tableName === 'family_members') {
        for (const familyId of userFamilyIds) {
          const famMembers = await ctx.db
            .query('familyMembers')
            .withIndex('by_family', (q) => q.eq('familyId', familyId))
            .collect();
          for (const m of famMembers) {
            const rowId = `${m.familyId}_${m.userId}`;
            const isRemoved =
              m.status === 'declined' || m.status === 'revoked';
            changesByRowId.set(`family_members:${rowId}`, {
              tableName: 'family_members',
              operation: isRemoved ? 'DELETE' : 'UPDATE',
              rowId,
              payload: isRemoved
                ? null
                : {
                    id: rowId,
                    familyId: m.familyId,
                    userId: m.userId,
                    displayName: m.displayName,
                    email: m.email,
                    role: m.role,
                    joinedAt: m.joinedAt,
                    status: m.status ?? 'active',
                  },
              timestamp: m.revokedAt || m.joinedAt || Date.now(),
            });
          }
        }
        // Emit DELETE tombstones for all member rows of revoked families.
        for (const [revokedFamilyId, revokedAt] of revokedByFamilyId) {
          const revokedFamMembers = await ctx.db
            .query('familyMembers')
            .withIndex('by_family', (q) => q.eq('familyId', revokedFamilyId))
            .collect();
          for (const m of revokedFamMembers) {
            const rowId = `${m.familyId}_${m.userId}`;
            changesByRowId.set(`family_members:${rowId}`, {
              tableName: 'family_members',
              operation: 'DELETE',
              rowId,
              payload: null,
              timestamp: Math.max(revokedAt, sinceTimestamp + 1),
            });
          }
        }
        continue;
      }

      if (!isSyncedRowTable(tableName)) continue;

      // 1. Fetch rows owned directly by user (excluding any belonging to a revoked family
      //    so revoked members lose access even to records they originally created there).
      const ownerRows = await ctx.db
        .query(tableName)
        .withIndex('by_owner_updated', (q) =>
          q.eq('ownerId', userId).gt('updatedAt', sinceTimestamp),
        )
        .collect();

      for (const row of ownerRows) {
        if (row.familyId && revokedByFamilyId.has(row.familyId)) continue;
        if (
          tableName === 'children' &&
          !row.deleted &&
          !hasChildName(row.payload)
        )
          continue;
        changesByRowId.set(row.rowId, {
          tableName,
          operation: row.deleted ? 'DELETE' : 'UPDATE',
          rowId: row.rowId,
          payload: row.deleted ? null : row.payload,
          timestamp: row.updatedAt,
        });
      }

      // 2. Fetch rows belonging to user's joined families
      for (const familyId of userFamilyIds) {
        const familyRows = await ctx.db
          .query(tableName)
          .withIndex('by_family_updated', (q) => q.eq('familyId', familyId))
          .collect();

        for (const row of familyRows) {
          if (
            tableName === 'children' &&
            !row.deleted &&
            !hasChildName(row.payload)
          )
            continue;
          if (row.updatedAt > sinceTimestamp || !row.deleted) {
            const current = changesByRowId.get(row.rowId);
            if (!current || row.updatedAt > current.timestamp) {
              changesByRowId.set(row.rowId, {
                tableName,
                operation: row.deleted ? 'DELETE' : 'UPDATE',
                rowId: row.rowId,
                payload: row.deleted ? null : row.payload,
                timestamp: row.updatedAt,
              });
            }
          }
        }
      }

      // 3. Emit DELETE tombstones for every row in revoked families (including records
      //    originally created by the revoked user). Rows remain intact on Convex for
      //    the remaining parents.
      for (const [revokedFamilyId, revokedAt] of revokedByFamilyId) {
        const revokedRows = await ctx.db
          .query(tableName)
          .withIndex('by_family_updated', (q) =>
            q.eq('familyId', revokedFamilyId),
          )
          .collect();

        for (const row of revokedRows) {
          changesByRowId.set(row.rowId, {
            tableName,
            operation: 'DELETE',
            rowId: row.rowId,
            payload: null,
            timestamp: Math.max(revokedAt, row.updatedAt, sinceTimestamp + 1),
          });
        }
      }
    }

    const changes = Array.from(changesByRowId.values());
    const timestamp = changes.reduce(
      (max, change) => Math.max(max, change.timestamp),
      sinceTimestamp,
    );

    return { timestamp, changes };
  },
});

/** Permanently deletes all cloud-synced records and memberships owned by the signed-in user. */
export const deleteAccountData = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUser(ctx);

    for (const table of SYNCED_ROW_TABLES) {
      const rows = await ctx.db
        .query(table)
        .withIndex('by_owner_row', (q) => q.eq('ownerId', userId))
        .collect();
      for (const row of rows) await ctx.db.delete(row._id);
    }

    const meta = await ctx.db
      .query('syncMeta')
      .withIndex('by_owner', (q) => q.eq('ownerId', userId))
      .unique();
    if (meta) await ctx.db.delete(meta._id);

    const memberships = await ctx.db
      .query('familyMembers')
      .withIndex('by_user', (q) => q.eq('userId', userId))
      .collect();
    for (const m of memberships) await ctx.db.delete(m._id);

    const ownedFamilies = await ctx.db
      .query('families')
      .filter((q) => q.eq(q.field('ownerId'), userId))
      .collect();
    for (const fam of ownedFamilies) {
      const remaining = await ctx.db
        .query('familyMembers')
        .withIndex('by_family', (q) => q.eq('familyId', fam._id))
        .first();
      if (!remaining) await ctx.db.delete(fam._id);
    }

    const localUsers = await ctx.db
      .query('localUsers')
      .withIndex('by_userId', (q) => q.eq('userId', userId))
      .collect();
    for (const lu of localUsers) await ctx.db.delete(lu._id);

    return { deleted: true };
  },
});
