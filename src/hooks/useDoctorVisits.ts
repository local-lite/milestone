import { useState, useCallback, useMemo } from 'react';
import { generateUUID as uuidv4 } from 'local-lite';
import type { DoctorVisit } from '../types';
import {
  persistInsertDoctorVisit,
  persistDeleteDoctorVisit,
} from '../db/syncHelpers';
import type { SafePersistFn } from './useChildren';

export function useDoctorVisits(
  activeChildId: string | null,
  safePersist: SafePersistFn,
) {
  const [visitsList, setVisitsList] = useState<DoctorVisit[]>([]);

  const doctorVisits = useMemo(() => {
    if (!activeChildId) return [];
    return visitsList
      .filter((v) => v.childId === activeChildId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [activeChildId, visitsList]);

  const addDoctorVisit = useCallback(
    (visit: Omit<DoctorVisit, 'id' | 'childId'>) => {
      if (!activeChildId) return;
      const newVisit: DoctorVisit = {
        ...visit,
        id: uuidv4(),
        childId: activeChildId,
      };
      setVisitsList((prev) => [newVisit, ...prev]);
      safePersist((client) => persistInsertDoctorVisit(client, newVisit));
    },
    [activeChildId, safePersist],
  );

  const deleteDoctorVisit = useCallback(
    (id: string) => {
      setVisitsList((prev) => prev.filter((v) => v.id !== id));
      safePersist((client) => persistDeleteDoctorVisit(client, id));
    },
    [safePersist],
  );

  const clearDoctorVisits = useCallback(() => {
    setVisitsList([]);
  }, []);

  return {
    visitsList,
    setVisitsList,
    doctorVisits,
    addDoctorVisit,
    deleteDoctorVisit,
    clearDoctorVisits,
  };
}
