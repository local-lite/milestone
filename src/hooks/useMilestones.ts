import { useState, useCallback, useMemo } from 'react';
import type { ChildMilestoneRecord, MilestoneStatus } from '../types';
import { persistMilestoneRecord } from '../db/syncHelpers';
import type { SafePersistFn } from './useChildren';

export function useMilestones(
  activeChildId: string | null,
  safePersist: SafePersistFn,
) {
  const [milestonesByChild, setMilestonesByChild] = useState<
    Record<string, ChildMilestoneRecord[]>
  >({});

  const milestoneRecords = useMemo(() => {
    if (!activeChildId) return [];
    return milestonesByChild[activeChildId] || [];
  }, [activeChildId, milestonesByChild]);

  const setMilestoneStatus = useCallback(
    (
      milestoneId: string,
      status: MilestoneStatus,
      notes?: string,
      achievedDate?: string,
    ) => {
      if (!activeChildId) return;
      const childId = activeChildId;
      const effectiveAchievedDate =
        status === 'achieved'
          ? achievedDate || new Date().toISOString()
          : undefined;

      const record: ChildMilestoneRecord = {
        milestoneId,
        status,
        notes,
        achievedDate: effectiveAchievedDate,
      };

      setMilestonesByChild((prev) => {
        const currentList = prev[childId] || [];
        const existingIdx = currentList.findIndex(
          (r) => r.milestoneId === milestoneId,
        );
        let updated: ChildMilestoneRecord[];

        if (existingIdx >= 0) {
          updated = [...currentList];
          updated[existingIdx] = record;
        } else {
          updated = [...currentList, record];
        }

        return { ...prev, [childId]: updated };
      });

      safePersist((client) => persistMilestoneRecord(client, childId, record));
    },
    [activeChildId, safePersist],
  );

  const clearMilestones = useCallback(() => {
    setMilestonesByChild({});
  }, []);

  return {
    milestonesByChild,
    setMilestonesByChild,
    milestoneRecords,
    setMilestoneStatus,
    clearMilestones,
  };
}
