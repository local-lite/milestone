import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

const syncedRow = defineTable({
  ownerId: v.string(),
  familyId: v.optional(v.string()),
  rowId: v.string(),
  payload: v.any(),
  updatedAt: v.number(),
  deleted: v.boolean(),
  lastOperationId: v.string(),
})
  .index('by_owner_row', ['ownerId', 'rowId'])
  .index('by_owner_updated', ['ownerId', 'updatedAt'])
  .index('by_family_updated', ['familyId', 'updatedAt']);

export default defineSchema({
  families: defineTable({
    name: v.string(),
    ownerId: v.string(),
    inviteCode: v.string(),
    createdAt: v.number(),
  })
    .index('by_code', ['inviteCode'])
    .index('by_owner', ['ownerId']),

  familyMembers: defineTable({
    familyId: v.string(),
    userId: v.string(),
    displayName: v.string(),
    email: v.optional(v.string()),
    role: v.union(
      v.literal('owner'),
      v.literal('parent'),
      v.literal('caregiver'),
      v.literal('kid'),
    ),
    joinedAt: v.number(),
    status: v.optional(
      v.union(
        v.literal('active'),
        v.literal('pending'),
        v.literal('declined'),
        v.literal('revoked'),
      ),
    ),
    revokedAt: v.optional(v.number()),
  })
    .index('by_family', ['familyId'])
    .index('by_user', ['userId'])
    .index('by_family_user', ['familyId', 'userId'])
    .index('by_family_status', ['familyId', 'status']),

  familyInvites: defineTable({
    familyId: v.string(),
    inviteCode: v.string(),
    inviterUserId: v.string(),
    inviterName: v.string(),
    recipientEmail: v.string(),
    status: v.union(
      v.literal('sent'),
      v.literal('accepted'),
      v.literal('revoked'),
    ),
    sentAt: v.number(),
  })
    .index('by_family', ['familyId'])
    .index('by_email', ['recipientEmail'])
    .index('by_code', ['inviteCode']),

  children: syncedRow,
  milestones: syncedRow,
  vaccines: syncedRow,
  medications: syncedRow,
  growth: syncedRow,
  teeth: syncedRow,
  visits: syncedRow,
  symptoms: syncedRow,
  doctors: syncedRow,
  syncMeta: defineTable({
    ownerId: v.string(),
    lastUpdatedAt: v.number(),
  }).index('by_owner', ['ownerId']),
  localUsers: defineTable({
    userId: v.string(),
    email: v.string(),
    displayName: v.optional(v.string()),
    passwordHash: v.string(),
    salt: v.string(),
    createdAt: v.number(),
  })
    .index('by_email', ['email'])
    .index('by_userId', ['userId']),
  authRateLimits: defineTable({
    key: v.string(),
    windowStartedAt: v.number(),
    requestCount: v.number(),
  }).index('by_key', ['key']),
  passwordResetOtps: defineTable({
    email: v.string(),
    otpHash: v.string(),
    expiresAt: v.number(),
    attempts: v.number(),
    usedAt: v.optional(v.number()),
    createdAt: v.number(),
  }).index('by_email', ['email']),
});
