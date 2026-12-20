import type { LocalFirstClient } from 'local-lite';
import { File } from 'expo-file-system';
import { generateUUID } from 'local-lite/uuid';
import { api } from '../../convex/_generated/api';
import type { OAuthProvider } from '../auth';
import { getSharedConvexClient, getSyncClient } from '../db';
import type { Family, FamilyMember, FamilyRole, PendingFamily } from '../types';
import {
  cancelMedicationReminders,
  cancelMilestoneCheckins,
} from './notificationService';

export type FamilyAuthProvider = OAuthProvider | 'local' | 'demo';

const INVITE_EMAIL_ACTION = 'send_family_invite_email';
const MEMBER_MUTATION_ACTION = 'family_member_mutation';

interface MemberMutationPayload {
  op: 'approve' | 'decline' | 'remove';
  familyId: string;
  targetUserId: string;
}

interface InviteEmailPayload {
  recipientEmail: string;
  inviteCode: string;
  familyName: string;
  inviterName: string;
  customMessage?: string;
}

interface EmailInviteResult {
  success: boolean;
  simulated?: boolean;
  message?: string;
  error?: string;
}

const registeredActionClients = new WeakSet<LocalFirstClient>();

/** Registers (once per client) local-lite action handlers for family emails & member changes. */
function ensureFamilyActionHandlers(
  syncClient: LocalFirstClient,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): void {
  if (registeredActionClients.has(syncClient)) return;
  registeredActionClients.add(syncClient);

  syncClient.actions.registerHandler<InviteEmailPayload, EmailInviteResult>(
    INVITE_EMAIL_ACTION,
    async (action) => {
      const convex = getSharedConvexClient(userId, authProvider);
      if (!convex) throw new Error('Cloud service unavailable.');
      const res = await convex.action(
        api.emails.sendFamilyInviteEmail,
        action.payload,
      );
      if (!res.success)
        throw new Error(res.message || 'Email delivery failed.');
      return res;
    },
  );

  syncClient.actions.registerHandler<MemberMutationPayload, { ok: boolean }>(
    MEMBER_MUTATION_ACTION,
    async (action) => {
      const convex = getSharedConvexClient(userId, authProvider);
      if (!convex) throw new Error('Cloud service unavailable.');
      const { op, familyId, targetUserId } = action.payload;
      const fn =
        op === 'approve'
          ? api.families.approveFamilyMember
          : op === 'decline'
            ? api.families.declineFamilyMember
            : api.families.removeFamilyMember;
      await convex.mutation(fn, { familyId, targetUserId });
      return { ok: true };
    },
  );
}

/** Persists a family record into the local-lite synced `families` table. */
async function persistFamilyLocally(
  family: Family,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): Promise<void> {
  try {
    const syncClient = await getSyncClient(userId, authProvider);
    await syncClient.insert('families', family.id, { ...family });
  } catch {
    // Non-fatal: table sync cache is best-effort.
  }
}

/** Persists family members into the local-lite synced `family_members` table. */
async function persistMembersLocally(
  familyId: string,
  members: FamilyMember[],
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): Promise<void> {
  try {
    const syncClient = await getSyncClient(userId, authProvider);
    const existing = await syncClient.findMany<{
      id: string;
      familyId: string;
      userId: string;
    }>('family_members');
    for (const m of members) {
      const match = existing.find(
        (r) => r.familyId === familyId && r.userId === m.userId,
      );
      const payload = {
        familyId,
        userId: m.userId,
        displayName: m.displayName,
        email: m.email,
        role: m.role,
        joinedAt: m.joinedAt,
        status: m.status ?? 'active',
      };
      if (match?.id) {
        await syncClient.update('family_members', match.id, payload);
      } else {
        const rowId = generateUUID();
        await syncClient.insert('family_members', rowId, {
          id: rowId,
          ...payload,
        });
      }
    }
  } catch {
    // Non-fatal: table sync cache is best-effort.
  }
}

