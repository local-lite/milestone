import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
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
import { getSyncClient } from '../db';
import { computeAge, AgeBreakdown } from '../utils/age';
import { googleAuthClient, type GoogleUser } from '../auth';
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

// Re-export utility functions & types for component consumers
export { computeAge };
export type { AgeBreakdown };

interface AppContextValue {
  isLoading: boolean;
  childrenList: Child[];
  activeChild: Child | null;
  activeAge: AgeBreakdown;
  setActiveChildId: (id: string) => void;
  addChild: (childData: Omit<Child, 'id'>) => Child;
  updateChild: (id: string, updates: Partial<Child>) => void;
  deleteChild: (id: string) => void;

  // Milestones
  milestoneRecords: ChildMilestoneRecord[];
  setMilestoneStatus: (milestoneId: string, status: MilestoneStatus, notes?: string, achievedDate?: string) => void;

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
  logMedicationDose: (medId: string, notes?: string, givenBy?: string) => void;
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

  // Reset
  resetToSampleData: () => Promise<void>;

  // Google Auth
  googleUser: GoogleUser | null;
  isGoogleSignedIn: boolean;
  isGoogleLoading: boolean;
  googleError: Error | null;
  signInWithGoogle: () => Promise<GoogleUser | null>;
  signInAsDemoUser: () => Promise<GoogleUser>;
  signOutGoogle: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [childrenList, setChildrenList] = useState<Child[]>([INITIAL_CHILD]);
  const [activeChildId, setActiveChildIdState] = useState<string>(INITIAL_CHILD.id);

  // Grouped by childId
  const [milestonesByChild, setMilestonesByChild] = useState<Record<string, ChildMilestoneRecord[]>>(
    INITIAL_MILESTONE_RECORDS
  );
  const [vaccinesByChild, setVaccinesByChild] = useState<Record<string, ChildVaccineRecord[]>>(
    INITIAL_VACCINE_RECORDS
  );
  const [medicationsList, setMedicationsList] = useState<Medication[]>(INITIAL_MEDICATIONS);
  const [growthList, setGrowthList] = useState<GrowthRecord[]>(INITIAL_GROWTH_RECORDS);
  const [teethByChild, setTeethByChild] = useState<Record<string, ChildToothRecord[]>>(INITIAL_TEETH_RECORDS);
  const [visitsList, setVisitsList] = useState<DoctorVisit[]>(INITIAL_VISITS);
  const [symptomsList, setSymptomsList] = useState<SymptomLog[]>(INITIAL_SYMPTOMS);

  // Google Auth State
  const [googleUser, setGoogleUser] = useState<GoogleUser | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(true);
  const [googleError, setGoogleError] = useState<Error | null>(null);

