import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

const syncedRow = defineTable({
  ownerId: v.string(),
  rowId: v.string(),
  payload: v.any(),
  updatedAt: v.number(),
  deleted: v.boolean(),
  lastOperationId: v.string(),
})
  .index('by_owner_row', ['ownerId', 'rowId'])
  .index('by_owner_updated', ['ownerId', 'updatedAt']);

export default defineSchema({
  children: syncedRow,
  milestones: syncedRow,
  vaccines: syncedRow,
  medications: syncedRow,
  growth: syncedRow,
  teeth: syncedRow,
  visits: syncedRow,
  symptoms: syncedRow,
  syncMeta: defineTable({
    ownerId: v.string(),
    lastUpdatedAt: v.number(),
  }).index('by_owner', ['ownerId']),
});