/** Reads the cached family from the local-lite `families` table for offline use. */
async function readLocalFamily(
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): Promise<{ family: Family; role: FamilyRole } | null> {
  try {
    const syncClient = await getSyncClient(userId, authProvider);
    const families = await syncClient.findMany<Family>('families');
    if (!families || families.length === 0) return null;
    const fam = families[0];
    const members = await syncClient.findMany<
      FamilyMember & { familyId?: string }
    >('family_members');
    const self = members.find(
      (m) => m.familyId === fam.id && m.userId === userId,
    );
    return {
      family: fam,
      role: (self?.role as FamilyRole) || 'owner',
    };
  } catch {
    return null;
  }
}

/** Reads cached family members from the local-lite `family_members` table. */
async function readLocalFamilyMembers(
  familyId: string,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): Promise<FamilyMember[]> {
  try {
    const syncClient = await getSyncClient(userId, authProvider);
    const rows = await syncClient.findMany<
      FamilyMember & { familyId?: string }
    >('family_members');
    return rows
      .filter((r) => r.familyId === familyId)
      .map((r) => ({
        userId: r.userId,
        displayName: r.displayName,
        email: r.email,
        role: r.role as FamilyRole,
        joinedAt: r.joinedAt,
        status: r.status ?? 'active',
        isSelf: Boolean(userId && r.userId === userId),
      }));
  } catch {
    return [];
  }
}

export async function fetchCurrentFamily(
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): Promise<{
  family: Family | null;
  role: FamilyRole;
  pendingFamily?: PendingFamily | null;
} | null> {
  const client = getSharedConvexClient(userId, authProvider);
  if (!client) {
    const cached = await readLocalFamily(userId, authProvider);
    if (cached) {
      return { family: cached.family, role: cached.role, pendingFamily: null };
    }
    const isLocalDefault = !userId || authProvider === 'demo';
    return {
      family: {
        id: isLocalDefault ? 'fam_local_default' : `fam_local_${userId}`,
        name: 'My Family',
        ownerId: isLocalDefault ? 'local_user' : userId,
        inviteCode: 'FAM-LOCAL',
        createdAt: Date.now(),
      },
      role: 'owner',
      pendingFamily: null,
    };
  }

  try {
    const result = await client.query(api.families.getCurrentFamily, {});
    if (!result) return null;

    const mappedFamily: Family | null = result.family
      ? {
          id: result.family.id,
          name: result.family.name,
          ownerId: result.family.ownerId,
          inviteCode: result.family.inviteCode,
          createdAt: result.family.createdAt,
        }
      : null;

    if (mappedFamily) {
      void persistFamilyLocally(mappedFamily, userId, authProvider);
    }

    return {
      family: mappedFamily,
      role: (result.membership?.role as FamilyRole) || 'owner',
      pendingFamily: result.pendingFamily || null,
    };
  } catch (err) {
    console.warn('Error fetching current family from Convex:', err);
    const cached = await readLocalFamily(userId, authProvider);
    return cached
      ? { family: cached.family, role: cached.role, pendingFamily: null }
      : null;
  }
}

export async function initDefaultFamily(
  userId?: string | null,
  familyName?: string,
  authProvider?: FamilyAuthProvider,
): Promise<{
  familyId: string;
  name: string;
  inviteCode: string;
  role: FamilyRole;
} | null> {
  const client = getSharedConvexClient(userId, authProvider);
  if (!client) {
    return {
      familyId: 'fam_local_default',
      name: familyName || 'My Family',
      inviteCode: 'FAM-LOCAL',
      role: 'owner',
    };
  }

  try {
    const res = await client.mutation(api.families.ensureFamilyInitialized, {
      familyName,
    });
    return {
      familyId: res.familyId,
      name: res.name,
      inviteCode: res.inviteCode,
      role: res.role as FamilyRole,
    };
  } catch (err) {
    console.error('Failed to initialize family in Convex:', err);
    return null;
  }
}

export async function previewFamilyInvite(
  inviteCode: string,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): Promise<{
  found: boolean;
  familyId?: string;
  name?: string;
  ownerName?: string;
  memberCount?: number;
  children?: {
    id: string;
    name: string;
    gender?: string;
    birthDate?: string;
  }[];
  error?: string;
}> {
  const client = getSharedConvexClient(userId, authProvider);
  if (!client) {
    return { found: false, error: 'Sign in to join cloud families.' };
  }

  try {
    return await client.query(api.families.getFamilyByInviteCode, {
      inviteCode: inviteCode.trim().toUpperCase(),
    });
  } catch (err: any) {
    return {
      found: false,
      error: err?.message || 'Could not verify invite code.',
    };
  }
}

