import { useState, useCallback, useMemo } from 'react';
import type { ChildToothRecord, ToothPosition } from '../types';
import { persistToothRecord } from '../db/syncHelpers';
import type { SafePersistFn } from './useChildren';

export function useTeeth(
  activeChildId: string | null,
  safePersist: SafePersistFn,
) {
  const [teethByChild, setTeethByChild] = useState<
    Record<string, ChildToothRecord[]>
  >({});

  const teethRecords = useMemo(() => {
    if (!activeChildId) return [];
    return teethByChild[activeChildId] || [];
  }, [activeChildId, teethByChild]);

  const toggleToothErupted = useCallback(
    (toothId: ToothPosition, eruptedDate?: string, notes?: string) => {
      if (!activeChildId) return;
      const childId = activeChildId;

      setTeethByChild((prev) => {
        const currentList = prev[childId] || [];
        const existing = currentList.find((t) => t.toothId === toothId);
        const willBeErupted = !existing?.isErupted;
        const newRecord: ChildToothRecord = {
          toothId,
          isErupted: willBeErupted,
          eruptedDate: willBeErupted
            ? eruptedDate || new Date().toISOString().split('T')[0]
            : undefined,
          notes,
        };

        const updated = currentList
          .filter((t) => t.toothId !== toothId)
          .concat(newRecord);
        safePersist((client) => persistToothRecord(client, childId, newRecord));
        return { ...prev, [childId]: updated };
      });
    },
    [activeChildId, safePersist],
  );

  const clearTeeth = useCallback(() => {
    setTeethByChild({});
  }, []);

  return {
    teethByChild,
    setTeethByChild,
    teethRecords,
    toggleToothErupted,
    clearTeeth,
  };
}
