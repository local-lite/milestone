import { LocalFirstClient } from 'local-lite';
import type { BatchMutation } from 'local-lite';
import {
  Child,
  ChildMilestoneRecord,
  ChildVaccineRecord,
  Medication,
  GrowthRecord,
  ChildToothRecord,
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

export interface LoadedAppData {
  childrenList: Child[];
  milestonesByChild: Record<string, ChildMilestoneRecord[]>;
  vaccinesByChild: Record<string, ChildVaccineRecord[]>;
  medicationsList: Medication[];
  growthList: GrowthRecord[];
  teethByChild: Record<string, ChildToothRecord[]>;
  visitsList: DoctorVisit[];
  symptomsList: SymptomLog[];
}

export const APP_TABLES = [
  'milestones',
  'vaccines',
  'medications',
  'growth',
  'teeth',
  'visits',
  'symptoms',
  'children',
] as const;

/**
 * Populates initial sample records into SQLite via local-lite
 */
export async function seedInitialDb(client: LocalFirstClient, familyId?: string): Promise<void> {
  try {
    const targetFamilyId = familyId || INITIAL_CHILD.familyId || 'fam_local_default';
    const child = {
      ...INITIAL_CHILD,
      familyId: targetFamilyId,
      isActive: true,
      role: INITIAL_CHILD.role || 'owner',
    };
    const mutations: BatchMutation[] = [{
      tableName: 'children', rowId: child.id, operation: 'INSERT', payload: child,
    }];

    // 2. Insert milestones
    const childId = INITIAL_CHILD.id;
    const initialMilestones = INITIAL_MILESTONE_RECORDS[childId] || [];
    for (const m of initialMilestones) {
      const row = {
        id: `${childId}_${m.milestoneId}`,
        childId,
        familyId: targetFamilyId,
        milestoneId: m.milestoneId,
        status: m.status,
        achievedDate: m.achievedDate,
        notes: m.notes,
      };
      mutations.push({ tableName: 'milestones', rowId: row.id, operation: 'INSERT', payload: row });
    }

    // 3. Insert vaccines
    const initialVaccines = INITIAL_VACCINE_RECORDS[childId] || [];
    for (const v of initialVaccines) {
      const row = {
        id: `${childId}_${v.vaccineId}`,
        childId,
        familyId: targetFamilyId,
        vaccineId: v.vaccineId,
        status: v.status,
        administeredDate: v.administeredDate,
        clinic: v.clinic,
        batchLot: v.batchLot,
        notes: v.notes,
      };
      mutations.push({ tableName: 'vaccines', rowId: row.id, operation: 'INSERT', payload: row });
    }

    // 4. Insert medications
    for (const med of INITIAL_MEDICATIONS) {
      mutations.push({
        tableName: 'medications',
        rowId: med.id,
        operation: 'INSERT',
        payload: { ...med, familyId: targetFamilyId },
      });
    }

    // 5. Insert growth
    for (const g of INITIAL_GROWTH_RECORDS) {
      mutations.push({
        tableName: 'growth',
        rowId: g.id,
        operation: 'INSERT',
        payload: { ...g, familyId: targetFamilyId },
      });
    }

    // 6. Insert teeth
    const initialTeeth = INITIAL_TEETH_RECORDS[childId] || [];
    for (const t of initialTeeth) {
      const row = {
        id: `${childId}_${t.toothId}`,
        childId,
        familyId: targetFamilyId,
        toothId: t.toothId,
        isErupted: t.isErupted,
        eruptedDate: t.eruptedDate,
        notes: t.notes,
      };
      mutations.push({ tableName: 'teeth', rowId: row.id, operation: 'INSERT', payload: row });
    }

    // 7. Insert visits
    for (const v of INITIAL_VISITS) {
      mutations.push({
        tableName: 'visits',
        rowId: v.id,
        operation: 'INSERT',
        payload: { ...v, familyId: targetFamilyId },
      });
    }

    // 8. Insert symptoms
    for (const s of INITIAL_SYMPTOMS) {
      mutations.push({
        tableName: 'symptoms',
        rowId: s.id,
        operation: 'INSERT',
        payload: { ...s, familyId: targetFamilyId },
      });
    }
    await client.batch(mutations);
  } catch (err) {
    console.error('Failed to seed SQLite:', err);
    throw err;
  }
}

/**
 * Loads and normalizes all application records from local SQLite.
 * Returns null if the database has not yet been initialized.
 */
export async function loadAppDataFromDb(client: LocalFirstClient): Promise<LoadedAppData | null> {
  const existingChildren = await client.findMany<Child>('children');
  if (!existingChildren || existingChildren.length === 0) {
    return null;
  }

  // 1. Children
  const childrenList: Child[] = existingChildren.map((c: any) => ({
    ...c,
    isActive: Boolean(c.isActive),
    role: c.role || 'owner',
    allergies: Array.isArray(c.allergies)
      ? c.allergies
      : typeof c.allergies === 'string'
      ? JSON.parse(c.allergies || '[]')
      : undefined,
  }));

  // 2. Milestones
  const dbMilestones = await client.findMany('milestones');
  const milestonesByChild: Record<string, ChildMilestoneRecord[]> = {};
  dbMilestones.forEach((m: any) => {
    if (!milestonesByChild[m.childId]) milestonesByChild[m.childId] = [];
    milestonesByChild[m.childId].push({
      milestoneId: m.milestoneId,
      status: m.status,
      achievedDate: m.achievedDate,
      notes: m.notes,
    });
  });

  // 3. Vaccines
  const dbVaccines = await client.findMany('vaccines');
  const vaccinesByChild: Record<string, ChildVaccineRecord[]> = {};
  dbVaccines.forEach((v: any) => {
    if (!vaccinesByChild[v.childId]) vaccinesByChild[v.childId] = [];
    vaccinesByChild[v.childId].push({
      vaccineId: v.vaccineId,
      status: v.status,
      administeredDate: v.administeredDate,
      administeredBy: v.administeredBy,
      clinic: v.clinic,
      batchLot: v.batchLot,
      notes: v.notes,
    });
  });

  // 4. Medications
  const dbMeds = await client.findMany('medications');
  const medicationsList: Medication[] = dbMeds.map((m: any) => ({
    ...m,
    isActive: Boolean(m.isActive),
    doseHistory: Array.isArray(m.doseHistory)
      ? m.doseHistory
      : typeof m.doseHistory === 'string'
      ? JSON.parse(m.doseHistory || '[]')
      : [],
  }));

  // 5. Growth
  const growthList = await client.findMany<GrowthRecord>('growth');

  // 6. Teeth
  const dbTeeth = await client.findMany('teeth');
  const teethByChild: Record<string, ChildToothRecord[]> = {};
  dbTeeth.forEach((t: any) => {
    if (!teethByChild[t.childId]) teethByChild[t.childId] = [];
    teethByChild[t.childId].push({
      toothId: t.toothId,
      isErupted: Boolean(t.isErupted),
      eruptedDate: t.eruptedDate,
      notes: t.notes,
    });
  });

  // 7. Doctor Visits
  const visitsList = await client.findMany<DoctorVisit>('visits');

  // 8. Symptoms
  const dbSymptoms = await client.findMany('symptoms');
  const symptomsList: SymptomLog[] = dbSymptoms.map((s: any) => ({
    ...s,
    resolved: Boolean(s.resolved),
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
  };
}

/**
 * Truncates all application tables in SQLite and re-seeds sample records
 */
export async function clearAndReseedDb(client: LocalFirstClient, familyId?: string): Promise<void> {
  await client.transaction(async (tx) => {
    for (const table of APP_TABLES) {
      const rows = await tx.findMany<{ id: string }>(table);
      for (const row of rows) await tx.delete(table, row.id);
    }
    const targetFamilyId = familyId || INITIAL_CHILD.familyId || 'fam_local_default';
    await tx.insert('children', {
      ...INITIAL_CHILD,
      familyId: targetFamilyId,
      isActive: true,
      role: INITIAL_CHILD.role || 'owner',
    });
    const childId = INITIAL_CHILD.id;
    for (const m of INITIAL_MILESTONE_RECORDS[childId] || []) {
      await tx.insert('milestones', {
        id: `${childId}_${m.milestoneId}`,
        childId,
        familyId: targetFamilyId,
        milestoneId: m.milestoneId,
        status: m.status,
        achievedDate: m.achievedDate,
        notes: m.notes,
      });
    }
    for (const v of INITIAL_VACCINE_RECORDS[childId] || []) {
      await tx.insert('vaccines', {
        id: `${childId}_${v.vaccineId}`,
        childId,
        familyId: targetFamilyId,
        vaccineId: v.vaccineId,
        status: v.status,
        administeredDate: v.administeredDate,
        clinic: v.clinic,
        batchLot: v.batchLot,
        notes: v.notes,
      });
    }
    for (const med of INITIAL_MEDICATIONS) {
      await tx.insert('medications', { ...med, familyId: targetFamilyId });
    }
    for (const row of INITIAL_GROWTH_RECORDS) {
      await tx.insert('growth', { ...row, familyId: targetFamilyId });
    }
    for (const t of INITIAL_TEETH_RECORDS[childId] || []) {
      await tx.insert('teeth', {
        id: `${childId}_${t.toothId}`,
        childId,
        familyId: targetFamilyId,
        toothId: t.toothId,
        isErupted: t.isErupted,
        eruptedDate: t.eruptedDate,
        notes: t.notes,
      });
    }
    for (const visit of INITIAL_VISITS) {
      await tx.insert('visits', { ...visit, familyId: targetFamilyId });
    }
    for (const symptom of INITIAL_SYMPTOMS) {
      await tx.insert('symptoms', { ...symptom, familyId: targetFamilyId });
    }
  });
}

// ----------------- Data Persistence Operations -----------------

export async function persistInsertChild(client: LocalFirstClient, child: Child): Promise<void> {
  await client.insert('children', {
    ...child,
    isActive: child.isActive,
    role: child.role || 'owner',
    allergies: child.allergies || [],
  });
}

export async function persistUpdateChild(
  client: LocalFirstClient,
  id: string,
  updates: Partial<Child>
): Promise<void> {
  const payload: any = { ...updates };
  if (updates.allergies) {
    payload.allergies = updates.allergies;
  }
  await client.update('children', id, payload);
}

export async function persistSetActiveChild(client: LocalFirstClient, activeId: string): Promise<void> {
  const allChildren = await client.findMany<Child>('children');
  await client.updateMany('children', allChildren
    .filter((child) => Boolean(child.isActive) !== (child.id === activeId))
    .map((child) => ({ id: child.id, payload: { isActive: child.id === activeId } })));
}

export async function persistDeleteChild(client: LocalFirstClient, id: string): Promise<void> {
  await client.delete('children', id);
}

export async function persistMilestoneRecord(
  client: LocalFirstClient,
  childId: string,
  record: ChildMilestoneRecord
): Promise<void> {
  const rowId = `${childId}_${record.milestoneId}`;
  const payload = {
    id: rowId,
    childId,
    milestoneId: record.milestoneId,
    status: record.status,
    achievedDate: record.achievedDate,
    notes: record.notes,
  };

  await client.insert('milestones', rowId, payload);
}

export async function persistVaccineRecord(
  client: LocalFirstClient,
  childId: string,
  record: ChildVaccineRecord
): Promise<void> {
  const rowId = `${childId}_${record.vaccineId}`;
  const payload = {
    id: rowId,
    childId,
    vaccineId: record.vaccineId,
    status: record.status,
    administeredDate: record.administeredDate,
    administeredBy: record.administeredBy,
    clinic: record.clinic,
    batchLot: record.batchLot,
    notes: record.notes,
  };

  await client.insert('vaccines', rowId, payload);
}

export async function persistInsertMedication(client: LocalFirstClient, med: Medication): Promise<void> {
  await client.insert('medications', {
    ...med,
    doseHistory: med.doseHistory || [],
  });
}

export async function persistUpdateMedication(
  client: LocalFirstClient,
  id: string,
  updates: Partial<Medication>
): Promise<void> {
  const payload: any = { ...updates };
  if (updates.doseHistory) {
    payload.doseHistory = updates.doseHistory;
  }
  await client.update('medications', id, payload);
}

export async function persistDeleteMedication(client: LocalFirstClient, id: string): Promise<void> {
  await client.delete('medications', id);
}

export async function persistInsertGrowth(client: LocalFirstClient, record: GrowthRecord): Promise<void> {
  await client.insert('growth', record);
}

export async function persistDeleteGrowth(client: LocalFirstClient, id: string): Promise<void> {
  await client.delete('growth', id);
}

export async function persistToothRecord(
  client: LocalFirstClient,
  childId: string,
  record: ChildToothRecord
): Promise<void> {
  const rowId = `${childId}_${record.toothId}`;
  const payload = {
    id: rowId,
    childId,
    toothId: record.toothId,
    isErupted: record.isErupted,
    eruptedDate: record.eruptedDate,
    notes: record.notes,
  };

  await client.insert('teeth', rowId, payload);
}

export async function persistInsertDoctorVisit(client: LocalFirstClient, visit: DoctorVisit): Promise<void> {
  await client.insert('visits', visit);
}

export async function persistDeleteDoctorVisit(client: LocalFirstClient, id: string): Promise<void> {
  await client.delete('visits', id);
}

export async function persistInsertSymptom(client: LocalFirstClient, log: SymptomLog): Promise<void> {
  await client.insert('symptoms', {
    ...log,
    resolved: log.resolved,
  });
}

export async function persistUpdateSymptom(
  client: LocalFirstClient,
  id: string,
  resolved: boolean
): Promise<void> {
  await client.update('symptoms', id, { resolved });
}
