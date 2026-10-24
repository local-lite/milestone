import { useState, useCallback, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Child } from '../types';
import { persistInsertChild, persistUpdateChild, persistDeleteChild } from '../db/syncHelpers';
import { setStoredActiveChildId } from '../db/storage';

export type SafePersistFn = (fn: (client: any) => Promise<any>) => void;

export function useChildren(safePersist: SafePersistFn, userId?: string) {
  const [childrenList, setChildrenList] = useState<Child[]>([]);
  const [activeChildId, setActiveChildIdState] = useState<string>('');

  const activeChild = useMemo(() => {
    if (!childrenList || childrenList.length === 0) return null;
    return childrenList.find((c) => c.id === activeChildId) || childrenList[0] || null;
  }, [childrenList, activeChildId]);

  const setActiveChildId = useCallback(
    (id: string) => {
      setActiveChildIdState(id);
      if (id) {
        setStoredActiveChildId(id, userId);
      }
    },
    [userId]
  );

  const addChild = useCallback(
    (data: Omit<Child, 'id'>) => {
      const newChild: Child = { ...data, id: uuidv4() };
      setChildrenList((prev) => [...prev, newChild]);
      setActiveChildId(newChild.id);
      safePersist((client) => persistInsertChild(client, newChild));
      return newChild;
    },
    [setActiveChildId, safePersist]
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
          setActiveChildId(nextActive);
        }
        return filtered;
      });
      safePersist((client) => persistDeleteChild(client, id));
    },
    [activeChildId, setActiveChildId, safePersist]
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
