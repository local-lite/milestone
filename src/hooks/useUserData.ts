import { useState, useEffect, useCallback, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
  Child,
  ChildMilestoneRecord,
  MilestoneStatus,
  ChildVaccineRecord,
  VaccineStatus,
  Medication,
  GrowthRecord,
  ChildToothRecord,
  ToothPosition,
  DoctorVisit,
  SymptomLog,
} from '../types';
import {
  INITIAL_CHILD,
  INITIAL_MILESTONE_RECORDS,
  INITIAL_VACCINE_RECORDS,
  INITIAL_MEDICATIONS,
  INITIAL_GROWTH_RECORDS,
  INITIAL_TEETH_RECORDS,
  INITIAL_VISITS,
  INITIAL_SYMPTOMS,
} from '../constants/seedData';
import { getSyncClient, setActiveDatabaseUser } from '../db';
import { getStoredActiveChildId, setStoredActiveChildId } from '../db/storage';
import {
  loadAppDataFromDb,
  seedInitialDb,
  clearAndReseedDb,
  persistInsertChild,
  persistUpdateChild,
  persistDeleteChild,
  persistMilestoneRecord,
  persistVaccineRecord,
  persistInsertMedication,
  persistUpdateMedication,
  persistDeleteMedication,
  persistInsertGrowth,
  persistDeleteGrowth,
  persistToothRecord,
  persistInsertDoctorVisit,
  persistDeleteDoctorVisit,
  persistInsertSymptom,
  persistUpdateSymptom,
} from '../db/syncHelpers';

export interface UserIdentifiable {
  id: string;
  provider?: string;
  name?: string;
  email?: string;
}

export interface UseUserDataReturn {
  isLoadingData: boolean;
  childrenList: Child[];
  activeChild: Child | null;
  activeChildId: string;
  setActiveChildId: (id: string) => void;
  addChild: (childData: Omit<Child, 'id'>) => Child;
  updateChild: (id: string, updates: Partial<Child>) => void;
  deleteChild: (id: string) => void;

  // Milestones
  milestoneRecords: ChildMilestoneRecord[];
  setMilestoneStatus: (
    milestoneId: string,
    status: MilestoneStatus,
    notes?: string,
    achievedDate?: string
  ) => void;

  // Vaccines
  vaccineRecords: ChildVaccineRecord[];
  setVaccineStatus: (
    vaccineId: string,
    status: VaccineStatus,
    details?: { administeredDate?: string; clinic?: string; batchLot?: string; notes?: string }
  ) => void;

  // Medications
  medications: Medication[];
  addMedication: (med: Omit<Medication, 'id' | 'childId' | 'doseHistory'>) => void;
  toggleMedicationActive: (id: string) => void;
  logMedicationDose: (medId: string, notes?: string, givenBy?: string, timestamp?: string) => void;
  deleteMedication: (id: string) => void;

  // Growth
  growthRecords: GrowthRecord[];
  addGrowthRecord: (record: Omit<GrowthRecord, 'id' | 'childId'>) => void;
  deleteGrowthRecord: (id: string) => void;

  // Teeth
  teethRecords: ChildToothRecord[];
  toggleToothErupted: (toothId: ToothPosition, eruptedDate?: string, notes?: string) => void;

  // Doctor Visits
  doctorVisits: DoctorVisit[];
  addDoctorVisit: (visit: Omit<DoctorVisit, 'id' | 'childId'>) => void;
  deleteDoctorVisit: (id: string) => void;

  // Symptoms
  symptomLogs: SymptomLog[];
  addSymptomLog: (log: Omit<SymptomLog, 'id' | 'childId'>) => void;
  toggleSymptomResolved: (id: string) => void;

  // Reset & Refresh
  resetToSampleData: () => Promise<void>;
  clearUserData: () => void;
  reloadUserData: () => Promise<void>;
}

/**
 * Custom hook to manage user-scoped pediatric health data.
 * Guarantees that each authenticated user accesses only their personal clinical SQLite vault.
 */