export async function joinFamily(
  inviteCode: string,
  displayName?: string,
  role?: 'parent' | 'caregiver' | 'kid',
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): Promise<{
  success: boolean;
  familyId?: string;
  name?: string;
  role?: FamilyRole;
  alreadyMember?: boolean;
  pendingApproval?: boolean;
  message?: string;
  error?: string;
}> {
  const client = getSharedConvexClient(userId, authProvider);
  if (!client) {
    return { success: false, error: 'Sign in to join a cloud family.' };
  }

  try {
    const result = await client.mutation(api.families.joinFamilyByCode, {
      inviteCode: inviteCode.trim().toUpperCase(),
      displayName,
      role,
    });
    return {
      success: true,
      familyId: result.familyId,
      name: result.name,
      role: result.role as FamilyRole,
      alreadyMember: result.alreadyMember,
      pendingApproval: result.pendingApproval,
      message: result.message,
    };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to join family.' };
  }
}

export async function fetchFamilyMembers(
  familyId: string,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
  userName?: string,
): Promise<FamilyMember[]> {
  const client = getSharedConvexClient(userId, authProvider);
  if (!client || familyId === 'fam_local_default') {
    const cached = await readLocalFamilyMembers(familyId, userId, authProvider);
    if (cached.length > 0) return cached;
    return [
      {
        userId: userId || 'local_user',
        displayName: userName || 'You',
        role: 'owner',
        joinedAt: Date.now(),
        status: 'active',
        isSelf: true,
      },
    ];
  }

  try {
    const res = await client.query(api.families.listFamilyMembers, {
      familyId,
    });
    const mapped: FamilyMember[] = res.map((m: any) => ({
      userId: m.userId,
      displayName: m.displayName,
      email: m.email,
      role: m.role as FamilyRole,
      joinedAt: m.joinedAt,
      status: m.status,
      isSelf: m.isSelf,
    }));
    void persistMembersLocally(familyId, mapped, userId, authProvider);
    return mapped;
  } catch (err) {
    console.warn('Failed to list family members:', err);
    return readLocalFamilyMembers(familyId, userId, authProvider);
  }
}

async function enqueueMemberMutation(
  op: 'approve' | 'decline' | 'remove',
  familyId: string,
  targetUserId: string,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): Promise<boolean> {
  try {
    const syncClient = await getSyncClient(userId, authProvider);
    ensureFamilyActionHandlers(syncClient, userId, authProvider);

    // Update local SQLite cache immediately (offline-first).
    const rowId = `${familyId}_${targetUserId}`;
    try {
      if (op === 'approve') {
        await syncClient.update('family_members', rowId, { status: 'active' });
      } else {
        await syncClient.delete('family_members', rowId);
      }
    } catch {
      // Ignore if row wasn't cached locally yet.
    }

    // Queue server-validated Convex mutation in local-lite's durable action outbox.
    await syncClient.actions.enqueue<MemberMutationPayload>({
      action: MEMBER_MUTATION_ACTION,
      payload: { op, familyId, targetUserId },
      idempotencyKey: `member:${op}:${familyId}:${targetUserId}`,
      maxRetries: 5,
    });
    await syncClient.actions.flush().catch(() => {});
    return true;
  } catch (err) {
    console.error(`Failed to ${op} member:`, err);
    return false;
  }
}

export const approveMember = (
  familyId: string,
  targetUserId: string,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
) =>
  enqueueMemberMutation(
    'approve',
    familyId,
    targetUserId,
    userId,
    authProvider,
  );

export const declineMember = (
  familyId: string,
  targetUserId: string,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
) =>
  enqueueMemberMutation(
    'decline',
    familyId,
    targetUserId,
    userId,
    authProvider,
  );

export const removeMember = (
  familyId: string,
  targetUserId: string,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
) =>
  enqueueMemberMutation('remove', familyId, targetUserId, userId, authProvider);

