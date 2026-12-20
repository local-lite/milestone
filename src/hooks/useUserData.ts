import type { LocalFirstClient } from 'local-lite';
import { useLiveQueries } from 'local-lite/react';
import { generateUUID } from 'local-lite/uuid';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { accessEngine, type MilestoneAccessEvaluator } from '../access';
import type { OAuthProvider } from '../auth';
import {
  APP_RELATIONSHIPS,
  getActiveDatabaseUser,
  getSyncClient,
  setActiveDatabaseUser,
  stopSyncClient,
} from '../db';
import { seedChildRecordsByDob, type SeedChildResult } from '../db/syncHelpers';
import {
  getActiveChildIdSync,
  setActiveChildIdSync,
} from '../services/settingsService';
import type {
  Child,
  ChildMilestoneRecord,
  ChildRole,
  ChildToothRecord,
  ChildVaccineRecord,
  DoctorVisit,
  FamilyDoctor,
  GrowthRecord,
  Medication,
  MilestoneStatus,
  SymptomLog,
  ToothPosition,
  VaccineStatus,
} from '../types';

const LIVE_APP_QUERIES = {
  children: 'children',
  milestones: 'milestones',
  vaccines: 'vaccines',
  medications: 'medications',
  growth: 'growth',
  teeth: 'teeth',
  visits: 'visits',
  symptoms: 'symptoms',
  doctors: 'doctors',
};

const parseJsonArray = (v: unknown): any[] => {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string' && v.length > 0) {
    try {
      const parsed = JSON.parse(v);
      return Array.isArray(parsed) ? parsed : [];
    } catch {}
  }
  return [];
};

export interface UserIdentifiable {
  id: string;
  provider?: OAuthProvider | 'local' | 'demo';
  name?: string;
  email?: string;
}

/**
 * Single reactive local-lite data hook replacing 9 separate domain hooks.
 * All reads flow directly from `useLiveQueries`; all writes go straight to SQLite.
 */
