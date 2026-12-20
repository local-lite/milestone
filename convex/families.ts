import { v } from 'convex/values';
import { internal } from './_generated/api';
import { mutation, query } from './_generated/server';

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `FAM-${code}`;
}

async function requireUser(ctx: {
  auth: { getUserIdentity: () => Promise<any> };
}) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error('Authentication required.');
  return {
    userId: identity.subject as string,
    name:
      (identity.name as string) || (identity.nickname as string) || 'Parent',
    email: identity.email as string | undefined,
  };
}

/**
 * Retrieves the caller's current family or creates a default family for first-time users.
 */
export const getCurrentFamily = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const userId = identity.subject;

    // Find all family memberships for this user
    const memberships = await ctx.db
      .query('familyMembers')
      .withIndex('by_user', (q) => q.eq('userId', userId))
      .collect();

    if (memberships.length === 0) {
      return null;
    }

    // Check for pending join requests to any other family
    const pendingMembership = memberships.find((m) => m.status === 'pending');
    let pendingFamilyData = null;
    if (pendingMembership) {
      const pFamily = await ctx.db
        .query('families')
        .filter((q) => q.eq(q.field('_id'), pendingMembership.familyId))
        .first();
      if (pFamily) {
        pendingFamilyData = {
          id: pFamily._id,
          name: pFamily.name,
          inviteCode: pFamily.inviteCode,
          role: pendingMembership.role,
          requestedAt: pendingMembership.joinedAt,
        };
      }
    }

    // Active memberships (default status is 'active')
    const activeMemberships = memberships.filter(
      (m) => !m.status || m.status === 'active',
    );

    // Prefer non-owner joined family, or the newest active membership
    activeMemberships.sort((a, b) => {
      if (a.role !== 'owner' && b.role === 'owner') return -1;
      if (a.role === 'owner' && b.role !== 'owner') return 1;
      return b.joinedAt - a.joinedAt;
    });

    const activeMembership = activeMemberships[0];

    if (!activeMembership) {
      return {
        family: null,
        membership: null,
        pendingFamily: pendingFamilyData,
      };
    }

    const family = await ctx.db
      .query('families')
      .filter((q) => q.eq(q.field('_id'), activeMembership.familyId))
      .first();

    if (!family) {
      return {
        family: null,
        membership: null,
        pendingFamily: pendingFamilyData,
      };
    }

    return {
      family: {
        id: family._id,
        name: family.name,
        ownerId: family.ownerId,
        inviteCode: family.inviteCode,
        createdAt: family.createdAt,
      },
      membership: {
        role: activeMembership.role,
        displayName: activeMembership.displayName,
        joinedAt: activeMembership.joinedAt,
        status: 'active' as const,
      },
      pendingFamily: pendingFamilyData,
    };
  },
});

/**
 * Initializes a default family for a new user if one does not exist.
 */
export const ensureFamilyInitialized = mutation({
  args: {
    familyName: v.optional(v.string()),
  },
  handler: async (ctx, { familyName }) => {
    const user = await requireUser(ctx);

    // Check if user already belongs to an active family
    const existingMemberships = await ctx.db
      .query('familyMembers')
      .withIndex('by_user', (q) => q.eq('userId', user.userId))
      .collect();

    const activeExisting = existingMemberships.find(
      (m) => !m.status || m.status === 'active',
    );

    if (activeExisting) {
      const family = await ctx.db
        .query('families')
        .filter((q) => q.eq(q.field('_id'), activeExisting.familyId))
        .first();

      if (family) {
        return {
          familyId: family._id,
          name: family.name,
          inviteCode: family.inviteCode,
          role: activeExisting.role,
        };
      }
    }

    // Generate unique invite code
    let inviteCode = generateInviteCode();
    let collision = await ctx.db
      .query('families')
      .withIndex('by_code', (q) => q.eq('inviteCode', inviteCode))
      .first();

    while (collision) {
      inviteCode = generateInviteCode();
      collision = await ctx.db
        .query('families')
        .withIndex('by_code', (q) => q.eq('inviteCode', inviteCode))
        .first();
    }

    const name = familyName?.trim() || `${user.name}'s Family`;
    const createdAt = Date.now();

    const familyDocId = await ctx.db.insert('families', {
      name,
      ownerId: user.userId,
      inviteCode,
      createdAt,
    });

    await ctx.db.insert('familyMembers', {
      familyId: familyDocId,
      userId: user.userId,
      displayName: user.name,
      email: user.email,
      role: 'owner',
      joinedAt: createdAt,
      status: 'active',
    });

    return {
      familyId: familyDocId,
      name,
      inviteCode,
      role: 'owner' as const,
    };
  },
});

/**
 * Previews family details by invite code before joining.
 */
