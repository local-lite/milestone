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
import {
  googleAuthClient,
  microsoftAuthClient,
  gitHubAuthClient,
  type GoogleUser,
  type MicrosoftUser,
  type GitHubUser,
} from '../auth';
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

export type AuthProviderType = 'google' | 'microsoft' | 'github' | 'demo';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  picture?: string;
  provider: AuthProviderType;
}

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

  // Reset
  resetToSampleData: () => Promise<void>;

  // Multi-Provider Auth (Google, Microsoft/OneDrive, GitHub, Demo)
  currentUser: AppUser | null;
  isSignedIn: boolean;
  isLoadingAuth: boolean;
  authError: Error | null;
  authProvider: AuthProviderType | null;

  signInWithGoogle: () => Promise<GoogleUser | null>;
  signInWithMicrosoft: () => Promise<MicrosoftUser | null>;
  signInWithOneDrive: () => Promise<MicrosoftUser | null>;
  signInWithGitHub: () => Promise<GitHubUser | null>;
  signInAsDemoUser: () => Promise<AppUser>;
  signOut: () => Promise<void>;

  // Backward-compatibility aliases
  googleUser: GoogleUser | null;
  isGoogleSignedIn: boolean;
  isGoogleLoading: boolean;
  googleError: Error | null;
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

  // Multi-Provider Auth State (Google, Microsoft, GitHub, Demo)
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<Error | null>(null);
  const [googleUser, setGoogleUser] = useState<GoogleUser | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadActiveUser() {
      try {
        // 1. Check Google
        const gUser = await googleAuthClient.getUser();
        if (gUser && isMounted) {
          setGoogleUser(gUser);
          setCurrentUser({
            id: gUser.id,
            name: gUser.name,
            email: gUser.email,
            picture: gUser.picture,
            provider: 'google',
          });
          setIsLoadingAuth(false);
          return;
        }

        // 2. Check Microsoft / OneDrive
        const msUser = await microsoftAuthClient.getUser();
        if (msUser && isMounted) {
          setCurrentUser({
            id: msUser.id,
            name: msUser.name,
            email: msUser.email,
            picture: msUser.picture,
            provider: 'microsoft',
          });
          setIsLoadingAuth(false);
          return;
        }

        // 3. Check GitHub
        const ghUser = await gitHubAuthClient.getUser();
        if (ghUser && isMounted) {
          setCurrentUser({
            id: ghUser.id,
            name: ghUser.name,
            email: ghUser.email,
            picture: ghUser.avatarUrl,
            provider: 'github',
          });
          setIsLoadingAuth(false);
          return;
        }
      } catch (err: any) {
        if (isMounted) setAuthError(err);
      } finally {
        if (isMounted) setIsLoadingAuth(false);
      }
    }

    const authTimeout = setTimeout(() => {
      if (isMounted) setIsLoadingAuth(false);
    }, 1500);

    loadActiveUser().finally(() => {
      clearTimeout(authTimeout);
    });

    // Listen to changes across all providers
    const unsubGoogle = googleAuthClient.onAuthStateChange((u) => {
      if (!isMounted) return;
      setGoogleUser(u);
      if (u) {
        setCurrentUser({
          id: u.id,
          name: u.name,
          email: u.email,
          picture: u.picture,
          provider: 'google',
        });
      } else {
        setCurrentUser((prev) => (prev?.provider === 'google' ? null : prev));
      }
    });

    const unsubMs = microsoftAuthClient.onAuthStateChange((u) => {
      if (!isMounted) return;
      if (u) {
        setCurrentUser({
          id: u.id,
          name: u.name,
          email: u.email,
          picture: u.picture,
          provider: 'microsoft',
        });
      } else {
        setCurrentUser((prev) => (prev?.provider === 'microsoft' ? null : prev));
      }
    });

    const unsubGh = gitHubAuthClient.onAuthStateChange((u) => {
      if (!isMounted) return;
      if (u) {
        setCurrentUser({
          id: u.id,
          name: u.name,
          email: u.email,
          picture: u.avatarUrl,
          provider: 'github',
        });
      } else {
        setCurrentUser((prev) => (prev?.provider === 'github' ? null : prev));
      }
    });

    return () => {
      isMounted = false;
      unsubGoogle();
      unsubMs();
      unsubGh();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setIsLoadingAuth(true);
    setAuthError(null);
    try {
      const u = await googleAuthClient.signIn();
      if (u) {
        setGoogleUser(u);
        setCurrentUser({
          id: u.id,
          name: u.name,
          email: u.email,
          picture: u.picture,
          provider: 'google',
        });
      }
      return u;
    } catch (err: any) {
      setAuthError(err);
      throw err;
    } finally {
      setIsLoadingAuth(false);
    }
  }, []);

  const signInWithMicrosoft = useCallback(async () => {
    setIsLoadingAuth(true);
    setAuthError(null);
    try {
      const u = await microsoftAuthClient.signIn();
      if (u) {
        setCurrentUser({
          id: u.id,
          name: u.name,
          email: u.email,
          picture: u.picture,
          provider: 'microsoft',
        });
      }
      return u;
    } catch (err: any) {
      setAuthError(err);
      throw err;
    } finally {
      setIsLoadingAuth(false);
    }
  }, []);

  const signInWithOneDrive = signInWithMicrosoft;

  const signInWithGitHub = useCallback(async () => {
    setIsLoadingAuth(true);
    setAuthError(null);
    try {
      const u = await gitHubAuthClient.signIn();
      if (u) {
        setCurrentUser({
          id: u.id,
          name: u.name,
          email: u.email,
          picture: u.avatarUrl,
          provider: 'github',
        });
      }
      return u;
    } catch (err: any) {
      setAuthError(err);
      throw err;
    } finally {
      setIsLoadingAuth(false);
    }
  }, []);

  const signInAsDemoUser = useCallback(async () => {
    setIsLoadingAuth(true);
    setAuthError(null);
    try {
      const demoUser: AppUser = {
        id: 'demo-parent-001',
        email: 'sarah.miller@example.com',
        name: 'Sarah Miller',
        picture: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
        provider: 'demo',
      };
      const gDemo: GoogleUser = {
        id: demoUser.id,
        email: demoUser.email,
        emailVerified: true,
        name: demoUser.name,
        givenName: 'Sarah',
        familyName: 'Miller',
        picture: demoUser.picture,
      };
      setGoogleUser(gDemo);
      setCurrentUser(demoUser);

      // Persist in tokenStore so it survives app restarts
      const tokenStore = (googleAuthClient as any).tokenStore;
      if (tokenStore?.setUser) {
        await tokenStore.setUser(gDemo);
        await tokenStore.setTokens?.({
          accessToken: 'demo-local-access-token',
          expiresAt: Date.now() + 86400000 * 30,
        });
      }
      return demoUser;
    } catch (err: any) {
      setAuthError(err);
      throw err;
    } finally {
      setIsLoadingAuth(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setIsLoadingAuth(true);
    try {
      await Promise.allSettled([
        googleAuthClient.signOut(),
        microsoftAuthClient.signOut(),
        gitHubAuthClient.signOut(),
      ]);
      setGoogleUser(null);
      setCurrentUser(null);
    } catch (err: any) {
      setAuthError(err);
    } finally {
      setIsLoadingAuth(false);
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
        console.warn('Local database unavailable (continuing in-memory):', err);
      } finally {
        setIsLoading(false);
      }
    }

    initDatabase();
  }, []);

  const safePersist = useCallback((fn: (client: any) => Promise<any>) => {
    getSyncClient()
      .then(fn)
      .catch((err) => {
        console.warn('Database persistence skipped (running in-memory):', err?.message || err);
      });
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
      safePersist((client) => persistInsertChild(client, newChild));
      return newChild;
    },
    [setActiveChildId, safePersist]
  );

  const updateChild = useCallback((id: string, updates: Partial<Child>) => {
    setChildrenList((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    safePersist((client) => persistUpdateChild(client, id, updates));
  }, [safePersist]);

  const deleteChild = useCallback(
    (id: string) => {
      setChildrenList((prev) => {
        const filtered = prev.filter((c) => c.id !== id);
        if (id === activeChildId && filtered.length > 0) {
          setActiveChildId(filtered[0].id);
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
        const list = prev[childId] ? [...prev[childId]] : [];
        const idx = list.findIndex((m) => m.milestoneId === milestoneId);
        if (idx >= 0) {
          list[idx] = record;
        } else {
          list.push(record);
        }
        return { ...prev, [childId]: list };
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
      setMedicationsList((prev) => [newMed, ...prev]);
      safePersist((client) => persistInsertMedication(client, newMed));
    },
    [activeChild, safePersist]
  );

  const toggleMedicationActive = useCallback((id: string) => {
    setMedicationsList((prev) => {
      const updated = prev.map((m) => (m.id === id ? { ...m, isActive: !m.isActive } : m));
      const target = updated.find((m) => m.id === id);
      if (target) {
        safePersist((client) => persistUpdateMedication(client, id, { isActive: target.isActive }));
      }
      return updated;
    });
  }, [safePersist]);

  const logMedicationDose = useCallback(
    (medId: string, notes?: string, givenBy?: string, timestamp?: string) => {
      const newDose = {
        id: uuidv4(),
        medicationId: medId,
        timestamp: timestamp || new Date().toISOString(),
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
        safePersist((client) => persistUpdateMedication(client, medId, { doseHistory: target.doseHistory }));
      }
      return updated;
    });
  }, [safePersist]);

  const deleteMedication = useCallback((id: string) => {
    setMedicationsList((prev) => prev.filter((m) => m.id !== id));
    safePersist((client) => persistDeleteMedication(client, id));
  }, [safePersist]);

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
      safePersist((client) => persistInsertGrowth(client, newRecord));
    },
    [activeChild, safePersist]
  );

  const deleteGrowthRecord = useCallback((id: string) => {
    setGrowthList((prev) => prev.filter((g) => g.id !== id));
    safePersist((client) => persistDeleteGrowth(client, id));
  }, [safePersist]);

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

        safePersist((client) => persistToothRecord(client, childId, updatedRecord));
        return { ...prev, [childId]: list };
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

  const deleteDoctorVisit = useCallback((id: string) => {
    setVisitsList((prev) => prev.filter((v) => v.id !== id));
    safePersist((client) => persistDeleteDoctorVisit(client, id));
  }, [safePersist]);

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

  const toggleSymptomResolved = useCallback((id: string) => {
    setSymptomsList((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, resolved: !s.resolved } : s));
      const target = updated.find((s) => s.id === id);
      if (target) {
        safePersist((client) => persistUpdateSymptom(client, id, target.resolved));
      }
      return updated;
    });
  }, [safePersist]);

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
      currentUser,
      isSignedIn: Boolean(currentUser),
      isLoadingAuth,
      authError,
      authProvider: currentUser?.provider ?? null,
      signInWithGoogle,
      signInWithMicrosoft,
      signInWithOneDrive,
      signInWithGitHub,
      signInAsDemoUser,
      signOut,
      // Backward compatibility aliases
      googleUser: googleUser || (currentUser ? {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        picture: currentUser.picture,
        emailVerified: true
      } : null),
      isGoogleSignedIn: Boolean(currentUser),
      isGoogleLoading: isLoadingAuth,
      googleError: authError,
      signOutGoogle: signOut,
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
      currentUser,
      googleUser,
      isLoadingAuth,
      authError,
      signInWithGoogle,
      signInWithMicrosoft,
      signInWithOneDrive,
      signInWithGitHub,
      signInAsDemoUser,
      signOut,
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