/**
 * Sends a family invitation email. The email is queued in the local-lite action
 * outbox and delivered by the Convex backend (Nodemailer) when online.
 */
export async function sendEmailInvite(
  recipientEmail: string,
  inviteCode: string,
  familyName: string,
  inviterName: string,
  customMessage?: string,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): Promise<{
  success: boolean;
  simulated?: boolean;
  message?: string;
  error?: string;
}> {
  const client = getSharedConvexClient(userId, authProvider);
  if (!client) {
    if (!userId || authProvider === 'demo') {
      return {
        success: true,
        simulated: true,
        message: `Demo mode: Simulated invitation email sent to ${recipientEmail} with code ${inviteCode}.`,
      };
    }
    return { success: false, error: 'Cloud service unavailable.' };
  }

  try {
    // Queue through the local-lite action outbox so invites survive being
    // offline and are retried automatically; the handler calls the Convex action.
    const syncClient = await getSyncClient(userId, authProvider);
    ensureFamilyActionHandlers(syncClient, userId, authProvider);
    const record = await syncClient.actions.enqueue<
      InviteEmailPayload,
      EmailInviteResult
    >({
      action: INVITE_EMAIL_ACTION,
      payload: {
        recipientEmail,
        inviteCode,
        familyName,
        inviterName,
        customMessage: customMessage?.trim() || undefined,
      },
      idempotencyKey: `invite:${inviteCode}:${recipientEmail.trim().toLowerCase()}`,
      maxRetries: 5,
    });
    await syncClient.actions.flush().catch(() => undefined);
    const latest = await syncClient.actions.get(record.id);
    if (latest?.status === 'COMPLETED') {
      return (latest.result as EmailInviteResult | null) ?? { success: true };
    }
    if (latest?.status === 'FAILED' || latest?.status === 'EXPIRED') {
      return {
        success: false,
        error: latest.lastError || 'Failed to send email invite.',
      };
    }
    return {
      success: true,
      message:
        'Invitation queued. It will be sent as soon as you are back online.',
    };
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : 'Failed to send email invite.';
    return { success: false, error: msg };
  }
}

/**
 * Purges locally cached families, children (cascading to all health tables),
 * local avatar files, and notification reminders for any family from which the
 * user has been revoked. Never deletes remote files or shared Convex rows so
 * remaining parents keep all records intact.
 */
export async function purgeRevokedFamilyData(
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): Promise<string[]> {
  try {
    const convex = getSharedConvexClient(userId, authProvider);
    if (!convex) return [];

    const revokedFamilyIds = (await convex.query(
      api.families.getRevokedFamilyIds,
      {},
    )) as string[];
    if (!revokedFamilyIds || revokedFamilyIds.length === 0) return [];

    const revokedSet = new Set(revokedFamilyIds);
    const syncClient = await getSyncClient(userId, authProvider);
    const localChildren = await syncClient.findMany<{
      id: string;
      familyId?: string;
    }>('children');

    const purgedChildIds: string[] = [];
    for (const child of localChildren) {
      if (!child.familyId || !revokedSet.has(child.familyId)) continue;

      // Remove only the local cached photo file; do not call client.storage.delete()
      // so the remote Convex Storage blob remains intact for remaining parents.
      try {
        const localUri = await syncClient.storage.getLocalUri(
          `child-avatar:${child.id}`,
        );
        if (localUri) {
          const file = new File(localUri);
          if (file.exists) file.delete();
        }
      } catch {
        // Non-fatal: best-effort local file cleanup.
      }

      // Cascades across milestones, vaccines, medications, growth, teeth, visits,
      // and symptoms via APP_RELATIONSHIPS, and updates FTS5 search indices.
      await syncClient.delete('children', child.id).catch(() => undefined);
      purgedChildIds.push(child.id);
    }

    for (const familyId of revokedSet) {
      await syncClient.delete('families', familyId).catch(() => undefined);
    }

    if (purgedChildIds.length > 0) {
      await cancelMedicationReminders().catch(() => undefined);
      await cancelMilestoneCheckins().catch(() => undefined);
    }

    return purgedChildIds;
  } catch (err) {
    console.warn('Could not purge revoked family data:', err);
    return [];
  }
}
