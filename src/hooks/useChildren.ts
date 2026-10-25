import { useState, useCallback, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Child } from '../types';
import {
  persistInsertChild,
  persistUpdateChild,
  persistDeleteChild,
  persistSetActiveChild,
} from '../db/syncHelpers';

export type SafePersistFn = (fn: (client: any) => Promise<any>) => void;

export function useChildren(safePersist: SafePersistFn) {
  const [childrenList, setChildrenList] = useState<Child[]>([]);
  const [activeChildId, setActiveChildIdState] = useState<string>('');

  const activeChild = useMemo(() => {
    if (!childrenList || childrenList.length === 0) return null;
    return childrenList.find((c) => c.id === activeChildId) || childrenList.find((c) => c.isActive) || childrenList[0] || null;
  }, [childrenList, activeChildId]);

  const setActiveChildId = useCallback(
    (id: string) => {
      setActiveChildIdState(id);
      setChildrenList((prev) =>
        prev.map((c) => ({
          ...c,
          isActive: c.id === id,
        }))
      );
      if (id) {
        safePersist((client) => persistSetActiveChild(client, id));
      }
    },
    [safePersist]
  );

  const addChild = useCallback(
    (data: Omit<Child, 'id'>) => {
      const newChild: Child = { ...data, id: uuidv4(), isActive: true };
      setChildrenList((prev) => [
        ...prev.map((c) => ({ ...c, isActive: false })),
        newChild,
      ]);
      setActiveChildIdState(newChild.id);
      safePersist(async (client) => {
        await persistSetActiveChild(client, newChild.id);
        await persistInsertChild(client, newChild);
      });
      return newChild;
    },
    [safePersist]
  );

  const updateChild = useCallback(
    (id: string, updates: Partial<Child>) => {
      setChildrenList((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
      safePersist((client) => persistUpdateChild(client, id, updates));
    },
    [safePersist]
  );

  const deleteChild = useCallback(
    (id: string) => {
      setChildrenList((prev) => {
        const filtered = prev.filter((c) => c.id !== id);
        if (id === activeChildId) {
          const nextActive = filtered.length > 0 ? filtered[0].id : '';
          setActiveChildIdState(nextActive);
          if (nextActive) {
            safePersist((client) => persistSetActiveChild(client, nextActive));
          }
        }
        return filtered;
      });
      safePersist((client) => persistDeleteChild(client, id));
    },
    [activeChildId, safePersist]
  );

  const shareChild = useCallback(
    (childId: string, email: string, role: Child['role'] = 'viewer') => {
      const newShare = {
        id: uuidv4(),
        childId,
        email: email.trim(),
        role: role || 'viewer',
        invitedAt: new Date().toISOString().split('T')[0],
      };

      setChildrenList((prev) =>
        prev.map((c) => {
          if (c.id !== childId) return c;
          const currentShares = c.shares || [];
          return {
            ...c,
            shares: [...currentShares, newShare],
          };
        })
      );

      safePersist(async (client) => {
        const child = childrenList.find((c) => c.id === childId);
        const currentShares = child?.shares || [];
        await persistUpdateChild(client, childId, {
          shares: [...currentShares, newShare],
        });
      });

      return newShare;
    },
    [childrenList, safePersist]
  );

  const removeShare = useCallback(
    (childId: string, shareId: string) => {
      setChildrenList((prev) =>
        prev.map((c) => {
          if (c.id !== childId) return c;
          return {
            ...c,
            shares: (c.shares || []).filter((s) => s.id !== shareId),
          };
        })
      );

      safePersist(async (client) => {
        const child = childrenList.find((c) => c.id === childId);
        const updatedShares = (child?.shares || []).filter((s) => s.id !== shareId);
        await persistUpdateChild(client, childId, { shares: updatedShares });
      });
    },
    [childrenList, safePersist]
  );

  const updateShareRole = useCallback(
    (childId: string, shareId: string, newRole: Child['role']) => {
      setChildrenList((prev) =>
        prev.map((c) => {
          if (c.id !== childId) return c;
          return {
            ...c,
            shares: (c.shares || []).map((s) => (s.id === shareId ? { ...s, role: newRole || 'viewer' } : s)),
          };
        })
      );

      safePersist(async (client) => {
        const child = childrenList.find((c) => c.id === childId);
        const updatedShares = (child?.shares || []).map((s) =>
          s.id === shareId ? { ...s, role: newRole || 'viewer' } : s
        );
        await persistUpdateChild(client, childId, { shares: updatedShares });
      });
    },
    [childrenList, safePersist]
  );

  const setChildActiveRole = useCallback(
    (childId: string, role: Child['role']) => {
      setChildrenList((prev) =>
        prev.map((c) => (c.id === childId ? { ...c, role: role || 'owner' } : c))
      );
      safePersist((client) => persistUpdateChild(client, childId, { role: role || 'owner' }));
    },
    [safePersist]
  );

  const clearChildren = useCallback(() => {
    setChildrenList([]);
    setActiveChildIdState('');
  }, []);

  return {
    childrenList,
    setChildrenList,
    activeChild,
    activeChildId,
    setActiveChildIdState,
    setActiveChildId,
    addChild,
    updateChild,
    deleteChild,
    shareChild,
    removeShare,
    updateShareRole,
    setChildActiveRole,
    clearChildren,
  };
}
