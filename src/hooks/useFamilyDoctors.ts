import { useState, useCallback, useMemo } from 'react';
import { generateUUID as uuidv4 } from 'local-lite';
import type { FamilyDoctor } from '../types';
import {
  persistInsertDoctor,
  persistUpdateDoctor,
  persistDeleteDoctor,
  persistSetPrimaryDoctor,
} from '../db/syncHelpers';
import type { SafePersistFn } from './useChildren';

export function useFamilyDoctors(
  familyId: string | null | undefined,
  safePersist: SafePersistFn,
) {
  const [doctorsList, setDoctorsList] = useState<FamilyDoctor[]>([]);

  const primaryDoctor = useMemo(() => {
    return doctorsList.find((d) => d.isPrimary) || doctorsList[0];
  }, [doctorsList]);

  const addDoctor = useCallback(
    (doctor: Omit<FamilyDoctor, 'id'>) => {
      const isFirst = doctorsList.length === 0;
      const newDoctor: FamilyDoctor = {
        ...doctor,
        id: uuidv4(),
        familyId: doctor.familyId || familyId || 'fam_local_default',
        isPrimary: doctor.isPrimary !== undefined ? doctor.isPrimary : isFirst,
      };

      setDoctorsList((prev) => {
        if (newDoctor.isPrimary) {
          return [newDoctor, ...prev.map((d) => ({ ...d, isPrimary: false }))];
        }
        return [...prev, newDoctor];
      });

      safePersist(async (client) => {
        if (newDoctor.isPrimary) {
          await persistSetPrimaryDoctor(client, newDoctor.id);
        }
        await persistInsertDoctor(client, newDoctor);
      });

      return newDoctor;
    },
    [doctorsList.length, familyId, safePersist],
  );

  const updateDoctor = useCallback(
    (id: string, updates: Partial<FamilyDoctor>) => {
      setDoctorsList((prev) =>
        prev.map((doc) => {
          if (doc.id === id) {
            return { ...doc, ...updates };
          }
          if (updates.isPrimary) {
            return { ...doc, isPrimary: false };
          }
          return doc;
        }),
      );

      safePersist(async (client) => {
        if (updates.isPrimary) {
          await persistSetPrimaryDoctor(client, id);
        }
        await persistUpdateDoctor(client, id, updates);
      });
    },
    [safePersist],
  );

  const deleteDoctor = useCallback(
    (id: string) => {
      setDoctorsList((prev) => {
        const remaining = prev.filter((d) => d.id !== id);
        if (prev.find((d) => d.id === id)?.isPrimary && remaining.length > 0) {
          remaining[0] = { ...remaining[0], isPrimary: true };
        }
        return remaining;
      });

      safePersist(async (client) => {
        await persistDeleteDoctor(client, id);
      });
    },
    [safePersist],
  );

  const setPrimaryDoctor = useCallback(
    (id: string) => {
      setDoctorsList((prev) =>
        prev.map((d) => ({
          ...d,
          isPrimary: d.id === id,
        })),
      );

      safePersist((client) => persistSetPrimaryDoctor(client, id));
    },
    [safePersist],
  );

  const clearDoctors = useCallback(() => {
    setDoctorsList([]);
  }, []);

  return {
    doctorsList,
    setDoctorsList,
    primaryDoctor,
    addDoctor,
    updateDoctor,
    deleteDoctor,
    setPrimaryDoctor,
    clearDoctors,
  };
}