export function useUserData(
  currentUser: UserIdentifiable | null,
  isLoadingAuth: boolean = false
): UseUserDataReturn {
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [childrenList, setChildrenList] = useState<Child[]>([]);
  const [activeChildId, setActiveChildIdState] = useState<string>('');

  const [milestonesByChild, setMilestonesByChild] = useState<Record<string, ChildMilestoneRecord[]>>({});
  const [vaccinesByChild, setVaccinesByChild] = useState<Record<string, ChildVaccineRecord[]>>({});
  const [medicationsList, setMedicationsList] = useState<Medication[]>([]);
  const [growthList, setGrowthList] = useState<GrowthRecord[]>([]);
  const [teethByChild, setTeethByChild] = useState<Record<string, ChildToothRecord[]>>({});
  const [visitsList, setVisitsList] = useState<DoctorVisit[]>([]);
  const [symptomsList, setSymptomsList] = useState<SymptomLog[]>([]);

  const clearUserData = useCallback(() => {
    setActiveDatabaseUser(null);
    setChildrenList([]);
    setActiveChildIdState('');
    setMilestonesByChild({});
    setVaccinesByChild({});
    setMedicationsList([]);
    setGrowthList([]);
    setTeethByChild({});
    setVisitsList([]);
    setSymptomsList([]);
    setIsLoadingData(false);
  }, []);

  const safePersist = useCallback(
    (fn: (client: any) => Promise<any>) => {
      getSyncClient(currentUser?.id)
        .then(fn)
        .catch((err) => {
          console.warn('Database persistence skipped (running in-memory):', err?.message || err);
        });
    },
    [currentUser]
  );

  const loadVaultForUser = useCallback(
    async (user: UserIdentifiable | null) => {
      if (!user) {
        clearUserData();
        return;
      }

      setIsLoadingData(true);
      setActiveDatabaseUser(user.id);

      try {
        const client = await getSyncClient(user.id);

        // If Demo account, initialize with sample dataset on first launch
        if (user.provider === 'demo') {
          const existing = await loadAppDataFromDb(client);
          if (!existing || existing.childrenList.length === 0) {
            await seedInitialDb(client);
          }
        }

        const loaded = await loadAppDataFromDb(client);

        if (loaded && loaded.childrenList.length > 0) {
          setChildrenList(loaded.childrenList);
          setMilestonesByChild(loaded.milestonesByChild);
          setVaccinesByChild(loaded.vaccinesByChild);
          setMedicationsList(loaded.medicationsList);
          setGrowthList(loaded.growthList);
          setTeethByChild(loaded.teethByChild);
          setVisitsList(loaded.visitsList);
          setSymptomsList(loaded.symptomsList);

          const storedActiveId = await getStoredActiveChildId(user.id);
          if (storedActiveId && loaded.childrenList.some((c) => c.id === storedActiveId)) {
            setActiveChildIdState(storedActiveId);
          } else {
            setActiveChildIdState(loaded.childrenList[0].id);
          }
        } else {
          // Fresh user account with no child profiles yet
          setChildrenList([]);
          setActiveChildIdState('');
          setMilestonesByChild({});
          setVaccinesByChild({});
          setMedicationsList([]);
          setGrowthList([]);
          setTeethByChild({});
          setVisitsList([]);
          setSymptomsList([]);
        }
      } catch (err) {
        console.warn('User vault database unavailable (continuing in-memory):', err);
      } finally {
        setIsLoadingData(false);
      }
    },
    [clearUserData]
  );

  // Synchronize when the authenticated user or auth loading state resolves
  useEffect(() => {
    let isMounted = true;

    if (!isLoadingAuth) {
      // Defer state update to next microtask tick to avoid cascading render warnings
      Promise.resolve().then(() => {
        if (!isMounted) return;
        return loadVaultForUser(currentUser);
      });
    }

    return () => {
      isMounted = false;
    };
  }, [currentUser, isLoadingAuth, loadVaultForUser]);

  const reloadUserData = useCallback(async () => {
    await loadVaultForUser(currentUser);
  }, [currentUser, loadVaultForUser]);

  const activeChild = useMemo(() => {
    if (!childrenList || childrenList.length === 0) return null;
    return childrenList.find((c) => c.id === activeChildId) || childrenList[0] || null;
  }, [childrenList, activeChildId]);

  const setActiveChildId = useCallback(
    (id: string) => {
      setActiveChildIdState(id);
      if (id) {
        setStoredActiveChildId(id, currentUser?.id);
      }
    },
    [currentUser]
  );

  // ----------------- Children -----------------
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

  // ----------------- Milestones -----------------
  const milestoneRecords = useMemo(() => {
    if (!activeChild) return [];
    return milestonesByChild[activeChild.id] || [];
  }, [activeChild, milestonesByChild]);

  const setMilestoneStatus = useCallback(
    (milestoneId: string, status: MilestoneStatus, notes?: string, achievedDate?: string) => {
      if (!activeChild) return;
      const childId = activeChild.id;
      const effectiveAchievedDate = status === 'achieved' ? achievedDate || new Date().toISOString() : undefined;

      const record: ChildMilestoneRecord = {
        milestoneId,
        status,
        notes,
        achievedDate: effectiveAchievedDate,
      };

      setMilestonesByChild((prev) => {
        const currentList = prev[childId] || [];
        const existingIdx = currentList.findIndex((r) => r.milestoneId === milestoneId);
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
    [activeChild, safePersist]
  );

  // ----------------- Vaccines -----------------
  const vaccineRecords = useMemo(() => {
    if (!activeChild) return [];
    return vaccinesByChild[activeChild.id] || [];
  }, [activeChild, vaccinesByChild]);

  const setVaccineStatus = useCallback(
    (
      vaccineId: string,
      status: VaccineStatus,
      details?: { administeredDate?: string; clinic?: string; batchLot?: string; notes?: string }
    ) => {
      if (!activeChild) return;
      const childId = activeChild.id;

      const record: ChildVaccineRecord = {
        vaccineId,
        status,
        administeredDate: details?.administeredDate || (status === 'completed' ? new Date().toISOString().split('T')[0] : undefined),
        clinic: details?.clinic,
        batchLot: details?.batchLot,
        notes: details?.notes,
      };

      setVaccinesByChild((prev) => {
        const currentList = prev[childId] || [];
        const existingIdx = currentList.findIndex((r) => r.vaccineId === vaccineId);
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
    [activeChild, safePersist]
  );

  // ----------------- Medications -----------------
  const medications = useMemo(() => {
    if (!activeChild) return [];
    return medicationsList.filter((m) => m.childId === activeChild.id);
  }, [activeChild, medicationsList]);

  const addMedication = useCallback(
    (med: Omit<Medication, 'id' | 'childId' | 'doseHistory'>) => {
      if (!activeChild) return;
      const newMed: Medication = {
        ...med,
        id: uuidv4(),
        childId: activeChild.id,
        doseHistory: [],
      };
      setMedicationsList((prev) => [...prev, newMed]);
      safePersist((client) => persistInsertMedication(client, newMed));
    },
    [activeChild, safePersist]
  );

  const toggleMedicationActive = useCallback(
    (id: string) => {
      setMedicationsList((prev) => {
        const updated = prev.map((m) => (m.id === id ? { ...m, isActive: !m.isActive } : m));
        const target = updated.find((m) => m.id === id);
        if (target) {
          safePersist((client) => persistUpdateMedication(client, id, { isActive: target.isActive }));
        }
        return updated;
      });
    },
    [safePersist]
  );

  const logMedicationDose = useCallback(
    (medId: string, notes?: string, givenBy?: string, timestamp?: string) => {
      const now = timestamp || new Date().toISOString();
      const doseId = uuidv4();

      setMedicationsList((prev) => {
        const updated = prev.map((m) => {
          if (m.id === medId) {
            const newHistory = [{ id: doseId, timestamp: now, notes, givenBy }, ...m.doseHistory];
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
            })
          );
        }

        return updated;
      });
    },
    [safePersist]
  );

  const deleteMedication = useCallback(
    (id: string) => {
      setMedicationsList((prev) => prev.filter((m) => m.id !== id));
      safePersist((client) => persistDeleteMedication(client, id));
    },
    [safePersist]
  );

  // ----------------- Growth -----------------
  const growthRecords = useMemo(() => {
    if (!activeChild) return [];
    return growthList.filter((g) => g.childId === activeChild.id);
  }, [activeChild, growthList]);

  const addGrowthRecord = useCallback(
    (record: Omit<GrowthRecord, 'id' | 'childId'>) => {
      if (!activeChild) return;
      const newRec: GrowthRecord = {
        ...record,
        id: uuidv4(),
        childId: activeChild.id,
      };
      setGrowthList((prev) =>
        [...prev, newRec].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      );
      safePersist((client) => persistInsertGrowth(client, newRec));
    },
    [activeChild, safePersist]
  );

  const deleteGrowthRecord = useCallback(
    (id: string) => {
      setGrowthList((prev) => prev.filter((g) => g.id !== id));
      safePersist((client) => persistDeleteGrowth(client, id));
    },
    [safePersist]
  );

  // ----------------- Teeth -----------------
  const teethRecords = useMemo(() => {
    if (!activeChild) return [];
    return teethByChild[activeChild.id] || [];
  }, [activeChild, teethByChild]);

  const toggleToothErupted = useCallback(
    (toothId: ToothPosition, eruptedDate?: string, notes?: string) => {
      if (!activeChild) return;
      const childId = activeChild.id;

      setTeethByChild((prev) => {
        const currentList = prev[childId] || [];
        const existing = currentList.find((t) => t.toothId === toothId);
        const willBeErupted = !existing?.isErupted;
        const newRecord: ChildToothRecord = {
          toothId,
          isErupted: willBeErupted,
          eruptedDate: willBeErupted ? eruptedDate || new Date().toISOString().split('T')[0] : undefined,
          notes,
        };

        const updated = currentList.filter((t) => t.toothId !== toothId).concat(newRecord);

        safePersist((client) => persistToothRecord(client, childId, newRecord));
        return { ...prev, [childId]: updated };
      });
    },
    [activeChild, safePersist]
  );

  // ----------------- Doctor Visits -----------------
  const doctorVisits = useMemo(() => {
    if (!activeChild) return [];
    return visitsList
      .filter((v) => v.childId === activeChild.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [activeChild, visitsList]);

  const addDoctorVisit = useCallback(
    (visit: Omit<DoctorVisit, 'id' | 'childId'>) => {
      if (!activeChild) return;
      const newVisit: DoctorVisit = {
        ...visit,
        id: uuidv4(),
        childId: activeChild.id,
      };
      setVisitsList((prev) => [newVisit, ...prev]);
      safePersist((client) => persistInsertDoctorVisit(client, newVisit));
    },
    [activeChild, safePersist]
  );

  const deleteDoctorVisit = useCallback(
    (id: string) => {
      setVisitsList((prev) => prev.filter((v) => v.id !== id));
      safePersist((client) => persistDeleteDoctorVisit(client, id));
    },
    [safePersist]
  );

  // ----------------- Symptoms -----------------
  const symptomLogs = useMemo(() => {
    if (!activeChild) return [];
    return symptomsList
      .filter((s) => s.childId === activeChild.id)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [activeChild, symptomsList]);

  const addSymptomLog = useCallback(
    (log: Omit<SymptomLog, 'id' | 'childId'>) => {
      if (!activeChild) return;
      const newLog: SymptomLog = {
        ...log,
        id: uuidv4(),
        childId: activeChild.id,
      };
      setSymptomsList((prev) => [newLog, ...prev]);
      safePersist((client) => persistInsertSymptom(client, newLog));
    },
    [activeChild, safePersist]
  );

  const toggleSymptomResolved = useCallback(
    (id: string) => {
      setSymptomsList((prev) => {
        const updated = prev.map((s) => (s.id === id ? { ...s, resolved: !s.resolved } : s));
        const target = updated.find((s) => s.id === id);
        if (target) {
          safePersist((client) => persistUpdateSymptom(client, id, target.resolved));
        }
        return updated;
      });
    },
    [safePersist]
  );

  // ----------------- Reset -----------------
  const resetToSampleData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const client = await getSyncClient(currentUser?.id);
      await clearAndReseedDb(client);

      setChildrenList([INITIAL_CHILD]);
      setActiveChildIdState(INITIAL_CHILD.id);
      setMilestonesByChild(INITIAL_MILESTONE_RECORDS);
      setVaccinesByChild(INITIAL_VACCINE_RECORDS);
      setMedicationsList(INITIAL_MEDICATIONS);
      setGrowthList(INITIAL_GROWTH_RECORDS);
      setTeethByChild(INITIAL_TEETH_RECORDS);
      setVisitsList(INITIAL_VISITS);
      setSymptomsList(INITIAL_SYMPTOMS);
      await setStoredActiveChildId(INITIAL_CHILD.id, currentUser?.id);
    } catch (err) {
      console.error('Failed to reset to sample data:', err);
    } finally {
      setIsLoadingData(false);
    }
  }, [currentUser]);

  return {
    isLoadingData,
    childrenList,
    activeChild,
    activeChildId,
    setActiveChildId,
    addChild,
    updateChild,
    deleteChild,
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
    resetToSampleData,
    clearUserData,
    reloadUserData,
  };
}
