import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from 'expo-sqlite/kv-store';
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
import { LocalFirstClient } from 'local-lite/core';

const STORAGE_KEYS = {
  ACTIVE_CHILD_ID: '@kinder_active_child_id_v1',
};

interface AgeBreakdown {
  years: number;
  months: number;
  days: number;
  totalMonths: number;
  totalDays: number;
  formatted: string;
}

export function computeAge(birthDateStr: string): AgeBreakdown {
  const birth = new Date(birthDateStr);
  const now = new Date();
  
  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  let days = now.getDate() - birth.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    days += prevMonthDays;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const diffMs = now.getTime() - birth.getTime();
  const totalDays = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  const totalMonths = Math.max(0, years * 12 + months);

  let formatted = '';
  if (years > 0) {
    formatted = `${years} yr ${months} mo old`;
  } else if (months > 0) {
    formatted = `${months} months ${days} d old`;
  } else {
    formatted = `${days} days old`;
  }

  return { years, months, days, totalMonths, totalDays, formatted };
}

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
}

const AppContext = createContext<AppContextValue | null>(null);

// Helper to populate initial database records
async function seedInitialDb(client: LocalFirstClient) {
  try {
    // Insert initial child
    await client.insert('children', {
      ...INITIAL_CHILD,
      allergies: JSON.stringify(INITIAL_CHILD.allergies || []),
    });

    // Insert milestones
    const childId = INITIAL_CHILD.id;
    const initialMilestones = INITIAL_MILESTONE_RECORDS[childId] || [];
    for (const m of initialMilestones) {
      await client.insert('milestones', {
        id: `${childId}_${m.milestoneId}`,
        childId,
        milestoneId: m.milestoneId,
        status: m.status,
        achievedDate: m.achievedDate,
        notes: m.notes,
      });
    }

    // Insert vaccines
    const initialVaccines = INITIAL_VACCINE_RECORDS[childId] || [];
    for (const v of initialVaccines) {
      await client.insert('vaccines', {
        id: `${childId}_${v.vaccineId}`,
        childId,
        vaccineId: v.vaccineId,
        status: v.status,
        administeredDate: v.administeredDate,
        clinic: v.clinic,
        batchLot: v.batchLot,
        notes: v.notes,
      });
    }

    // Insert medications
    for (const med of INITIAL_MEDICATIONS) {
      await client.insert('medications', {
        ...med,
        doseHistory: JSON.stringify(med.doseHistory || []),
      });
    }

    // Insert growth
    for (const g of INITIAL_GROWTH_RECORDS) {
      await client.insert('growth', g);
    }

    // Insert teeth
    const initialTeeth = INITIAL_TEETH_RECORDS[childId] || [];
    for (const t of initialTeeth) {
      await client.insert('teeth', {
        id: `${childId}_${t.toothId}`,
        childId,
        toothId: t.toothId,
        isErupted: t.isErupted ? 1 : 0,
        eruptedDate: t.eruptedDate,
        notes: t.notes,
      });
    }

    // Insert visits
    for (const v of INITIAL_VISITS) {
      await client.insert('visits', v);
    }

    // Insert symptoms
    for (const s of INITIAL_SYMPTOMS) {
      await client.insert('symptoms', {
        ...s,
        resolved: s.resolved ? 1 : 0,
      });
    }

    // State is already defaulted to INITIAL data
  } catch (err) {
    console.error('Failed to seed SQLite:', err);
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [childrenList, setChildrenList] = useState<Child[]>([INITIAL_CHILD]);
  const [activeChildId, setActiveChildIdState] = useState<string>(INITIAL_CHILD.id);

  // Grouped by childId
  const [milestonesByChild, setMilestonesByChild] = useState<Record<string, ChildMilestoneRecord[]>>(INITIAL_MILESTONE_RECORDS);
  const [vaccinesByChild, setVaccinesByChild] = useState<Record<string, ChildVaccineRecord[]>>(INITIAL_VACCINE_RECORDS);
  const [medicationsList, setMedicationsList] = useState<Medication[]>(INITIAL_MEDICATIONS);
  const [growthList, setGrowthList] = useState<GrowthRecord[]>(INITIAL_GROWTH_RECORDS);
  const [teethByChild, setTeethByChild] = useState<Record<string, ChildToothRecord[]>>(INITIAL_TEETH_RECORDS);
  const [visitsList, setVisitsList] = useState<DoctorVisit[]>(INITIAL_VISITS);
  const [symptomsList, setSymptomsList] = useState<SymptomLog[]>(INITIAL_SYMPTOMS);

  // Load from local-lite with expo-sqlite on mount
  useEffect(() => {
    async function initDatabase() {
      try {
        const client = await getSyncClient();

        // 1. Check if children table has records
        const existingChildren = await client.findMany<Child>('children');

        if (existingChildren && existingChildren.length > 0) {
          // Normalize allergies from JSON if needed
          const normalizedChildren = existingChildren.map((c: any) => ({
            ...c,
            allergies: Array.isArray(c.allergies)
              ? c.allergies
              : typeof c.allergies === 'string'
              ? JSON.parse(c.allergies || '[]')
              : undefined,
          }));
          setChildrenList(normalizedChildren);

          // Restore last active child ID
          const storedActiveId = await AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_CHILD_ID);
          if (storedActiveId && normalizedChildren.some((c) => c.id === storedActiveId)) {
            setActiveChildIdState(storedActiveId);
          } else {
            setActiveChildIdState(normalizedChildren[0].id);
          }

          // 2. Load milestones
          const dbMilestones = await client.findMany('milestones');
          const milestoneMap: Record<string, ChildMilestoneRecord[]> = {};
          dbMilestones.forEach((m: any) => {
            if (!milestoneMap[m.childId]) milestoneMap[m.childId] = [];
            milestoneMap[m.childId].push({
              milestoneId: m.milestoneId,
              status: m.status,
              achievedDate: m.achievedDate,
              notes: m.notes,
            });
          });
          setMilestonesByChild(milestoneMap);

          // 3. Load vaccines
          const dbVaccines = await client.findMany('vaccines');
          const vaccineMap: Record<string, ChildVaccineRecord[]> = {};
          dbVaccines.forEach((v: any) => {
            if (!vaccineMap[v.childId]) vaccineMap[v.childId] = [];
            vaccineMap[v.childId].push({
              vaccineId: v.vaccineId,
              status: v.status,
              administeredDate: v.administeredDate,
              administeredBy: v.administeredBy,
              clinic: v.clinic,
              batchLot: v.batchLot,
              notes: v.notes,
            });
          });
          setVaccinesByChild(vaccineMap);

          // 4. Load medications
          const dbMeds = await client.findMany('medications');
          const normalizedMeds: Medication[] = dbMeds.map((m: any) => ({
            ...m,
            isActive: Boolean(m.isActive),
            doseHistory: Array.isArray(m.doseHistory)
              ? m.doseHistory
              : typeof m.doseHistory === 'string'
              ? JSON.parse(m.doseHistory || '[]')
              : [],
          }));
          setMedicationsList(normalizedMeds);

          // 5. Load growth
          const dbGrowth = await client.findMany<GrowthRecord>('growth');
          setGrowthList(dbGrowth);

          // 6. Load teeth
          const dbTeeth = await client.findMany('teeth');
          const teethMap: Record<string, ChildToothRecord[]> = {};
          dbTeeth.forEach((t: any) => {
            if (!teethMap[t.childId]) teethMap[t.childId] = [];
            teethMap[t.childId].push({
              toothId: t.toothId,
              isErupted: Boolean(t.isErupted),
              eruptedDate: t.eruptedDate,
              notes: t.notes,
            });
          });
          setTeethByChild(teethMap);

          // 7. Load visits
          const dbVisits = await client.findMany<DoctorVisit>('visits');
          setVisitsList(dbVisits);

          // 8. Load symptoms
          const dbSymptoms = await client.findMany('symptoms');
          const normalizedSymptoms: SymptomLog[] = dbSymptoms.map((s: any) => ({
            ...s,
            resolved: Boolean(s.resolved),
          }));
          setSymptomsList(normalizedSymptoms);
        } else {
          // Table is empty -> Seed initial records into SQLite via local-lite
          await seedInitialDb(client);
        }
      } catch (err) {
        console.error('Failed to initialize local-lite with SQLite:', err);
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
    AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_CHILD_ID, id);
  }, []);

  const addChild = useCallback((data: Omit<Child, 'id'>) => {
    const newChild: Child = {
      ...data,
      id: uuidv4(),
    };
    setChildrenList((prev) => [...prev, newChild]);
    setActiveChildId(newChild.id);

    // Persist to SQLite
    getSyncClient().then((client) => {
      client.insert('children', {
        ...newChild,
        allergies: JSON.stringify(newChild.allergies || []),
      });
    });

    return newChild;
  }, [setActiveChildId]);

  const updateChild = useCallback((id: string, updates: Partial<Child>) => {
    setChildrenList((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));

    // Persist to SQLite
    getSyncClient().then((client) => {
      const payload: any = { ...updates };
      if (updates.allergies) {
        payload.allergies = JSON.stringify(updates.allergies);
      }
      client.update('children', id, payload);
    });
  }, []);

  const deleteChild = useCallback((id: string) => {
    setChildrenList((prev) => prev.filter((c) => c.id !== id));

    // Persist to SQLite
    getSyncClient().then((client) => {
      client.delete('children', id);
    });
  }, []);

  // Active Child records
  const milestoneRecords = useMemo(() => {
    if (!activeChild) return [];
    return milestonesByChild[activeChild.id] || [];
  }, [activeChild, milestonesByChild]);

  const setMilestoneStatus = useCallback((
    milestoneId: string,
    status: MilestoneStatus,
    notes?: string,
    achievedDate?: string
  ) => {
    if (!activeChild) return;
    const childId = activeChild.id;

    setMilestonesByChild((prev) => {
      const childList = prev[childId] || [];
      const existingIdx = childList.findIndex((m) => m.milestoneId === milestoneId);
      let updatedChildList: ChildMilestoneRecord[];

      if (existingIdx >= 0) {
        updatedChildList = childList.map((item, idx) =>
          idx === existingIdx
            ? {
                ...item,
                status,
                notes: notes !== undefined ? notes : item.notes,
                achievedDate: status === 'achieved' ? (achievedDate || item.achievedDate || new Date().toISOString().split('T')[0]) : undefined,
              }
            : item
        );
      } else {
        updatedChildList = [
          ...childList,
          {
            milestoneId,
            status,
            notes,
            achievedDate: status === 'achieved' ? (achievedDate || new Date().toISOString().split('T')[0]) : undefined,
          },
        ];
      }

      return { ...prev, [childId]: updatedChildList };
    });

    // Persist to SQLite via local-lite
    getSyncClient().then(async (client) => {
      const recordId = `${childId}_${milestoneId}`;
      const payload = {
        id: recordId,
        childId,
        milestoneId,
        status,
        notes: notes || null,
        achievedDate: status === 'achieved' ? (achievedDate || new Date().toISOString().split('T')[0]) : null,
      };
      const existing = await client.findById('milestones', recordId);
      if (existing) {
        await client.update('milestones', recordId, payload);
      } else {
        await client.insert('milestones', payload);
      }
    });
  }, [activeChild]);

  // Vaccines
  const vaccineRecords = useMemo(() => {
    if (!activeChild) return [];
    return vaccinesByChild[activeChild.id] || [];
  }, [activeChild, vaccinesByChild]);

  const setVaccineStatus = useCallback((
    vaccineId: string,
    status: VaccineStatus,
    details?: { administeredDate?: string; clinic?: string; batchLot?: string; notes?: string }
  ) => {
    if (!activeChild) return;
    const childId = activeChild.id;

    setVaccinesByChild((prev) => {
      const childList = prev[childId] || [];
      const existingIdx = childList.findIndex((v) => v.vaccineId === vaccineId);
      let updatedChildList: ChildVaccineRecord[];

      if (existingIdx >= 0) {
        updatedChildList = childList.map((item, idx) =>
          idx === existingIdx
            ? {
                ...item,
                status,
                ...details,
                administeredDate: status === 'completed' ? (details?.administeredDate || item.administeredDate || new Date().toISOString().split('T')[0]) : undefined,
              }
            : item
        );
      } else {
        updatedChildList = [
          ...childList,
          {
            vaccineId,
            status,
            ...details,
            administeredDate: status === 'completed' ? (details?.administeredDate || new Date().toISOString().split('T')[0]) : undefined,
          },
        ];
      }

      return { ...prev, [childId]: updatedChildList };
    });

    // Persist to SQLite via local-lite
    getSyncClient().then(async (client) => {
      const recordId = `${childId}_${vaccineId}`;
      const payload = {
        id: recordId,
        childId,
        vaccineId,
        status,
        ...details,
        administeredDate: status === 'completed' ? (details?.administeredDate || new Date().toISOString().split('T')[0]) : null,
      };
      const existing = await client.findById('vaccines', recordId);
      if (existing) {
        await client.update('vaccines', recordId, payload);
      } else {
        await client.insert('vaccines', payload);
      }
    });
  }, [activeChild]);

  // Medications
  const medications = useMemo(() => {
    if (!activeChild) return [];
    return medicationsList.filter((m) => m.childId === activeChild.id);
  }, [activeChild, medicationsList]);

  const addMedication = useCallback((med: Omit<Medication, 'id' | 'childId' | 'doseHistory'>) => {
    if (!activeChild) return;
    const newMed: Medication = {
      ...med,
      id: uuidv4(),
      childId: activeChild.id,
      doseHistory: [],
    };
    setMedicationsList((prev) => [newMed, ...prev]);

    // Persist to SQLite
    getSyncClient().then((client) => {
      client.insert('medications', {
        ...newMed,
        isActive: newMed.isActive ? 1 : 0,
        doseHistory: JSON.stringify([]),
      });
    });
  }, [activeChild]);

  const toggleMedicationActive = useCallback((id: string) => {
    setMedicationsList((prev) => {
      const updated = prev.map((m) => (m.id === id ? { ...m, isActive: !m.isActive } : m));
      const target = updated.find((m) => m.id === id);
      if (target) {
        getSyncClient().then((client) => {
          client.update('medications', id, { isActive: target.isActive ? 1 : 0 });
        });
      }
      return updated;
    });
  }, []);

  const logMedicationDose = useCallback((medId: string, notes?: string, givenBy?: string) => {
    const timestamp = new Date().toISOString();
    setMedicationsList((prev) => {
      const updated = prev.map((m) => {
        if (m.id === medId) {
          const doseHistory = [
            {
              id: uuidv4(),
              timestamp,
              givenBy: givenBy || 'Caregiver',
              notes,
            },
            ...(m.doseHistory || []),
          ];
          const newMedState = {
            ...m,
            lastDoseTime: timestamp,
            doseHistory,
          };

          // Persist to SQLite
          getSyncClient().then((client) => {
            client.update('medications', medId, {
              lastDoseTime: timestamp,
              doseHistory: JSON.stringify(doseHistory),
            });
          });

          return newMedState;
        }
        return m;
      });
      return updated;
    });
  }, []);

  const deleteMedication = useCallback((id: string) => {
    setMedicationsList((prev) => prev.filter((m) => m.id !== id));
    getSyncClient().then((client) => {
      client.delete('medications', id);
    });
  }, []);

  // Growth
  const growthRecords = useMemo(() => {
    if (!activeChild) return [];
    return growthList
      .filter((g) => g.childId === activeChild.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [activeChild, growthList]);

  const addGrowthRecord = useCallback((record: Omit<GrowthRecord, 'id' | 'childId'>) => {
    if (!activeChild) return;
    const newRecord: GrowthRecord = {
      ...record,
      id: uuidv4(),
      childId: activeChild.id,
    };
    setGrowthList((prev) => [newRecord, ...prev]);

    getSyncClient().then((client) => {
      client.insert('growth', newRecord);
    });
  }, [activeChild]);

  const deleteGrowthRecord = useCallback((id: string) => {
    setGrowthList((prev) => prev.filter((g) => g.id !== id));
    getSyncClient().then((client) => {
      client.delete('growth', id);
    });
  }, []);

  // Teeth
  const teethRecords = useMemo(() => {
    if (!activeChild) return [];
    return teethByChild[activeChild.id] || [];
  }, [activeChild, teethByChild]);

  const toggleToothErupted = useCallback((toothId: ToothPosition, eruptedDate?: string, notes?: string) => {
    if (!activeChild) return;
    const childId = activeChild.id;

    setTeethByChild((prev) => {
      const childList = prev[childId] || [];
      const existing = childList.find((t) => t.toothId === toothId);
      let updatedChildList: ChildToothRecord[];

      if (existing) {
        updatedChildList = childList.map((t) =>
          t.toothId === toothId
            ? {
                ...t,
                isErupted: !t.isErupted,
                eruptedDate: !t.isErupted ? (eruptedDate || new Date().toISOString().split('T')[0]) : undefined,
                notes: notes !== undefined ? notes : t.notes,
              }
            : t
        );
      } else {
        updatedChildList = [
          ...childList,
          {
            toothId,
            isErupted: true,
            eruptedDate: eruptedDate || new Date().toISOString().split('T')[0],
            notes,
          },
        ];
      }

      return { ...prev, [childId]: updatedChildList };
    });

    getSyncClient().then(async (client) => {
      const recordId = `${childId}_${toothId}`;
      const existing = await client.findById('teeth', recordId);
      const isErupted = existing ? !existing.isErupted : 1;
      const payload = {
        id: recordId,
        childId,
        toothId,
        isErupted: isErupted ? 1 : 0,
        eruptedDate: isErupted ? (eruptedDate || new Date().toISOString().split('T')[0]) : null,
        notes: notes || null,
      };
      if (existing) {
        await client.update('teeth', recordId, payload);
      } else {
        await client.insert('teeth', payload);
      }
    });
  }, [activeChild]);

  // Visits
  const doctorVisits = useMemo(() => {
    if (!activeChild) return [];
    return visitsList
      .filter((v) => v.childId === activeChild.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [activeChild, visitsList]);

  const addDoctorVisit = useCallback((visit: Omit<DoctorVisit, 'id' | 'childId'>) => {
    if (!activeChild) return;
    const newVisit: DoctorVisit = {
      ...visit,
      id: uuidv4(),
      childId: activeChild.id,
    };
    setVisitsList((prev) => [newVisit, ...prev]);

    getSyncClient().then((client) => {
      client.insert('visits', newVisit);
    });
  }, [activeChild]);

  const deleteDoctorVisit = useCallback((id: string) => {
    setVisitsList((prev) => prev.filter((v) => v.id !== id));
    getSyncClient().then((client) => {
      client.delete('visits', id);
    });
  }, []);

  // Symptoms
  const symptomLogs = useMemo(() => {
    if (!activeChild) return [];
    return symptomsList
      .filter((s) => s.childId === activeChild.id)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [activeChild, symptomsList]);

  const addSymptomLog = useCallback((log: Omit<SymptomLog, 'id' | 'childId'>) => {
    if (!activeChild) return;
    const newLog: SymptomLog = {
      ...log,
      id: uuidv4(),
      childId: activeChild.id,
    };
    setSymptomsList((prev) => [newLog, ...prev]);

    getSyncClient().then((client) => {
      client.insert('symptoms', {
        ...newLog,
        resolved: newLog.resolved ? 1 : 0,
      });
    });
  }, [activeChild]);

  const toggleSymptomResolved = useCallback((id: string) => {
    setSymptomsList((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, resolved: !s.resolved } : s));
      const target = updated.find((s) => s.id === id);
      if (target) {
        getSyncClient().then((client) => {
          client.update('symptoms', id, { resolved: target.resolved ? 1 : 0 });
        });
      }
      return updated;
    });
  }, []);

  const resetToSampleData = useCallback(async () => {
    try {
      const client = await getSyncClient();

      // Clear all SQLite tables
      const tables = ['children', 'milestones', 'vaccines', 'medications', 'growth', 'teeth', 'visits', 'symptoms'];
      for (const t of tables) {
        await client.query(`DELETE FROM ${t};`);
      }

      // Re-seed SQLite
      await seedInitialDb(client);

      // Reset state
      setChildrenList([INITIAL_CHILD]);
      setActiveChildIdState(INITIAL_CHILD.id);
      setMilestonesByChild(INITIAL_MILESTONE_RECORDS);
      setVaccinesByChild(INITIAL_VACCINE_RECORDS);
      setMedicationsList(INITIAL_MEDICATIONS);
      setGrowthList(INITIAL_GROWTH_RECORDS);
      setTeethByChild(INITIAL_TEETH_RECORDS);
      setVisitsList(INITIAL_VISITS);
      setSymptomsList(INITIAL_SYMPTOMS);
      await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_CHILD_ID, INITIAL_CHILD.id);
    } catch (err) {
      console.error('Failed to reset sample data:', err);
    }
  }, []);

  const value = {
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
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
