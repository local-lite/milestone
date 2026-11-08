import { useState, useCallback, useMemo } from 'react';
import type { ChildVaccineRecord, VaccineStatus } from '../types';
import { persistVaccineRecord } from '../db/syncHelpers';
import type { SafePersistFn } from './useChildren';

export function useVaccines(
  activeChildId: string | null,
  safePersist: SafePersistFn,
) {
  const [vaccinesByChild, setVaccinesByChild] = useState<
    Record<string, ChildVaccineRecord[]>
  >({});

  const vaccineRecords = useMemo(() => {
    if (!activeChildId) return [];
    return vaccinesByChild[activeChildId] || [];
  }, [activeChildId, vaccinesByChild]);

  const setVaccineStatus = useCallback(
    (
      vaccineId: string,
      status: VaccineStatus,
      details?: {
        administeredDate?: string;
        clinic?: string;
        batchLot?: string;
        notes?: string;
      },
    ) => {
      if (!activeChildId) return;
      const childId = activeChildId;

      const record: ChildVaccineRecord = {
        vaccineId,
        status,
        administeredDate:
          details?.administeredDate ||
          (status === 'completed'
            ? new Date().toISOString().split('T')[0]
            : undefined),
        clinic: details?.clinic,
        batchLot: details?.batchLot,
        notes: details?.notes,
      };

      setVaccinesByChild((prev) => {
        const currentList = prev[childId] || [];
        const existingIdx = currentList.findIndex(
          (r) => r.vaccineId === vaccineId,
        );
        let updated: ChildVaccineRecord[];

        if (existingIdx >= 0) {
          updated = [...currentList];
          updated[existingIdx] = record;
        } else {
          updated = [...currentList, record];
        }

        return { ...prev, [childId]: updated };
      });

      safePersist((client) => persistVaccineRecord(client, childId, record));
    },
    [activeChildId, safePersist],
  );

  const clearVaccines = useCallback(() => {
    setVaccinesByChild({});
  }, []);

  return {
    vaccinesByChild,
    setVaccinesByChild,
    vaccineRecords,
    setVaccineStatus,
    clearVaccines,
  };
}
