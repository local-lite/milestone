import type { BatchMutation, LocalFirstClient } from 'local-lite';
import type {
  Child,
  ChildMilestoneRecord,
  ChildToothRecord,
  ChildVaccineRecord,
  DoctorVisit,
  FamilyDoctor,
  GrowthRecord,
  Medication,
  SymptomLog,
} from '../types';
import {
  INITIAL_CHILD,
  INITIAL_DOCTORS,
  INITIAL_GROWTH_RECORDS,
  INITIAL_MEDICATIONS,
  INITIAL_MILESTONE_RECORDS,
  INITIAL_SYMPTOMS,
  INITIAL_TEETH_RECORDS,
  INITIAL_VACCINE_RECORDS,
  INITIAL_VISITS,
} from '../constants/seedData';

export interface LoadedAppData {
  childrenList: Child[];
  milestonesByChild: Record<string, ChildMilestoneRecord[]>;
  vaccinesByChild: Record<string, ChildVaccineRecord[]>;
  medicationsList: Medication[];
  growthList: GrowthRecord[];
  teethByChild: Record<string, ChildToothRecord[]>;
  visitsList: DoctorVisit[];
  symptomsList: SymptomLog[];
  doctorsList: FamilyDoctor[];
}

export const APP_TABLES = [
  'children',
  'milestones',
  'vaccines',
  'medications',
  'growth',
  'teeth',
  'visits',
  'symptoms',
  'doctors',
] as const;

/**
 * Builds the initial batch mutations for seeding a clinical profile.
 */
export function getSeedMutations(familyId?: string): BatchMutation[] {
  const targetFamilyId =
    familyId || INITIAL_CHILD.familyId || 'fam_local_default';
  const child = {
    ...INITIAL_CHILD,
    familyId: targetFamilyId,
    isActive: true,
    role: INITIAL_CHILD.role || 'owner',
  };
  const childId = child.id;

  const mutations: BatchMutation[] = [
    {
      tableName: 'children',
      rowId: child.id,
      operation: 'INSERT',
      payload: child,
    },
    ...(INITIAL_MILESTONE_RECORDS[childId] || []).map((m) => ({
      tableName: 'milestones',
      rowId: `${childId}_${m.milestoneId}`,
      operation: 'INSERT' as const,
      payload: {
        id: `${childId}_${m.milestoneId}`,
        childId,
        familyId: targetFamilyId,
        ...m,
      },
    })),
    ...(INITIAL_VACCINE_RECORDS[childId] || []).map((v) => ({
      tableName: 'vaccines',
      rowId: `${childId}_${v.vaccineId}`,
      operation: 'INSERT' as const,
      payload: {
        id: `${childId}_${v.vaccineId}`,
        childId,
        familyId: targetFamilyId,
        ...v,
      },
    })),
    ...INITIAL_MEDICATIONS.map((med) => ({
      tableName: 'medications',
      rowId: med.id,
      operation: 'INSERT' as const,
      payload: { ...med, familyId: targetFamilyId },
    })),
    ...INITIAL_GROWTH_RECORDS.map((g) => ({
      tableName: 'growth',
      rowId: g.id,
      operation: 'INSERT' as const,
      payload: { ...g, familyId: targetFamilyId },
    })),
    ...(INITIAL_TEETH_RECORDS[childId] || []).map((t) => ({
      tableName: 'teeth',
      rowId: `${childId}_${t.toothId}`,
      operation: 'INSERT' as const,
      payload: {
        id: `${childId}_${t.toothId}`,
        childId,
        familyId: targetFamilyId,
        ...t,
      },
    })),
    ...INITIAL_VISITS.map((v) => ({
      tableName: 'visits',
      rowId: v.id,
      operation: 'INSERT' as const,
      payload: { ...v, familyId: targetFamilyId },
    })),
    ...INITIAL_SYMPTOMS.map((s) => ({
      tableName: 'symptoms',
      rowId: s.id,
      operation: 'INSERT' as const,
      payload: { ...s, familyId: targetFamilyId },
    })),
    ...INITIAL_DOCTORS.map((d) => ({
      tableName: 'doctors',
      rowId: d.id,
      operation: 'INSERT' as const,
      payload: { ...d, familyId: targetFamilyId },
    })),
  ];

  return mutations;
}

/**
 * Populates initial sample records into SQLite via local-lite
 */
