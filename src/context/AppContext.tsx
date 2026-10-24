import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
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

const STORAGE_KEYS = {
  CHILDREN: '@kinder_children_v1',
  ACTIVE_CHILD_ID: '@kinder_active_child_id_v1',
  MILESTONES: '@kinder_milestones_v1',
  VACCINES: '@kinder_vaccines_v1',
  MEDICATIONS: '@kinder_medications_v1',
  GROWTH: '@kinder_growth_v1',
  TEETH: '@kinder_teeth_v1',
  VISITS: '@kinder_visits_v1',
  SYMPTOMS: '@kinder_symptoms_v1',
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

  // Load from AsyncStorage on mount
  useEffect(() => {
    async function loadData() {
      try {
        const storedChildren = await AsyncStorage.getItem(STORAGE_KEYS.CHILDREN);
        const storedActiveId = await AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_CHILD_ID);
        const storedMilestones = await AsyncStorage.getItem(STORAGE_KEYS.MILESTONES);
        const storedVaccines = await AsyncStorage.getItem(STORAGE_KEYS.VACCINES);
        const storedMeds = await AsyncStorage.getItem(STORAGE_KEYS.MEDICATIONS);
        const storedGrowth = await AsyncStorage.getItem(STORAGE_KEYS.GROWTH);
        const storedTeeth = await AsyncStorage.getItem(STORAGE_KEYS.TEETH);
        const storedVisits = await AsyncStorage.getItem(STORAGE_KEYS.VISITS);
        const storedSymptoms = await AsyncStorage.getItem(STORAGE_KEYS.SYMPTOMS);

        if (storedChildren) setChildrenList(JSON.parse(storedChildren));
        if (storedActiveId) setActiveChildIdState(storedActiveId);
        if (storedMilestones) setMilestonesByChild(JSON.parse(storedMilestones));
        if (storedVaccines) setVaccinesByChild(JSON.parse(storedVaccines));
        if (storedMeds) setMedicationsList(JSON.parse(storedMeds));
        if (storedGrowth) setGrowthList(JSON.parse(storedGrowth));
        if (storedTeeth) setTeethByChild(JSON.parse(storedTeeth));
        if (storedVisits) setVisitsList(JSON.parse(storedVisits));
        if (storedSymptoms) setSymptomsList(JSON.parse(storedSymptoms));
      } catch (err) {
        console.error('Failed to load local storage:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  // Save changes
  const saveKey = useCallback(async (key: string, data: any) => {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(data));
    } catch (err) {
      console.error(`Failed to save ${key}:`, err);
    }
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
      id: `child-${Date.now()}`,
    };
    setChildrenList((prev) => {
      const updated = [...prev, newChild];
      saveKey(STORAGE_KEYS.CHILDREN, updated);
      return updated;
    });
    setActiveChildId(newChild.id);
    return newChild;
  }, [saveKey, setActiveChildId]);

  const updateChild = useCallback((id: string, updates: Partial<Child>) => {
    setChildrenList((prev) => {
      const updated = prev.map((c) => (c.id === id ? { ...c, ...updates } : c));
      saveKey(STORAGE_KEYS.CHILDREN, updated);
      return updated;
    });
  }, [saveKey]);

  const deleteChild = useCallback((id: string) => {
    setChildrenList((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      saveKey(STORAGE_KEYS.CHILDREN, updated);
      return updated;
    });
  }, [saveKey]);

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
    setMilestonesByChild((prev) => {
      const childList = prev[activeChild.id] || [];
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

      const next = { ...prev, [activeChild.id]: updatedChildList };
      saveKey(STORAGE_KEYS.MILESTONES, next);
      return next;
    });
  }, [activeChild, saveKey]);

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
    setVaccinesByChild((prev) => {
      const childList = prev[activeChild.id] || [];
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

      const next = { ...prev, [activeChild.id]: updatedChildList };
      saveKey(STORAGE_KEYS.VACCINES, next);
      return next;
    });
  }, [activeChild, saveKey]);

  // Medications
  const medications = useMemo(() => {
    if (!activeChild) return [];
    return medicationsList.filter((m) => m.childId === activeChild.id);
  }, [activeChild, medicationsList]);

  const addMedication = useCallback((med: Omit<Medication, 'id' | 'childId' | 'doseHistory'>) => {
    if (!activeChild) return;
    const newMed: Medication = {
      ...med,
      id: `med-${Date.now()}`,
      childId: activeChild.id,
      doseHistory: [],
    };
    setMedicationsList((prev) => {
      const updated = [newMed, ...prev];
      saveKey(STORAGE_KEYS.MEDICATIONS, updated);
      return updated;
    });
  }, [activeChild, saveKey]);

  const toggleMedicationActive = useCallback((id: string) => {
    setMedicationsList((prev) => {
      const updated = prev.map((m) => (m.id === id ? { ...m, isActive: !m.isActive } : m));
      saveKey(STORAGE_KEYS.MEDICATIONS, updated);
      return updated;
    });
  }, [saveKey]);

  const logMedicationDose = useCallback((medId: string, notes?: string, givenBy?: string) => {
    const timestamp = new Date().toISOString();
    setMedicationsList((prev) => {
      const updated = prev.map((m) => {
        if (m.id === medId) {
          const doseHistory = [
            {
              id: `dh-${Date.now()}`,
              timestamp,
              givenBy: givenBy || 'Caregiver',
              notes,
            },
            ...(m.doseHistory || []),
          ];
          return {
            ...m,
            lastDoseTime: timestamp,
            doseHistory,
          };
        }
        return m;
      });
      saveKey(STORAGE_KEYS.MEDICATIONS, updated);
      return updated;
    });
  }, [saveKey]);

  const deleteMedication = useCallback((id: string) => {
    setMedicationsList((prev) => {
      const updated = prev.filter((m) => m.id !== id);
      saveKey(STORAGE_KEYS.MEDICATIONS, updated);
      return updated;
    });
  }, [saveKey]);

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
      id: `growth-${Date.now()}`,
      childId: activeChild.id,
    };
    setGrowthList((prev) => {
      const updated = [newRecord, ...prev];
      saveKey(STORAGE_KEYS.GROWTH, updated);
      return updated;
    });
  }, [activeChild, saveKey]);

  const deleteGrowthRecord = useCallback((id: string) => {
    setGrowthList((prev) => {
      const updated = prev.filter((g) => g.id !== id);
      saveKey(STORAGE_KEYS.GROWTH, updated);
      return updated;
    });
  }, [saveKey]);

  // Teeth
  const teethRecords = useMemo(() => {
    if (!activeChild) return [];
    return teethByChild[activeChild.id] || [];
  }, [activeChild, teethByChild]);

  const toggleToothErupted = useCallback((toothId: ToothPosition, eruptedDate?: string, notes?: string) => {
    if (!activeChild) return;
    setTeethByChild((prev) => {
      const childList = prev[activeChild.id] || [];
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

      const next = { ...prev, [activeChild.id]: updatedChildList };
      saveKey(STORAGE_KEYS.TEETH, next);
      return next;
    });
  }, [activeChild, saveKey]);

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
      id: `visit-${Date.now()}`,
      childId: activeChild.id,
    };
    setVisitsList((prev) => {
      const updated = [newVisit, ...prev];
      saveKey(STORAGE_KEYS.VISITS, updated);
      return updated;
    });
  }, [activeChild, saveKey]);

  const deleteDoctorVisit = useCallback((id: string) => {
    setVisitsList((prev) => {
      const updated = prev.filter((v) => v.id !== id);
      saveKey(STORAGE_KEYS.VISITS, updated);
      return updated;
    });
  }, [saveKey]);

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
      id: `symp-${Date.now()}`,
      childId: activeChild.id,
    };
    setSymptomsList((prev) => {
      const updated = [newLog, ...prev];
      saveKey(STORAGE_KEYS.SYMPTOMS, updated);
      return updated;
    });
  }, [activeChild, saveKey]);

  const toggleSymptomResolved = useCallback((id: string) => {
    setSymptomsList((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, resolved: !s.resolved } : s));
      saveKey(STORAGE_KEYS.SYMPTOMS, updated);
      return updated;
    });
  }, [saveKey]);

  const resetToSampleData = useCallback(async () => {
    await AsyncStorage.clear();
    setChildrenList([INITIAL_CHILD]);
    setActiveChildIdState(INITIAL_CHILD.id);
    setMilestonesByChild(INITIAL_MILESTONE_RECORDS);
    setVaccinesByChild(INITIAL_VACCINE_RECORDS);
    setMedicationsList(INITIAL_MEDICATIONS);
    setGrowthList(INITIAL_GROWTH_RECORDS);
    setTeethByChild(INITIAL_TEETH_RECORDS);
    setVisitsList(INITIAL_VISITS);
    setSymptomsList(INITIAL_SYMPTOMS);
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