  useEffect(() => {
    let isMounted = true;
    googleAuthClient
      .getUser()
      .then((u) => {
        if (isMounted) {
          setGoogleUser(u);
          setIsGoogleLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setGoogleError(err);
          setIsGoogleLoading(false);
        }
      });

    const unsub = googleAuthClient.onAuthStateChange((u) => {
      if (isMounted) setGoogleUser(u);
    });

    return () => {
      isMounted = false;
      unsub();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setIsGoogleLoading(true);
    setGoogleError(null);
    try {
      const u = await googleAuthClient.signIn();
      setGoogleUser(u);
      return u;
    } catch (err: any) {
      setGoogleError(err);
      throw err;
    } finally {
      setIsGoogleLoading(false);
    }
  }, []);

  const signInAsDemoUser = useCallback(async () => {
    setIsGoogleLoading(true);
    setGoogleError(null);
    try {
      const demoUser: GoogleUser = {
        id: 'google-demo-parent-001',
        email: 'sarah.miller@example.com',
        emailVerified: true,
        name: 'Sarah Miller',
        givenName: 'Sarah',
        familyName: 'Miller',
        picture: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
      };
      // Persist in tokenStore so it survives app restarts
      const tokenStore = (googleAuthClient as any).tokenStore;
      if (tokenStore?.setUser) {
        await tokenStore.setUser(demoUser);
        await tokenStore.setTokens?.({
          accessToken: 'demo-local-access-token',
          expiresAt: Date.now() + 86400000 * 30,
        });
      }
      setGoogleUser(demoUser);
      return demoUser;
    } catch (err: any) {
      setGoogleError(err);
      throw err;
    } finally {
      setIsGoogleLoading(false);
    }
  }, []);

  const signOutGoogle = useCallback(async () => {
    setIsGoogleLoading(true);
    try {
      await googleAuthClient.signOut();
      setGoogleUser(null);
    } catch (err: any) {
      setGoogleError(err);
    } finally {
      setIsGoogleLoading(false);
    }
  }, []);

  // Load from local SQLite on mount
  useEffect(() => {
    async function initDatabase() {
      try {
        const client = await getSyncClient();
        const loaded = await loadAppDataFromDb(client);

        if (loaded) {
          setChildrenList(loaded.childrenList);
          setMilestonesByChild(loaded.milestonesByChild);
          setVaccinesByChild(loaded.vaccinesByChild);
          setMedicationsList(loaded.medicationsList);
          setGrowthList(loaded.growthList);
          setTeethByChild(loaded.teethByChild);
          setVisitsList(loaded.visitsList);
          setSymptomsList(loaded.symptomsList);

          const storedActiveId = await getStoredActiveChildId();
          if (storedActiveId && loaded.childrenList.some((c) => c.id === storedActiveId)) {
            setActiveChildIdState(storedActiveId);
          } else {
            setActiveChildIdState(loaded.childrenList[0].id);
          }
        } else {
          // Table empty on first app run -> seed initial records
          await seedInitialDb(client);
        }
      } catch (err) {
        console.error('Failed to initialize local-lite database:', err);
      } finally {
        setIsLoading(false);
      }
    }

    initDatabase();
  }, []);

  const activeChild = useMemo(() => {
    return childrenList.find((c) => c.id === activeChildId) || childrenList[0] || null;
  }, [childrenList, activeChildId]);

  const activeAge = useMemo(() => {
    if (!activeChild) return { years: 0, months: 0, days: 0, totalMonths: 0, totalDays: 0, formatted: '0 days' };
    return computeAge(activeChild.birthDate);
  }, [activeChild]);

  const setActiveChildId = useCallback((id: string) => {
    setActiveChildIdState(id);
    setStoredActiveChildId(id);
  }, []);

  // ----------------- Children -----------------
  const addChild = useCallback(
    (data: Omit<Child, 'id'>) => {
      const newChild: Child = { ...data, id: uuidv4() };
      setChildrenList((prev) => [...prev, newChild]);
      setActiveChildId(newChild.id);
      getSyncClient().then((client) => persistInsertChild(client, newChild));
      return newChild;
    },
    [setActiveChildId]
  );

  const updateChild = useCallback((id: string, updates: Partial<Child>) => {
    setChildrenList((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    getSyncClient().then((client) => persistUpdateChild(client, id, updates));
  }, []);

  const deleteChild = useCallback(
    (id: string) => {
      setChildrenList((prev) => {
        const filtered = prev.filter((c) => c.id !== id);
        if (id === activeChildId && filtered.length > 0) {
          setActiveChildId(filtered[0].id);
        }
        return filtered;
      });
      getSyncClient().then((client) => persistDeleteChild(client, id));
    },
    [activeChildId, setActiveChildId]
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
        const list = prev[childId] ? [...prev[childId]] : [];
        const idx = list.findIndex((m) => m.milestoneId === milestoneId);
        if (idx >= 0) {
          list[idx] = record;
        } else {
          list.push(record);
        }
        return { ...prev, [childId]: list };
      });

      getSyncClient().then((client) => persistMilestoneRecord(client, childId, record));
    },
    [activeChild]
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
        administeredDate: details?.administeredDate,
        clinic: details?.clinic,
        batchLot: details?.batchLot,
        notes: details?.notes,
      };

      setVaccinesByChild((prev) => {
        const list = prev[childId] ? [...prev[childId]] : [];
        const idx = list.findIndex((v) => v.vaccineId === vaccineId);
        if (idx >= 0) {
          list[idx] = { ...list[idx], ...record };
        } else {
          list.push(record);
        }
        return { ...prev, [childId]: list };
      });