export function useUserData(
  currentUser: UserIdentifiable | null,
  isLoadingAuth: boolean = false,
) {
  const [client, setClient] = useState<LocalFirstClient | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [activeChildIdState, setActiveChildIdState] = useState<string>(
    () => getActiveChildIdSync() || '',
  );

  const safePersist = useCallback(
    (fn: (c: LocalFirstClient) => Promise<unknown>) => {
      getSyncClient(currentUser?.id, currentUser?.provider)
        .then(fn)
        .catch((err) =>
          console.warn('Database persistence skipped:', err?.message || err),
        );
    },
    [currentUser?.id, currentUser?.provider],
  );

  const clearUserData = useCallback(() => {
    if (currentUser?.id) {
      void stopSyncClient(currentUser.id).catch(() => {});
    }
    setActiveDatabaseUser(null);
    setClient(null);
    setIsLoadingData(false);
  }, [currentUser]);

  const loadVaultForUser = useCallback(
    async (user: UserIdentifiable | null) => {
      if (!user) {
        clearUserData();
        return;
      }
      setIsLoadingData(true);
      const prev = getActiveDatabaseUser();
      if (prev && prev !== user.id) await stopSyncClient(prev);
      setActiveDatabaseUser(user.id);

      try {
        const c = await getSyncClient(user.id, user.provider);
        setClient(c);
      } catch (err) {
        console.warn('Local database unavailable:', err);
      } finally {
        setIsLoadingData(false);
      }
    },
    [clearUserData],
  );

  useEffect(() => {
    let mounted = true;
    if (!isLoadingAuth) {
      Promise.resolve().then(() => {
        if (mounted) void loadVaultForUser(currentUser);
      });
    }
    return () => {
      mounted = false;
    };
  }, [currentUser, isLoadingAuth, loadVaultForUser]);

  const live = useLiveQueries(client, LIVE_APP_QUERIES);

  // --- Reactive Domain Collections ---
  const childrenList = useMemo<Child[]>(
    () =>
      (live.data.children || [])
        .filter((c: any) =>
          Boolean(
            c?.id && typeof c?.name === 'string' && c.name.trim().length > 0,
          ),
        )
        .map((c: any) => ({
          ...c,
          name: c.name.trim(),
          birthDate: typeof c.birthDate === 'string' ? c.birthDate : '',
          avatarColor: c.avatarColor || '#0284C7',
          isActive: Boolean(c.isActive),
          role: c.role || 'owner',
          allergies: parseJsonArray(c.allergies),
        })),
    [live.data.children],
  );

  const activeChild = useMemo<Child | null>(() => {
    if (!childrenList.length) return null;
    return (
      childrenList.find((c) => c.id === activeChildIdState) ||
      childrenList.find((c) => c.isActive) ||
      childrenList[0]
    );
  }, [childrenList, activeChildIdState]);

  const activeChildId = activeChild?.id ?? null;
  const activeRole: ChildRole = activeChild?.role || 'owner';
  const accessGuard: MilestoneAccessEvaluator = useMemo(
    () => accessEngine.buildEvaluator([activeRole], activeRole === 'owner'),
    [activeRole],
  );

  const milestoneRecords = useMemo<ChildMilestoneRecord[]>(
    () =>
      (live.data.milestones || [])
        .filter((m: any) => m.childId === activeChildId)
        .map((m: any) => ({
          milestoneId: m.milestoneId,
          status: m.status,
          achievedDate: m.achievedDate,
          notes: m.notes,
        })),
    [live.data.milestones, activeChildId],
  );

  const vaccineRecords = useMemo<ChildVaccineRecord[]>(
    () =>
      (live.data.vaccines || [])
        .filter((v: any) => v.childId === activeChildId)
        .map((v: any) => ({
          vaccineId: v.vaccineId,
          status: v.status,
          administeredDate: v.administeredDate,
          administeredBy: v.administeredBy,
          clinic: v.clinic,
          batchLot: v.batchLot,
          notes: v.notes,
        })),
    [live.data.vaccines, activeChildId],
  );

  const medications = useMemo<Medication[]>(
    () =>
      (live.data.medications || [])
        .filter((m: any) => m.childId === activeChildId)
        .map((m: any) => ({
          ...m,
          isActive: Boolean(m.isActive),
          doseHistory: parseJsonArray(m.doseHistory),
        })),
    [live.data.medications, activeChildId],
  );

  const growthRecords = useMemo<GrowthRecord[]>(
    () =>
      (live.data.growth || [])
        .filter((g: any) => g.childId === activeChildId)
        .sort(
          (a: GrowthRecord, b: GrowthRecord) =>
            new Date(a.date).getTime() - new Date(b.date).getTime(),
        ),
    [live.data.growth, activeChildId],
  );

  const teethRecords = useMemo<ChildToothRecord[]>(
    () =>
      (live.data.teeth || [])
        .filter((t: any) => t.childId === activeChildId)
        .map((t: any) => ({
          toothId: t.toothId,
          isErupted: Boolean(t.isErupted),
          eruptedDate: t.eruptedDate,
          notes: t.notes,
        })),
    [live.data.teeth, activeChildId],
  );

  const doctorVisits = useMemo<DoctorVisit[]>(
    () =>
      (live.data.visits || [])
        .filter((v: any) => v.childId === activeChildId)
        .sort(
          (a: DoctorVisit, b: DoctorVisit) =>
            new Date(b.date).getTime() - new Date(a.date).getTime(),
        ),
    [live.data.visits, activeChildId],
  );

  const symptomLogs = useMemo<SymptomLog[]>(
    () =>
      (live.data.symptoms || [])
        .filter((s: any) => s.childId === activeChildId)
        .map((s: any) => ({ ...s, resolved: Boolean(s.resolved) }))
        .sort(
          (a: SymptomLog, b: SymptomLog) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        ),
    [live.data.symptoms, activeChildId],
  );

  const doctors = useMemo<FamilyDoctor[]>(
    () =>
      (live.data.doctors || []).map((d: any) => ({
        ...d,
        isPrimary: Boolean(d.isPrimary),
      })),
    [live.data.doctors],
  );
  const primaryDoctor = useMemo(
    () => doctors.find((d) => d.isPrimary) || doctors[0],
    [doctors],
  );

  // --- Mutations ---
  const setActiveChildId = useCallback(
    (id: string) => {
      setActiveChildIdState(id);
      setActiveChildIdSync(id);
      if (id) {
        safePersist(async (c) => {
          const all = await c.findMany<Child>('children');
          await c.updateMany(
            'children',
            all
              .filter((ch) => Boolean(ch.isActive) !== (ch.id === id))
              .map((ch) => ({
                id: ch.id,
                payload: { isActive: ch.id === id },
              })),
          );
        });
      }
    },
    [safePersist],
  );

  const addChild = useCallback(
    (data: Omit<Child, 'id'>) => {
      const newChild: Child = {
        ...data,
        id: generateUUID(),
        isActive: true,
        allergies: data.allergies || [],
      };
      setActiveChildIdState(newChild.id);
      setActiveChildIdSync(newChild.id);
      safePersist(async (c) => {
        const all = await c.findMany<Child>('children');
        await c.updateMany(
          'children',
          all
            .filter((ch) => Boolean(ch.isActive))
            .map((ch) => ({ id: ch.id, payload: { isActive: false } })),
        );
        await c.insert('children', newChild);
      });
      return newChild;
    },
    [safePersist],
  );

  const updateChild = useCallback(
    (id: string, updates: Partial<Child>) =>
      safePersist((c) => c.update('children', id, updates)),
    [safePersist],
  );

  const deleteChild = useCallback(
    (id: string) => {
      if (activeChildIdState === id) setActiveChildIdSync(null);
      safePersist((c) => c.delete('children', id));
    },
    [activeChildIdState, safePersist],
  );

  const setMilestoneStatus = useCallback(
    (
      milestoneId: string,
      status: MilestoneStatus,
      notes?: string,
      achievedDate?: string,
    ) => {
      if (!activeChildId) return;
      const existing = (live.data.milestones || []).find(
        (m: any) =>
          m.childId === activeChildId && m.milestoneId === milestoneId,
      ) as { id?: string } | undefined;
      const payload = {
        childId: activeChildId,
        milestoneId,
        status,
        notes,
        achievedDate:
          status === 'achieved'
            ? achievedDate || new Date().toISOString()
            : undefined,
      };
      safePersist((c) =>
        existing?.id
          ? c.update('milestones', existing.id, payload)
          : c.insert('milestones', { id: generateUUID(), ...payload }),
      );
    },
    [activeChildId, live.data.milestones, safePersist],
  );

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
      const existing = (live.data.vaccines || []).find(
        (v: any) => v.childId === activeChildId && v.vaccineId === vaccineId,
      ) as { id?: string } | undefined;
      const payload = {
        childId: activeChildId,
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
      safePersist((c) =>
        existing?.id
          ? c.update('vaccines', existing.id, payload)
          : c.insert('vaccines', { id: generateUUID(), ...payload }),
      );
    },
    [activeChildId, live.data.vaccines, safePersist],
  );

  const addMedication = useCallback(
    (med: Omit<Medication, 'id' | 'childId' | 'doseHistory'>) => {
      if (!activeChildId) return;
      safePersist((c) =>
        c.insert('medications', {
          ...med,
          id: generateUUID(),
          childId: activeChildId,
          doseHistory: [],
        }),
      );
    },
    [activeChildId, safePersist],
  );

  const toggleMedicationActive = useCallback(
    (id: string) => {
      const target = medications.find((m) => m.id === id);
      if (target)
        safePersist((c) =>
          c.update('medications', id, { isActive: !target.isActive }),
        );
    },
    [medications, safePersist],
  );

  const logMedicationDose = useCallback(
    (medId: string, notes?: string, givenBy?: string, timestamp?: string) => {
      const target = medications.find((m) => m.id === medId);
      if (!target) return;
      const now = timestamp || new Date().toISOString();
      const doseHistory = [
        { id: generateUUID(), timestamp: now, notes, givenBy },
        ...target.doseHistory,
      ];
      safePersist((c) =>
        c.update('medications', medId, { lastDoseTime: now, doseHistory }),
      );
    },
    [medications, safePersist],
  );

  const deleteMedication = useCallback(
    (id: string) => safePersist((c) => c.delete('medications', id)),
    [safePersist],
  );

  const addGrowthRecord = useCallback(
    (rec: Omit<GrowthRecord, 'id' | 'childId'>) => {
      if (!activeChildId) return;
      safePersist((c) =>
        c.insert('growth', {
          ...rec,
          id: generateUUID(),
          childId: activeChildId,
        }),
      );
    },
    [activeChildId, safePersist],
  );

  const deleteGrowthRecord = useCallback(
    (id: string) => safePersist((c) => c.delete('growth', id)),
    [safePersist],
  );

  const toggleToothErupted = useCallback(
    (toothId: ToothPosition, eruptedDate?: string, notes?: string) => {
      if (!activeChildId) return;
      const existing = (live.data.teeth || []).find(
        (t: any) => t.childId === activeChildId && t.toothId === toothId,
      ) as { id?: string; isErupted?: boolean } | undefined;
      const isErupted = !Boolean(existing?.isErupted);
      const payload = {
        childId: activeChildId,
        toothId,
        isErupted,
        eruptedDate: isErupted
          ? eruptedDate || new Date().toISOString().split('T')[0]
          : undefined,
        notes,
      };
      safePersist((c) =>
        existing?.id
          ? c.update('teeth', existing.id, payload)
          : c.insert('teeth', { id: generateUUID(), ...payload }),
      );
    },
    [activeChildId, live.data.teeth, safePersist],
  );

  const addDoctorVisit = useCallback(
    (visit: Omit<DoctorVisit, 'id' | 'childId'>) => {
      if (!activeChildId) return;
      safePersist((c) =>
        c.insert('visits', {
          ...visit,
          id: generateUUID(),
          childId: activeChildId,
        }),
      );
    },
    [activeChildId, safePersist],
  );

  const deleteDoctorVisit = useCallback(
    (id: string) => safePersist((c) => c.delete('visits', id)),
    [safePersist],
  );

  const addSymptomLog = useCallback(
    (log: Omit<SymptomLog, 'id' | 'childId'>) => {
      if (!activeChildId) return;
      safePersist((c) =>
        c.insert('symptoms', {
          ...log,
          id: generateUUID(),
          childId: activeChildId,
          resolved: Boolean(log.resolved),
        }),
      );
    },
    [activeChildId, safePersist],
  );

  const toggleSymptomResolved = useCallback(
    (id: string) => {
      const target = symptomLogs.find((s) => s.id === id);
      if (target)
        safePersist((c) =>
          c.update('symptoms', id, { resolved: !target.resolved }),
        );
    },
    [symptomLogs, safePersist],
  );

  const setPrimaryDoctor = useCallback(
    (id: string) =>
      safePersist(async (c) => {
        const all = await c.findMany<FamilyDoctor>('doctors');
        await c.updateMany(
          'doctors',
          all.map((d) => ({ id: d.id, payload: { isPrimary: d.id === id } })),
        );
      }),
    [safePersist],
  );

  const addDoctor = useCallback(
    (doc: Omit<FamilyDoctor, 'id'>) => {
      const newDoc: FamilyDoctor = {
        ...doc,
        id: generateUUID(),
        familyId: doc.familyId || activeChild?.familyId || 'fam_local_default',
        isPrimary: doc.isPrimary ?? doctors.length === 0,
      };
      safePersist(async (c) => {
        if (newDoc.isPrimary) {
          const all = await c.findMany<FamilyDoctor>('doctors');
          await c.updateMany(
            'doctors',
            all.map((d) => ({ id: d.id, payload: { isPrimary: false } })),
          );
        }
        await c.insert('doctors', newDoc);
      });
      return newDoc;
    },
    [activeChild?.familyId, doctors.length, safePersist],
  );

  const updateDoctor = useCallback(
    (id: string, updates: Partial<FamilyDoctor>) => {
      if (updates.isPrimary) setPrimaryDoctor(id);
      safePersist((c) => c.update('doctors', id, updates));
    },
    [setPrimaryDoctor, safePersist],
  );

  const deleteDoctor = useCallback(
    (id: string) => safePersist((c) => c.delete('doctors', id)),
    [safePersist],
  );

  const reloadUserData = useCallback(async () => {
    setClient(null);
    await loadVaultForUser(currentUser);
  }, [currentUser, loadVaultForUser]);

  const seedRecordsForChild = useCallback(
    async (
      childId?: string,
      onProgress?: (message: string, progress: number) => void,
    ): Promise<SeedChildResult> => {
      const targetChild = childId
        ? childrenList.find((ch) => ch.id === childId) || null
        : activeChild;
      if (!targetChild) {
        throw new Error('Create or select a child profile first.');
      }
      setIsLoadingData(true);
      try {
        onProgress?.(`Preparing records for ${targetChild.name}`, 10);
        const c = await getSyncClient(currentUser?.id, currentUser?.provider);
        const result = await seedChildRecordsByDob(c, targetChild, onProgress);
        await live.refetch();
        return result;
      } finally {
        setIsLoadingData(false);
      }
    },
    [activeChild, childrenList, currentUser, live],
  );

  const clearDemoData = useCallback(
    async (onProgress?: (message: string, progress: number) => void) => {
      setIsLoadingData(true);
      try {
        onProgress?.('Connecting to local storage', 15);
        const c = await getSyncClient(currentUser?.id, currentUser?.provider);
        await c.transaction(async (tx) => {
          const kids = await tx.findMany<{ id: string }>('children');
          for (const [idx, rel] of APP_RELATIONSHIPS.entries()) {
            onProgress?.(
              `Clearing ${rel.table}`,
              25 + Math.round((idx / APP_RELATIONSHIPS.length) * 50),
            );
            const rows = await tx.findMany<{ id: string }>(rel.table, {
              includeDeleted: true,
            });
            for (const r of rows) await tx.delete(rel.table, r.id);
          }
          for (const k of kids) await tx.delete('children', k.id);
          for (const d of await tx.findMany<{ id: string }>('doctors'))
            await tx.delete('doctors', d.id);
        });
        await live.refetch();
        onProgress?.('Data cleared', 100);
      } finally {
        setIsLoadingData(false);
      }
    },
    [currentUser, live],
  );

  return {
    isLoadingData: isLoadingData || live.loading,
    childrenList,
    activeChild,
    activeChildId: activeChildId || '',
    setActiveChildId,
    addChild,
    updateChild,
    deleteChild,
    accessGuard,
    activeRole,
    can: accessGuard.can,
    cannot: accessGuard.cannot,
    hasRole: accessGuard.hasRole,
    milestoneRecords,
    setMilestoneStatus,
    vaccineRecords,
    setVaccineStatus,
    medications,
    addMedication,
    toggleMedicationActive,
    logMedicationDose,
    deleteMedication,
    growthRecords,
    addGrowthRecord,
    deleteGrowthRecord,
    teethRecords,
    toggleToothErupted,
    doctorVisits,
    addDoctorVisit,
    deleteDoctorVisit,
    symptomLogs,
    addSymptomLog,
    toggleSymptomResolved,
    doctors,
    primaryDoctor,
    addDoctor,
    updateDoctor,
    deleteDoctor,
    setPrimaryDoctor,
    seedRecordsForChild,
    clearDemoData,
    clearUserData,
    reloadUserData,
  };
}
