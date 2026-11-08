import { useState, useCallback, useMemo } from 'react';
import { generateUUID as uuidv4 } from 'local-lite';
import type { Medication } from '../types';
import {
  persistInsertMedication,
  persistUpdateMedication,
  persistDeleteMedication,
} from '../db/syncHelpers';
import type { SafePersistFn } from './useChildren';

export function useMedications(
  activeChildId: string | null,
  safePersist: SafePersistFn,
) {
  const [medicationsList, setMedicationsList] = useState<Medication[]>([]);

  const medications = useMemo(() => {
    if (!activeChildId) return [];
    return medicationsList.filter((m) => m.childId === activeChildId);
  }, [activeChildId, medicationsList]);

  const addMedication = useCallback(
    (med: Omit<Medication, 'id' | 'childId' | 'doseHistory'>) => {
      if (!activeChildId) return;
      const newMed: Medication = {
        ...med,
        id: uuidv4(),
        childId: activeChildId,
        doseHistory: [],
      };
      setMedicationsList((prev) => [...prev, newMed]);
      safePersist((client) => persistInsertMedication(client, newMed));
    },
    [activeChildId, safePersist],
  );

  const toggleMedicationActive = useCallback(
    (id: string) => {
      setMedicationsList((prev) => {
        const updated = prev.map((m) =>
          m.id === id ? { ...m, isActive: !m.isActive } : m,
        );
        const target = updated.find((m) => m.id === id);
        if (target) {
          safePersist((client) =>
            persistUpdateMedication(client, id, { isActive: target.isActive }),
          );
        }
        return updated;
      });
    },
    [safePersist],
  );

  const logMedicationDose = useCallback(
    (medId: string, notes?: string, givenBy?: string, timestamp?: string) => {
      const now = timestamp || new Date().toISOString();
      const doseId = uuidv4();

      setMedicationsList((prev) => {
        const updated = prev.map((m) => {
          if (m.id === medId) {
            const newHistory = [
              { id: doseId, timestamp: now, notes, givenBy },
              ...m.doseHistory,
            ];
            return {
              ...m,
              lastDoseTime: now,
              doseHistory: newHistory,
            };
          }
          return m;
        });

        const target = updated.find((m) => m.id === medId);
        if (target) {
          safePersist((client) =>
            persistUpdateMedication(client, medId, {
              lastDoseTime: now,
              doseHistory: target.doseHistory,
            }),
          );
        }

        return updated;
      });
    },
    [safePersist],
  );

  const deleteMedication = useCallback(
    (id: string) => {
      setMedicationsList((prev) => prev.filter((m) => m.id !== id));
      safePersist((client) => persistDeleteMedication(client, id));
    },
    [safePersist],
  );

  const clearMedications = useCallback(() => {
    setMedicationsList([]);
  }, []);

  return {
    medicationsList,
    setMedicationsList,
    medications,
    addMedication,
    toggleMedicationActive,
    logMedicationDose,
    deleteMedication,
    clearMedications,
  };
}