      getSyncClient().then((client) => persistVaccineRecord(client, childId, record));
    },
    [activeChild]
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
      setMedicationsList((prev) => [newMed, ...prev]);
      getSyncClient().then((client) => persistInsertMedication(client, newMed));
    },
    [activeChild]
  );

  const toggleMedicationActive = useCallback((id: string) => {
    setMedicationsList((prev) => {
      const updated = prev.map((m) => (m.id === id ? { ...m, isActive: !m.isActive } : m));
      const target = updated.find((m) => m.id === id);
      if (target) {
        getSyncClient().then((client) => persistUpdateMedication(client, id, { isActive: target.isActive }));
      }
      return updated;
    });
  }, []);

  const logMedicationDose = useCallback((medId: string, notes?: string, givenBy?: string) => {
    const newDose = {
      id: uuidv4(),
      medicationId: medId,
      timestamp: new Date().toISOString(),
      notes,
      givenBy,
    };
    setMedicationsList((prev) => {
      const updated = prev.map((m) => {
        if (m.id === medId) {
          const doseHistory = [newDose, ...(m.doseHistory || [])];
          return { ...m, doseHistory };
        }
        return m;
      });
      const target = updated.find((m) => m.id === medId);
      if (target) {
        getSyncClient().then((client) => persistUpdateMedication(client, medId, { doseHistory: target.doseHistory }));
      }
      return updated;
    });
  }, []);

  const deleteMedication = useCallback((id: string) => {
    setMedicationsList((prev) => prev.filter((m) => m.id !== id));
    getSyncClient().then((client) => persistDeleteMedication(client, id));
  }, []);

  // ----------------- Growth -----------------
  const growthRecords = useMemo(() => {
    if (!activeChild) return [];
    return growthList
      .filter((g) => g.childId === activeChild.id)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [activeChild, growthList]);

  const addGrowthRecord = useCallback(
    (record: Omit<GrowthRecord, 'id' | 'childId'>) => {
      if (!activeChild) return;
      const newRecord: GrowthRecord = {
        ...record,
        id: uuidv4(),
        childId: activeChild.id,
      };
      setGrowthList((prev) => [...prev, newRecord]);
      getSyncClient().then((client) => persistInsertGrowth(client, newRecord));
    },
    [activeChild]
  );

  const deleteGrowthRecord = useCallback((id: string) => {
    setGrowthList((prev) => prev.filter((g) => g.id !== id));
    getSyncClient().then((client) => persistDeleteGrowth(client, id));
  }, []);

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
        const list = prev[childId] ? [...prev[childId]] : [];
        const existingIdx = list.findIndex((t) => t.toothId === toothId);
        let updatedRecord: ChildToothRecord;

        if (existingIdx >= 0) {
          const current = list[existingIdx];
          updatedRecord = {
            ...current,
            isErupted: !current.isErupted,
            eruptedDate: !current.isErupted ? eruptedDate || new Date().toISOString() : undefined,
            notes: notes !== undefined ? notes : current.notes,
          };
          list[existingIdx] = updatedRecord;
        } else {
          updatedRecord = {
            toothId,
            isErupted: true,
            eruptedDate: eruptedDate || new Date().toISOString(),
            notes,
          };
          list.push(updatedRecord);
        }

        getSyncClient().then((client) => persistToothRecord(client, childId, updatedRecord));
        return { ...prev, [childId]: list };
      });
    },
    [activeChild]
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
      getSyncClient().then((client) => persistInsertDoctorVisit(client, newVisit));
    },
    [activeChild]
  );

  const deleteDoctorVisit = useCallback((id: string) => {
    setVisitsList((prev) => prev.filter((v) => v.id !== id));
    getSyncClient().then((client) => persistDeleteDoctorVisit(client, id));
  }, []);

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
      getSyncClient().then((client) => persistInsertSymptom(client, newLog));
    },
    [activeChild]
  );

  const toggleSymptomResolved = useCallback((id: string) => {
    setSymptomsList((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, resolved: !s.resolved } : s));
      const target = updated.find((s) => s.id === id);
      if (target) {
        getSyncClient().then((client) => persistUpdateSymptom(client, id, target.resolved));
      }
      return updated;
    });
  }, []);

  // ----------------- Reset -----------------
  const resetToSampleData = useCallback(async () => {
    try {
      const client = await getSyncClient();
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
      await setStoredActiveChildId(INITIAL_CHILD.id);
    } catch (err) {
      console.error('Failed to reset to sample data:', err);
    }
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      isLoading,
      childrenList,
      activeChild,
      activeAge,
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
      googleUser,
      isGoogleSignedIn: Boolean(googleUser),
      isGoogleLoading,
      googleError,
      signInWithGoogle,
      signInAsDemoUser,
      signOutGoogle,
    }),
    [
      isLoading,
      childrenList,
      activeChild,
      activeAge,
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
      googleUser,
      isGoogleLoading,
      googleError,
      signInWithGoogle,
      signInAsDemoUser,
      signOutGoogle,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
