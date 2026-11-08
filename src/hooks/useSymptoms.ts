import { useState, useCallback, useMemo } from 'react';
import { generateUUID as uuidv4 } from 'local-lite';
import type { SymptomLog } from '../types';
import { persistInsertSymptom, persistUpdateSymptom } from '../db/syncHelpers';
import type { SafePersistFn } from './useChildren';

export function useSymptoms(
  activeChildId: string | null,
  safePersist: SafePersistFn,
) {
  const [symptomsList, setSymptomsList] = useState<SymptomLog[]>([]);

  const symptomLogs = useMemo(() => {
    if (!activeChildId) return [];
    return symptomsList
      .filter((s) => s.childId === activeChildId)
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );
  }, [activeChildId, symptomsList]);

  const addSymptomLog = useCallback(
    (log: Omit<SymptomLog, 'id' | 'childId'>) => {
      if (!activeChildId) return;
      const newLog: SymptomLog = {
        ...log,
        id: uuidv4(),
        childId: activeChildId,
      };
      setSymptomsList((prev) => [newLog, ...prev]);
      safePersist((client) => persistInsertSymptom(client, newLog));
    },
    [activeChildId, safePersist],
  );

  const toggleSymptomResolved = useCallback(
    (id: string) => {
      setSymptomsList((prev) => {
        const updated = prev.map((s) =>
          s.id === id ? { ...s, resolved: !s.resolved } : s,
        );
        const target = updated.find((s) => s.id === id);
        if (target) {
          safePersist((client) =>
            persistUpdateSymptom(client, id, target.resolved),
          );
        }
        return updated;
      });
    },
    [safePersist],
  );

  const clearSymptoms = useCallback(() => {
    setSymptomsList([]);
  }, []);

  return {
    symptomsList,
    setSymptomsList,
    symptomLogs,
    addSymptomLog,
    toggleSymptomResolved,
    clearSymptoms,
  };
}
