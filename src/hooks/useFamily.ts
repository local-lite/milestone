import { useState, useEffect, useCallback } from 'react';
import type { OAuthProvider } from '../auth';
import type { Family, FamilyMember, FamilyRole } from '../types';
import {
  fetchCurrentFamily,
  initDefaultFamily,
  fetchFamilyMembers,
  joinFamily,
  removeMember,
  renameFamily,
} from '../services/familyService';

export function useFamily(
  currentUser: { id: string; provider?: OAuthProvider | 'demo'; name?: string } | null,
  isAuthLoading: boolean = false
) {
  const [family, setFamily] = useState<Family | null>(null);
  const [familyRole, setFamilyRole] = useState<FamilyRole>('owner');
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [isLoadingFamily, setIsLoadingFamily] = useState(true);

  const refreshFamily = useCallback(async () => {
    if (isAuthLoading) return;
    if (!currentUser) {
      setFamily(null);
      setFamilyRole('owner');
      setMembers([]);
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
          };
        }
      }

      if (famData?.family) {
        setFamily(famData.family);
        setFamilyRole(famData.role);
        const memberList = await fetchFamilyMembers(famData.family.id, currentUser.id, currentUser.provider, currentUser.name);
        setMembers(memberList);
      } else {
        setFamily(null);
        setMembers([]);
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
            };
          }
        }

        if (isCancelled) return;
        if (famData?.family) {
          setFamily(famData.family);
          setFamilyRole(famData.role);
          const memberList = await fetchFamilyMembers(famData.family.id, currentUser.id, currentUser.provider, currentUser.name);
          if (!isCancelled) setMembers(memberList);
        } else {
          setFamily(null);
          setMembers([]);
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
    isLoadingFamily,
    refreshFamily,
    joinExistingFamily,
    removeFamilyMember,
    updateName,
  };
}