export async function seedInitialDb(
  client: LocalFirstClient,
  familyId?: string,
): Promise<void> {
  const mutations = getSeedMutations(familyId);
  await client.batch(mutations);
}

/**
 * Truncates all application tables in SQLite and re-seeds sample records
 */
export async function clearAndReseedDb(
  client: LocalFirstClient,
  familyId?: string,
): Promise<void> {
  await client.transaction(async (tx) => {
    for (const table of APP_TABLES) {
      const rows = await tx.findMany<{ id: string }>(table);
      for (const row of rows) await tx.delete(table, row.id);
    }
    const mutations = getSeedMutations(familyId);
    for (const m of mutations) {
      if (m.payload) {
        await tx.insert(m.tableName, m.payload);
      }
    }
  });
}

/**
 * Loads and normalizes all application records from local SQLite.
 * Returns null if the database has not yet been initialized.
 */
export async function loadAppDataFromDb(
  client: LocalFirstClient,
): Promise<LoadedAppData | null> {
  const [
    children,
    milestones,
    vaccines,
    medications,
    growth,
    teeth,
    visits,
    symptoms,
    doctors,
  ] = await Promise.all([
    client.findMany<Child>('children'),
    client.findMany('milestones'),
    client.findMany('vaccines'),
    client.findMany('medications'),
    client.findMany<GrowthRecord>('growth'),
    client.findMany('teeth'),
    client.findMany<DoctorVisit>('visits'),
    client.findMany('symptoms'),
    client.findMany<FamilyDoctor>('doctors'),
  ]);
  return normalizeAppData({
    children,
    milestones,
    vaccines,
    medications,
    growth,
    teeth,
    visits,
    symptoms,
    doctors,
  });
}

/** Raw table rows, as returned by `findMany` or the reactive `useLiveQueries`. */
export interface RawAppRows {
  children?: any[];
  milestones?: any[];
  vaccines?: any[];
  medications?: any[];
  growth?: any[];
  teeth?: any[];
  visits?: any[];
  symptoms?: any[];
  doctors?: any[];
}

function parseJsonArray(value: unknown): any[] {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.length > 0) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Normalizes raw SQLite rows into the app's domain shapes.
 * Returns null when there are no child profiles yet.
 */
export function normalizeAppData(raw: RawAppRows): LoadedAppData | null {
  const existingChildren = raw.children ?? [];
  if (existingChildren.length === 0) {
    return null;
  }
  const dbMilestones = raw.milestones ?? [];
  const dbVaccines = raw.vaccines ?? [];
  const dbMeds = raw.medications ?? [];
  const growthList = (raw.growth ?? []) as GrowthRecord[];
  const dbTeeth = raw.teeth ?? [];
  const visitsList = (raw.visits ?? []) as DoctorVisit[];
  const dbSymptoms = raw.symptoms ?? [];
  const dbDoctors = raw.doctors ?? [];

  const childrenList: Child[] = existingChildren.map((c: any) => ({
    ...c,
    isActive: Boolean(c.isActive),
    role: c.role || 'owner',
    allergies: parseJsonArray(c.allergies),
  }));

  const milestonesByChild: Record<string, ChildMilestoneRecord[]> = {};
  dbMilestones.forEach((m: any) => {
    (milestonesByChild[m.childId] ??= []).push({
      milestoneId: m.milestoneId,
      status: m.status,
      achievedDate: m.achievedDate,
      notes: m.notes,
    });
  });

  const vaccinesByChild: Record<string, ChildVaccineRecord[]> = {};
  dbVaccines.forEach((v: any) => {
    (vaccinesByChild[v.childId] ??= []).push({
      vaccineId: v.vaccineId,
      status: v.status,
      administeredDate: v.administeredDate,
      administeredBy: v.administeredBy,
      clinic: v.clinic,
      batchLot: v.batchLot,
      notes: v.notes,
    });
  });

  const medicationsList: Medication[] = dbMeds.map((m: any) => ({
    ...m,
    isActive: Boolean(m.isActive),
    doseHistory: parseJsonArray(m.doseHistory),
  }));

  const teethByChild: Record<string, ChildToothRecord[]> = {};
  dbTeeth.forEach((t: any) => {
    (teethByChild[t.childId] ??= []).push({
      toothId: t.toothId,
      isErupted: Boolean(t.isErupted),
      eruptedDate: t.eruptedDate,
      notes: t.notes,
    });
  });

  const symptomsList: SymptomLog[] = dbSymptoms.map((s: any) => ({
    ...s,
    resolved: Boolean(s.resolved),
  }));

  const doctorsList: FamilyDoctor[] = (dbDoctors || []).map((d: any) => ({
    ...d,
    isPrimary: Boolean(d.isPrimary),
  }));

  return {
    childrenList,
    milestonesByChild,
    vaccinesByChild,
    medicationsList,
    growthList,
    teethByChild,
    visitsList,
    symptomsList,
    doctorsList,
  };
}

