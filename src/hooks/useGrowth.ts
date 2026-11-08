import { useState, useCallback, useMemo } from 'react';
import { generateUUID as uuidv4 } from 'local-lite';
import type { GrowthRecord } from '../types';
import { persistInsertGrowth, persistDeleteGrowth } from '../db/syncHelpers';
import type { SafePersistFn } from './useChildren';

export function useGrowth(
  activeChildId: string | null,
  safePersist: SafePersistFn,
) {
  const [growthList, setGrowthList] = useState<GrowthRecord[]>([]);

  const growthRecords = useMemo(() => {
    if (!activeChildId) return [];
    return growthList.filter((g) => g.childId === activeChildId);
  }, [activeChildId, growthList]);

  const addGrowthRecord = useCallback(
    (record: Omit<GrowthRecord, 'id' | 'childId'>) => {
      if (!activeChildId) return;
      const newRec: GrowthRecord = {
        ...record,
        id: uuidv4(),
        childId: activeChildId,
      };
      setGrowthList((prev) =>
        [...prev, newRec].sort(
          (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
        ),
      );
      safePersist((client) => persistInsertGrowth(client, newRec));
    },
    [activeChildId, safePersist],
  );

  const deleteGrowthRecord = useCallback(
    (id: string) => {
      setGrowthList((prev) => prev.filter((g) => g.id !== id));
      safePersist((client) => persistDeleteGrowth(client, id));
    },
    [safePersist],
  );

  const clearGrowth = useCallback(() => {
    setGrowthList([]);
  }, []);

  return {
    growthList,
    setGrowthList,
    growthRecords,
    addGrowthRecord,
    deleteGrowthRecord,
    clearGrowth,
  };
}
