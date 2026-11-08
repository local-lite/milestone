import { api } from "../../convex/_generated/api";
import type { OAuthProvider } from "../auth";
import { getSharedConvexClient } from "../db";
import type { Family, FamilyMember, FamilyRole, PendingFamily } from "../types";

export type FamilyAuthProvider = OAuthProvider | "local" | "demo";

export interface FamilyState {
  family: Family | null;
  role: FamilyRole;
  members: FamilyMember[];
  pendingMembers: FamilyMember[];
  pendingFamily?: PendingFamily | null;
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
    if (!userId || authProvider === "demo") {
      return {
        family: {
          id: "fam_local_default",
          name: "My Family",
          ownerId: "local_user",
          inviteCode: "FAM-DEMO",
          createdAt: Date.now(),
        },
        role: "owner",
        pendingFamily: null,
      };
    }
    return {
      family: {
        id: `fam_local_${userId}`,
        name: "My Family",
        ownerId: userId,
        inviteCode: "FAM-LOCAL",
        createdAt: Date.now(),
      },
      role: "owner",
      pendingFamily: null,
    };
  }

  try {
    const result = await client.query(api.families.getCurrentFamily, {});
    if (!result) return null;

    return {
      family: result.family
        ? {
            id: result.family.id,
            name: result.family.name,
            ownerId: result.family.ownerId,
            inviteCode: result.family.inviteCode,
            createdAt: result.family.createdAt,
          }
        : null,
      role: (result.membership?.role as FamilyRole) || "owner",
      pendingFamily: result.pendingFamily || null,
    };
  } catch (err) {
    console.warn("Error fetching current family from Convex:", err);
    return null;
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
      familyId: "fam_local_default",
      name: familyName || "My Family",
      inviteCode: "FAM-DEMO",
      role: "owner",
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
    console.error("Failed to initialize family in Convex:", err);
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
    if (inviteCode.trim().toUpperCase() === "FAM-DEMO") {
      return {
        found: true,
        familyId: "fam_local_default",
        name: "Demo Family",
        ownerName: "Demo Parent",
        memberCount: 1,
        children: [
          {
            id: "e7b0d244-15c4-42b7-a36a-6ebc41df2a10",
            name: "Kim Alexandra",
            gender: "boy",
          },
        ],
      };
    }
    return { found: false, error: "Sign in to join cloud families." };
  }

  try {
    return await client.query(api.families.getFamilyByInviteCode, {
      inviteCode: inviteCode.trim().toUpperCase(),
    });
  } catch (err: any) {
    return {
      found: false,
      error: err?.message || "Could not verify invite code.",
    };
  }
}

export async function joinFamily(
  inviteCode: string,
  displayName?: string,
  role?: "parent" | "caregiver" | "kid",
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
    return { success: false, error: "Sign in to join a cloud family." };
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
    return { success: false, error: err?.message || "Failed to join family." };
  }
}

export async function fetchFamilyMembers(
  familyId: string,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
  userName?: string,
): Promise<FamilyMember[]> {
  const client = getSharedConvexClient(userId, authProvider);
  if (!client || familyId === "fam_local_default") {
    return [
      {
        userId: userId || "local_user",
        displayName: userName || "You",
        role: "owner",
        joinedAt: Date.now(),
        status: "active",
        isSelf: true,
      },
    ];
  }

  try {
    const res = await client.query(api.families.listFamilyMembers, {
      familyId,
    });
    return res.map((m: any) => ({
      userId: m.userId,
      displayName: m.displayName,
      email: m.email,
      role: m.role as FamilyRole,
      joinedAt: m.joinedAt,
      status: m.status,
      isSelf: m.isSelf,
    }));
  } catch (err) {
    console.warn("Failed to list family members:", err);
    return [];
  }
}

export async function approveMember(
  familyId: string,
  targetUserId: string,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): Promise<boolean> {
  const client = getSharedConvexClient(userId, authProvider);
  if (!client) return false;

  try {
    await client.mutation(api.families.approveFamilyMember, {
      familyId,
      targetUserId,
    });
    return true;
  } catch (err) {
    console.error("Failed to approve member:", err);
    return false;
  }
}

export async function declineMember(
  familyId: string,
  targetUserId: string,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): Promise<boolean> {
  const client = getSharedConvexClient(userId, authProvider);
  if (!client) return false;

  try {
    await client.mutation(api.families.declineFamilyMember, {
      familyId,
      targetUserId,
    });
    return true;
  } catch (err) {
    console.error("Failed to decline member:", err);
    return false;
  }
}

export async function removeMember(
  familyId: string,
  targetUserId: string,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): Promise<boolean> {
  const client = getSharedConvexClient(userId, authProvider);
  if (!client) return false;

  try {
    await client.mutation(api.families.removeFamilyMember, {
      familyId,
      targetUserId,
    });
    return true;
  } catch (err) {
    console.error("Failed to remove member:", err);
    return false;
  }
}

export async function renameFamily(
  familyId: string,
  name: string,
  userId?: string | null,
  authProvider?: FamilyAuthProvider,
): Promise<boolean> {
  const client = getSharedConvexClient(userId, authProvider);
  if (!client) return false;

  try {
    await client.mutation(api.families.updateFamilyName, {
      familyId,
      name,
    });
    return true;
  } catch (err) {
    console.error("Failed to rename family:", err);
    return false;
  }
}

/**
 * Sends a family invitation email via Convex backend using Nodemailer.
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
    if (!userId || authProvider === "demo") {
      return {
        success: true,
        simulated: true,
        message: `Demo mode: Simulated invitation email sent to ${recipientEmail} with code ${inviteCode}.`,
      };
    }
    return { success: false, error: "Cloud service unavailable." };
  }

  try {
    const res = await client.action(api.emails.sendFamilyInviteEmail, {
      recipientEmail,
      inviteCode,
      familyName,
      inviterName,
      customMessage: customMessage?.trim() || undefined,
    });
    return res;
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Failed to send email invite.";
    return { success: false, error: msg };
  }
}
