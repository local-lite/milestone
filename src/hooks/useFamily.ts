import { useState, useEffect, useCallback } from 'react';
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
} from '../services/familyService';

export function useFamily(
  currentUser: { id: string; provider?: OAuthProvider | 'demo'; name?: string } | null,
  isAuthLoading: boolean = false
) {
  const [family, setFamily] = useState<Family | null>(null);
  const [familyRole, setFamilyRole] = useState<FamilyRole>('owner');
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [pendingMembers, setPendingMembers] = useState<FamilyMember[]>([]);
  const [pendingFamily, setPendingFamily] = useState<PendingFamily | null>(null);
  const [isLoadingFamily, setIsLoadingFamily] = useState(true);

  const refreshFamily = useCallback(async () => {
    if (isAuthLoading) return;
    if (!currentUser) {
      setFamily(null);
      setFamilyRole('owner');
      setMembers([]);
      setPendingMembers([]);
      setPendingFamily(null);
      setIsLoadingFamily(false);
      return;
    }

    try {
      let famData = await fetchCurrentFamily(currentUser.id, currentUser.provider);

      // If user is authenticated and has no family in Convex, auto-initialize default family
      if (!famData && currentUser.provider !== 'demo') {
        const defaultName = currentUser.name ? `${currentUser.name}'s Family` : undefined;
        const initialized = await initDefaultFamily(currentUser.id, defaultName, currentUser.provider);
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
        const memberList = await fetchFamilyMembers(famData.family.id, currentUser.id, currentUser.provider, currentUser.name);
        setMembers(memberList.filter((m) => !m.status || m.status === 'active'));
        setPendingMembers(memberList.filter((m) => m.status === 'pending'));
      } else {
        setFamily(null);
        setMembers([]);
        setPendingMembers([]);
      }
    } catch (err) {
      console.warn('Could not load family:', err);
    } finally {
      setIsLoadingFamily(false);
    }
  }, [currentUser, isAuthLoading]);

  useEffect(() => {
    let isCancelled = false;
    if (isAuthLoading) return;

    (async () => {
      if (!currentUser) {
        if (!isCancelled) {
          setFamily(null);
          setFamilyRole('owner');
          setMembers([]);
          setPendingMembers([]);
          setPendingFamily(null);
          setIsLoadingFamily(false);
        }
        return;
      }

      try {
        let famData = await fetchCurrentFamily(currentUser.id, currentUser.provider);
        if (!famData && currentUser.provider !== 'demo') {
          const defaultName = currentUser.name ? `${currentUser.name}'s Family` : undefined;
          const initialized = await initDefaultFamily(currentUser.id, defaultName, currentUser.provider);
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

        if (isCancelled) return;
        setPendingFamily(famData?.pendingFamily || null);

        if (famData?.family) {
          setFamily(famData.family);
          setFamilyRole(famData.role);
          const memberList = await fetchFamilyMembers(famData.family.id, currentUser.id, currentUser.provider, currentUser.name);
          if (!isCancelled) {
            setMembers(memberList.filter((m) => !m.status || m.status === 'active'));
            setPendingMembers(memberList.filter((m) => m.status === 'pending'));
          }
        } else {
          setFamily(null);
          setMembers([]);
          setPendingMembers([]);
        }
      } catch (err) {
        console.warn('Could not load family:', err);
      } finally {
        if (!isCancelled) setIsLoadingFamily(false);
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [currentUser, isAuthLoading]);

  const joinExistingFamily = useCallback(
    async (code: string, displayName?: string, role?: 'parent' | 'caregiver' | 'kid') => {
      if (!currentUser) return { success: false, error: 'Sign in to join a family.' };
      const res = await joinFamily(code, displayName, role, currentUser.id, currentUser.provider);
      if (res.success) {
        await refreshFamily();
      }
      return res;
    },
    [currentUser, refreshFamily]
  );

  const removeFamilyMember = useCallback(
    async (targetUserId: string) => {
      if (!family || !currentUser) return false;
      const success = await removeMember(family.id, targetUserId, currentUser.id, currentUser.provider);
      if (success) {
        setMembers((prev) => prev.filter((m) => m.userId !== targetUserId));
        setPendingMembers((prev) => prev.filter((m) => m.userId !== targetUserId));
      }
      return success;
    },
    [family, currentUser]
  );

  const approveFamilyMember = useCallback(
    async (targetUserId: string) => {
      if (!family || !currentUser) return false;
      const success = await approveMember(family.id, targetUserId, currentUser.id, currentUser.provider);
      if (success) {
        await refreshFamily();
      }
      return success;
    },
    [family, currentUser, refreshFamily]
  );

  const declineFamilyMember = useCallback(
    async (targetUserId: string) => {
      if (!family || !currentUser) return false;
      const success = await declineMember(family.id, targetUserId, currentUser.id, currentUser.provider);
      if (success) {
        setPendingMembers((prev) => prev.filter((m) => m.userId !== targetUserId));
      }
      return success;
    },
    [family, currentUser]
  );

  const updateName = useCallback(
    async (name: string) => {
      if (!family || !currentUser) return false;
      const success = await renameFamily(family.id, name, currentUser.id, currentUser.provider);
      if (success) {
        setFamily((prev) => (prev ? { ...prev, name } : null));
      }
      return success;
    },
    [family, currentUser]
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
  };
}
