import { useState, useCallback, useMemo } from 'react';
import { generateUUID as uuidv4, type LocalFirstClient } from 'local-lite';
import type { Child } from '../types';
import {
  persistInsertChild,
  persistUpdateChild,
  persistDeleteChild,
  persistSetActiveChild,
} from '../db/syncHelpers';
import {
  getActiveChildIdSync,
  setActiveChildIdSync,
} from '../services/settingsService';

export type SafePersistFn = (
  fn: (client: LocalFirstClient) => Promise<unknown>,
) => void;

export function useChildren(safePersist: SafePersistFn) {
  const [childrenList, setChildrenList] = useState<Child[]>([]);
  const [activeChildId, setActiveChildIdState] = useState<string>(
    () => getActiveChildIdSync() || '',
  );

  const activeChild = useMemo(() => {
    if (!childrenList || childrenList.length === 0) return null;
    return (
      childrenList.find((c) => c.id === activeChildId) ||
      childrenList.find((c) => c.isActive) ||
      childrenList[0] ||
      null
    );
  }, [childrenList, activeChildId]);

  const setActiveChildId = useCallback(
    (id: string) => {
      setActiveChildIdState(id);
      setActiveChildIdSync(id);
      setChildrenList((prev) =>
        prev.map((c) => ({
          ...c,
          isActive: c.id === id,
        })),
      );
      if (id) {
        safePersist((client) => persistSetActiveChild(client, id));
      }
    },
    [safePersist],
  );

  const addChild = useCallback(
    (data: Omit<Child, 'id'>) => {
      const newChild: Child = { ...data, id: uuidv4(), isActive: true };
      setChildrenList((prev) => [
        ...prev.map((c) => ({ ...c, isActive: false })),
        newChild,
      ]);
      setActiveChildIdState(newChild.id);
      setActiveChildIdSync(newChild.id);
      safePersist(async (client) => {
        await persistSetActiveChild(client, newChild.id);
        await persistInsertChild(client, newChild);
      });
      return newChild;
    },
    [safePersist],
  );

  const updateChild = useCallback(
    (id: string, updates: Partial<Child>) => {
      setChildrenList((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...updates } : c)),
      );
      safePersist((client) => persistUpdateChild(client, id, updates));
    },
    [safePersist],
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
    [activeChildId, safePersist],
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
    clearChildren,
  };
}
