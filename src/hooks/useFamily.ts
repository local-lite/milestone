import { useState, useEffect, useCallback } from 'react';
import { isCloudSyncConfigured } from '../db';
import type { OAuthProvider } from '../auth';
import type { Family, FamilyMember, FamilyRole, PendingFamily } from '../types';
import {
  fetchCurrentFamily,
  initDefaultFamily,
  fetchFamilyMembers,
  joinFamily,
  removeMember,
  renameFamily,
  approveMember,
  declineMember,
  sendEmailInvite,
} from '../services/familyService';

export function useFamily(
  currentUser: {
    id: string;
    provider?: OAuthProvider | 'local' | 'demo';
    name?: string;
  } | null,
  isAuthLoading: boolean = false,
) {
  const [family, setFamily] = useState<Family | null>(null);
  const [familyRole, setFamilyRole] = useState<FamilyRole>('owner');
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [pendingMembers, setPendingMembers] = useState<FamilyMember[]>([]);
  const [pendingFamily, setPendingFamily] = useState<PendingFamily | null>(
    null,
  );
  const [isLoadingFamily, setIsLoadingFamily] = useState(true);

  const refreshFamily = useCallback(async () => {
    if (isAuthLoading) return;
    if (!currentUser) {
      setFamily({
        id: 'fam_local_default',
        name: 'My Family',
        ownerId: 'local_user',
        inviteCode: 'FAM-DEMO',
        createdAt: Date.now(),
      });
      setFamilyRole('owner');
      setMembers([
        {
          userId: 'local_user',
          displayName: 'You',
          role: 'owner',
          joinedAt: Date.now(),
          status: 'active',
          isSelf: true,
        },
      ]);
      setPendingMembers([]);
      setPendingFamily(null);
      setIsLoadingFamily(false);
      return;
    }

    // When cloud sync is disabled, provide the logged in user's family locally without Convex
    if (!isCloudSyncConfigured(currentUser.provider)) {
      const defaultName = currentUser.name
        ? `${currentUser.name}'s Family`
        : 'My Family';
      setFamily({
        id: `fam_local_${currentUser.id}`,
        name: defaultName,
        ownerId: currentUser.id,
        inviteCode: 'FAM-LOCAL',
        createdAt: Date.now(),
      });
      setFamilyRole('owner');
      setMembers([
        {
          userId: currentUser.id,
          displayName: currentUser.name || 'You',
          role: 'owner',
          joinedAt: Date.now(),
          status: 'active',
          isSelf: true,
        },
      ]);
      setPendingMembers([]);
      setPendingFamily(null);
      setIsLoadingFamily(false);
      return;
    }

    try {
      let famData = await fetchCurrentFamily(
        currentUser.id,
        currentUser.provider,
      );

      // If user is authenticated and has no family in Convex, auto-initialize default family
      if (!famData && currentUser.provider !== 'demo') {
        const defaultName = currentUser.name
          ? `${currentUser.name}'s Family`
          : undefined;
        const initialized = await initDefaultFamily(
          currentUser.id,
          defaultName,
          currentUser.provider,
        );
        if (initialized) {
          famData = {
            family: {
              id: initialized.familyId,
              name: initialized.name,
              ownerId: currentUser.id,
              inviteCode: initialized.inviteCode,
              createdAt: Date.now(),
            },
            role: initialized.role,
            pendingFamily: null,
          };
        }
      }

      setPendingFamily(famData?.pendingFamily || null);

      if (famData?.family) {
        setFamily(famData.family);
        setFamilyRole(famData.role);
        const memberList = await fetchFamilyMembers(
          famData.family.id,
          currentUser.id,
          currentUser.provider,
          currentUser.name,
        );
        setMembers(
          memberList.filter((m) => !m.status || m.status === 'active'),
        );
        setPendingMembers(memberList.filter((m) => m.status === 'pending'));
      } else {
        const defaultName = currentUser.name
          ? `${currentUser.name}'s Family`
          : 'My Family';
        setFamily({
          id: `fam_local_${currentUser.id}`,
          name: defaultName,
          ownerId: currentUser.id,
          inviteCode: 'FAM-LOCAL',
          createdAt: Date.now(),
        });
        setFamilyRole('owner');
        setMembers([
          {
            userId: currentUser.id,
            displayName: currentUser.name || 'You',
            role: 'owner',
            joinedAt: Date.now(),
            status: 'active',
            isSelf: true,
          },
        ]);
        setPendingMembers([]);
      }
    } catch (err) {
      console.warn('Could not load family:', err);
      const defaultName = currentUser.name
        ? `${currentUser.name}'s Family`
        : 'My Family';
      setFamily({
        id: `fam_local_${currentUser.id}`,
        name: defaultName,
        ownerId: currentUser.id,
        inviteCode: 'FAM-LOCAL',
        createdAt: Date.now(),
      });
      setFamilyRole('owner');
      setMembers([
        {
          userId: currentUser.id,
          displayName: currentUser.name || 'You',
          role: 'owner',
          joinedAt: Date.now(),
          status: 'active',
          isSelf: true,
        },
      ]);
      setPendingMembers([]);
    } finally {
      setIsLoadingFamily(false);
    }
  }, [currentUser, isAuthLoading]);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(() => {
      if (isMounted) {
        refreshFamily();
      }
    });
    return () => {
      isMounted = false;
    };
  }, [refreshFamily]);

  const joinExistingFamily = useCallback(
    async (
      code: string,
      displayName?: string,
      role?: 'parent' | 'caregiver' | 'kid',
    ) => {
      if (!currentUser)
        return { success: false, error: 'Sign in to join a family.' };
      if (!isCloudSyncConfigured(currentUser.provider)) {
        return {
          success: false,
          error: 'Enable Cloud Sync in settings to join a shared cloud family.',
        };
      }
      const res = await joinFamily(
        code,
        displayName,
        role,
        currentUser.id,
        currentUser.provider,
      );
      if (res.success) {
        await refreshFamily();
      }
      return res;
    },
    [currentUser, refreshFamily],
  );

  const removeFamilyMember = useCallback(
    async (targetUserId: string) => {
      if (!family || !currentUser) return false;
      const success = await removeMember(
        family.id,
        targetUserId,
        currentUser.id,
        currentUser.provider,
      );
      if (success) {
        setMembers((prev) => prev.filter((m) => m.userId !== targetUserId));
        setPendingMembers((prev) =>
          prev.filter((m) => m.userId !== targetUserId),
        );
      }
      return success;
    },
    [family, currentUser],
  );

  const approveFamilyMember = useCallback(
    async (targetUserId: string) => {
      if (!family || !currentUser) return false;
      const success = await approveMember(
        family.id,
        targetUserId,
        currentUser.id,
        currentUser.provider,
      );
      if (success) {
        await refreshFamily();
      }
      return success;
    },
    [family, currentUser, refreshFamily],
  );

  const declineFamilyMember = useCallback(
    async (targetUserId: string) => {
      if (!family || !currentUser) return false;
      const success = await declineMember(
        family.id,
        targetUserId,
        currentUser.id,
        currentUser.provider,
      );
      if (success) {
        setPendingMembers((prev) =>
          prev.filter((m) => m.userId !== targetUserId),
        );
      }
      return success;
    },
    [family, currentUser],
  );

  const updateName = useCallback(
    async (name: string) => {
      if (!family || !currentUser) return false;
      const success = await renameFamily(
        family.id,
        name,
        currentUser.id,
        currentUser.provider,
      );
      if (success) {
        setFamily((prev) => (prev ? { ...prev, name } : null));
      }
      return success;
    },
    [family, currentUser],
  );

  const sendInviteViaEmail = useCallback(
    async (recipientEmail: string, customMessage?: string) => {
      if (!family) return { success: false, error: 'No active family found.' };
      if (!currentUser || !isCloudSyncConfigured(currentUser.provider)) {
        return {
          success: false,
          error: 'Enable Cloud Sync in settings to invite family members.',
        };
      }
      const inviterName = currentUser?.name || 'A family member';
      return sendEmailInvite(
        recipientEmail,
        family.inviteCode,
        family.name,
        inviterName,
        customMessage,
        currentUser?.id,
        currentUser?.provider,
      );
    },
    [family, currentUser],
  );

  return {
    family,
    familyRole,
    members,
    pendingMembers,
    pendingFamily,
    isLoadingFamily,
    refreshFamily,
    joinExistingFamily,
    removeFamilyMember,
    approveFamilyMember,
    declineFamilyMember,
    updateName,
    sendInviteViaEmail,
  };
}