export const getFamilyByInviteCode = query({
  args: {
    inviteCode: v.string(),
  },
  handler: async (ctx, { inviteCode }) => {
    const formattedCode = inviteCode.trim().toUpperCase();
    const family = await ctx.db
      .query('families')
      .withIndex('by_code', (q) => q.eq('inviteCode', formattedCode))
      .first();

    if (!family) {
      return { found: false, error: 'Invalid invite code.' };
    }

    const members = await ctx.db
      .query('familyMembers')
      .withIndex('by_family', (q) => q.eq('familyId', family._id))
      .collect();

    const owner = members.find((m) => m.role === 'owner');

    const childrenRows = await ctx.db
      .query('children')
      .withIndex('by_family_updated', (q) => q.eq('familyId', family._id))
      .filter((q) => q.eq(q.field('deleted'), false))
      .collect();

    const children = childrenRows.map((c) => ({
      id: c.rowId,
      name: c.payload?.name || 'Child',
      gender: c.payload?.gender || 'other',
      birthDate: c.payload?.birthDate || '',
    }));

    return {
      found: true,
      familyId: family._id,
      name: family.name,
      ownerName: owner?.displayName || 'Family Creator',
      memberCount: members.length,
      children,
    };
  },
});

/**
 * Joins an existing family using a 6-character invite code.
 * Creates a join request with status 'pending' awaiting owner approval.
 */
export const joinFamilyByCode = mutation({
  args: {
    inviteCode: v.string(),
    displayName: v.optional(v.string()),
    role: v.optional(
      v.union(v.literal('parent'), v.literal('caregiver'), v.literal('kid')),
    ),
  },
  handler: async (ctx, { inviteCode, displayName, role }) => {
    const user = await requireUser(ctx);
    const formattedCode = inviteCode.trim().toUpperCase();

    const family = await ctx.db
      .query('families')
      .withIndex('by_code', (q) => q.eq('inviteCode', formattedCode))
      .first();

    if (!family) {
      throw new Error('Family invite code not found.');
    }

    // Check if already a member or applicant
    const existing = await ctx.db
      .query('familyMembers')
      .withIndex('by_family_user', (q) =>
        q.eq('familyId', family._id).eq('userId', user.userId),
      )
      .first();

    if (existing) {
      const currentStatus = existing.status || 'active';
      if (currentStatus === 'active') {
        return {
          success: true,
          alreadyMember: true,
          pendingApproval: false,
          status: 'active' as const,
          familyId: family._id,
          name: family.name,
          role: existing.role,
        };
      }
      if (currentStatus === 'pending') {
        return {
          success: true,
          alreadyMember: false,
          pendingApproval: true,
          status: 'pending' as const,
          familyId: family._id,
          name: family.name,
          role: existing.role,
          message:
            'Your join request is already pending approval from the family owner.',
        };
      }
      // If declined or revoked, allow re-requesting
      await ctx.db.patch(existing._id, {
        status: 'pending',
        joinedAt: Date.now(),
        revokedAt: undefined,
        role: role || existing.role,
      });

      // Notify family owner via email
      const ownerMember = await ctx.db
        .query('familyMembers')
        .withIndex('by_family', (q) => q.eq('familyId', family._id))
        .filter((q) => q.eq(q.field('role'), 'owner'))
        .first();

      if (ownerMember?.email) {
        await ctx.scheduler.runAfter(
          0,
          internal.emails.sendJoinRequestNotificationEmail,
          {
            ownerEmail: ownerMember.email,
            ownerName: ownerMember.displayName || 'Family Owner',
            requesterName: existing.displayName || user.name,
            requesterEmail: user.email,
            requesterRole: role || existing.role,
            familyName: family.name,
          },
        );
      }

      return {
        success: true,
        alreadyMember: false,
        pendingApproval: true,
        status: 'pending' as const,
        familyId: family._id,
        name: family.name,
        role: role || existing.role,
        message:
          'Join request re-submitted! The owner must approve your request.',
      };
    }

    const assignedRole = role || 'parent';
    const memberName = displayName?.trim() || user.name;

    await ctx.db.insert('familyMembers', {
      familyId: family._id,
      userId: user.userId,
      displayName: memberName,
      email: user.email,
      role: assignedRole,
      joinedAt: Date.now(),
      status: 'pending',
    });

    // Notify family owner via email
    const ownerMember = await ctx.db
      .query('familyMembers')
      .withIndex('by_family', (q) => q.eq('familyId', family._id))
      .filter((q) => q.eq(q.field('role'), 'owner'))
      .first();

    if (ownerMember?.email) {
      await ctx.scheduler.runAfter(
        0,
        internal.emails.sendJoinRequestNotificationEmail,
        {
          ownerEmail: ownerMember.email,
          ownerName: ownerMember.displayName || 'Family Owner',
          requesterName: memberName,
          requesterEmail: user.email,
          requesterRole: assignedRole,
          familyName: family.name,
        },
      );
    }

    return {
      success: true,
      alreadyMember: false,
      pendingApproval: true,
      status: 'pending' as const,
      familyId: family._id,
      name: family.name,
      role: assignedRole,
      message:
        'Join request submitted! The family owner must approve your request.',
    };
  },
});

/**
 * Lists all members of a family (both active and pending).
 */