// ----------------- Streamlined local-lite Persistence Operations -----------------

export const persistInsertChild = (client: LocalFirstClient, child: Child) =>
  client.insert('children', { ...child, allergies: child.allergies || [] });

export const persistUpdateChild = (
  client: LocalFirstClient,
  id: string,
  updates: Partial<Child>,
) => client.update('children', id, updates);

export async function persistSetActiveChild(
  client: LocalFirstClient,
  activeId: string,
): Promise<void> {
  const allChildren = await client.findMany<Child>('children');
  await client.updateMany(
    'children',
    allChildren
      .filter((c) => Boolean(c.isActive) !== (c.id === activeId))
      .map((c) => ({ id: c.id, payload: { isActive: c.id === activeId } })),
  );
}

export const persistDeleteChild = (client: LocalFirstClient, id: string) =>
  client.delete('children', id);

export const persistMilestoneRecord = (
  client: LocalFirstClient,
  childId: string,
  record: ChildMilestoneRecord,
) =>
  client.insert('milestones', `${childId}_${record.milestoneId}`, {
    id: `${childId}_${record.milestoneId}`,
    childId,
    ...record,
  });

export const persistVaccineRecord = (
  client: LocalFirstClient,
  childId: string,
  record: ChildVaccineRecord,
) =>
  client.insert('vaccines', `${childId}_${record.vaccineId}`, {
    id: `${childId}_${record.vaccineId}`,
    childId,
    ...record,
  });

export const persistInsertMedication = (
  client: LocalFirstClient,
  med: Medication,
) =>
  client.insert('medications', { ...med, doseHistory: med.doseHistory || [] });

export const persistUpdateMedication = (
  client: LocalFirstClient,
  id: string,
  updates: Partial<Medication>,
) => client.update('medications', id, updates);

export const persistDeleteMedication = (client: LocalFirstClient, id: string) =>
  client.delete('medications', id);

export const persistInsertGrowth = (
  client: LocalFirstClient,
  record: GrowthRecord,
) => client.insert('growth', record);

export const persistDeleteGrowth = (client: LocalFirstClient, id: string) =>
  client.delete('growth', id);

export const persistToothRecord = (
  client: LocalFirstClient,
  childId: string,
  record: ChildToothRecord,
) =>
  client.insert('teeth', `${childId}_${record.toothId}`, {
    id: `${childId}_${record.toothId}`,
    childId,
    ...record,
  });

export const persistInsertDoctorVisit = (
  client: LocalFirstClient,
  visit: DoctorVisit,
) => client.insert('visits', visit);

export const persistDeleteDoctorVisit = (
  client: LocalFirstClient,
  id: string,
) => client.delete('visits', id);

export const persistInsertSymptom = (
  client: LocalFirstClient,
  log: SymptomLog,
) => client.insert('symptoms', { ...log, resolved: Boolean(log.resolved) });

export const persistUpdateSymptom = (
  client: LocalFirstClient,
  id: string,
  resolved: boolean,
) => client.update('symptoms', id, { resolved });

export const persistInsertDoctor = (
  client: LocalFirstClient,
  doctor: FamilyDoctor,
) =>
  client.insert('doctors', { ...doctor, isPrimary: Boolean(doctor.isPrimary) });

export const persistUpdateDoctor = (
  client: LocalFirstClient,
  id: string,
  updates: Partial<FamilyDoctor>,
) => client.update('doctors', id, updates);

export const persistDeleteDoctor = (client: LocalFirstClient, id: string) =>
  client.delete('doctors', id);

export async function persistSetPrimaryDoctor(
  client: LocalFirstClient,
  primaryDoctorId: string,
): Promise<void> {
  const allDoctors = await client.findMany<FamilyDoctor>('doctors');
  await client.updateMany(
    'doctors',
    allDoctors.map((doc) => ({
      id: doc.id,
      payload: { isPrimary: doc.id === primaryDoctorId },
    })),
  );
}