export const listFamilyMembers = query({
  args: {
    familyId: v.string(),
  },
  handler: async (ctx, { familyId }) => {
    const user = await requireUser(ctx);

    // Verify caller is a member
    const membership = await ctx.db
      .query('familyMembers')
      .withIndex('by_family_user', (q) =>
        q.eq('familyId', familyId).eq('userId', user.userId),
      )
      .first();

    if (!membership) {
      throw new Error('Not authorized to view family members.');
    }

    const members = await ctx.db
      .query('familyMembers')
      .withIndex('by_family', (q) => q.eq('familyId', familyId))
      .collect();

    return members
      .filter((m) => m.status !== 'revoked' && m.status !== 'declined')
      .map((m) => ({
        userId: m.userId,
        displayName: m.displayName,
        email: m.email,
        role: m.role,
        joinedAt: m.joinedAt,
        status: (m.status || 'active') as 'active' | 'pending' | 'declined',
        isSelf: m.userId === user.userId,
      }));
  },
});

/**
 * Approves a pending family join request (owner only).
 */
export const approveFamilyMember = mutation({
  args: {
    familyId: v.string(),
    targetUserId: v.string(),
  },
  handler: async (ctx, { familyId, targetUserId }) => {
    const user = await requireUser(ctx);

    const callerMembership = await ctx.db
      .query('familyMembers')
      .withIndex('by_family_user', (q) =>
        q.eq('familyId', familyId).eq('userId', user.userId),
      )
      .first();

    if (!callerMembership || callerMembership.role !== 'owner') {
      throw new Error('Only the family owner can approve join requests.');
    }

    const targetMembership = await ctx.db
      .query('familyMembers')
      .withIndex('by_family_user', (q) =>
        q.eq('familyId', familyId).eq('userId', targetUserId),
      )
      .first();

    if (!targetMembership) {
      throw new Error('Join request not found.');
    }

    await ctx.db.patch(targetMembership._id, {
      status: 'active',
      revokedAt: undefined,
    });

    return { success: true };
  },
});

/**
 * Declines a pending family join request (owner only).
 */
export const declineFamilyMember = mutation({
  args: {
    familyId: v.string(),
    targetUserId: v.string(),
  },
  handler: async (ctx, { familyId, targetUserId }) => {
    const user = await requireUser(ctx);

    const callerMembership = await ctx.db
      .query('familyMembers')
      .withIndex('by_family_user', (q) =>
        q.eq('familyId', familyId).eq('userId', user.userId),
      )
      .first();

    if (!callerMembership || callerMembership.role !== 'owner') {
      throw new Error('Only the family owner can decline join requests.');
    }

    const targetMembership = await ctx.db
      .query('familyMembers')
      .withIndex('by_family_user', (q) =>
        q.eq('familyId', familyId).eq('userId', targetUserId),
      )
      .first();

    if (!targetMembership) {
      throw new Error('Join request not found.');
    }

    await ctx.db.delete(targetMembership._id);

    return { success: true };
  },
});

/**
 * Removes a member from the family (or leave family).
 */
export const removeFamilyMember = mutation({
  args: {
    familyId: v.string(),
    targetUserId: v.string(),
  },
  handler: async (ctx, { familyId, targetUserId }) => {
    const user = await requireUser(ctx);

    const callerMembership = await ctx.db
      .query('familyMembers')
      .withIndex('by_family_user', (q) =>
        q.eq('familyId', familyId).eq('userId', user.userId),
      )
      .first();

    if (!callerMembership) {
      throw new Error('You do not belong to this family.');
    }

    // Only owner or self can remove
    const isSelf = user.userId === targetUserId;
    const isOwner = callerMembership.role === 'owner';

    if (!isSelf && !isOwner) {
      throw new Error('Only the family owner can remove other members.');
    }

    const targetMembership = await ctx.db
      .query('familyMembers')
      .withIndex('by_family_user', (q) =>
        q.eq('familyId', familyId).eq('userId', targetUserId),
      )
      .first();

    if (!targetMembership) {
      throw new Error('Member not found in family.');
    }

    if (targetMembership.role === 'owner' && !isSelf) {
      throw new Error('The family owner cannot be removed.');
    }

    // Tombstone membership as revoked so the removed user's device receives
    // DELETE deltas on next sync and purges cached shared-child records locally,
    // while keeping all records intact in Convex for the remaining family members.
    await ctx.db.patch(targetMembership._id, {
      status: 'revoked',
      revokedAt: Date.now(),
    });
    return { success: true };
  },
});

/**
 * Returns family IDs from which the signed-in user has been revoked so clients
 * can immediately purge cached local records and local photo files on reconnect.
 */
export const getRevokedFamilyIds = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const memberships = await ctx.db
      .query('familyMembers')
      .withIndex('by_user', (q) => q.eq('userId', identity.subject))
      .collect();
    const activeIds = new Set(
      memberships
        .filter((m) => !m.status || m.status === 'active')
        .map((m) => m.familyId),
    );
    return Array.from(
      new Set(
        memberships
          .filter((m) => m.status === 'revoked' && !activeIds.has(m.familyId))
          .map((m) => m.familyId),
      ),
    );
  },
});
