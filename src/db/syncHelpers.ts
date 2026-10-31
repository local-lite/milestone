import { LocalFirstClient, TransactionalClient } from 'local-lite';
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
  'children',
  'milestones',
  'vaccines',
  'medications',
  'growth',
  'teeth',
  'visits',
  'symptoms',
] as const;

export type OnDeleteAction = 'cascade' | 'restrict' | 'setNull' | 'noAction';

export interface DataRelationship {
  parentTable: string;
  childTable: string;
  foreignKey: string;
  onDelete: OnDeleteAction;
}

/** App-level relationship rules. local-lite does not apply these automatically. */
export const DATA_RELATIONSHIPS: DataRelationship[] = [
  { parentTable: 'children', childTable: 'milestones', foreignKey: 'childId', onDelete: 'cascade' },
  { parentTable: 'children', childTable: 'vaccines', foreignKey: 'childId', onDelete: 'cascade' },
  { parentTable: 'children', childTable: 'medications', foreignKey: 'childId', onDelete: 'cascade' },
  { parentTable: 'children', childTable: 'growth', foreignKey: 'childId', onDelete: 'cascade' },
  { parentTable: 'children', childTable: 'teeth', foreignKey: 'childId', onDelete: 'cascade' },
  { parentTable: 'children', childTable: 'visits', foreignKey: 'childId', onDelete: 'cascade' },
  { parentTable: 'children', childTable: 'symptoms', foreignKey: 'childId', onDelete: 'cascade' },
];

type DeletableClient = LocalFirstClient | TransactionalClient;

async function deleteWithRelationships(
  client: DeletableClient,
  table: string,
  id: string,
  visited = new Set<string>()
): Promise<void> {
  const key = `${table}:${id}`;
  if (visited.has(key)) return;
  visited.add(key);

  const relationships = DATA_RELATIONSHIPS.filter((relation) => relation.parentTable === table);
  for (const relation of relationships) {
    const relatedRows = await client.findMany<{ id: string } & Record<string, unknown>>(
      relation.childTable,
      { where: { [relation.foreignKey]: id } }
    );

    if (relatedRows.length === 0 || relation.onDelete === 'noAction') continue;
    if (relation.onDelete === 'restrict') {
      throw new Error(`Cannot delete ${table} record while ${relation.childTable} records still reference it.`);
    }

    if (relation.onDelete === 'setNull') {
      for (const row of relatedRows) {
        await client.update(relation.childTable, row.id, { [relation.foreignKey]: null });
      }
      continue;
    }

    for (const row of relatedRows) {
      await deleteWithRelationships(client, relation.childTable, row.id, visited);
    }
  }

  await client.delete(table, id);
}

/**
 * Populates initial sample records into SQLite via local-lite
 */
export async function seedInitialDb(client: LocalFirstClient): Promise<void> {
  try {
    // 1. Insert initial child
    await client.insert('children', {
      ...INITIAL_CHILD,
      isActive: 1,
      role: INITIAL_CHILD.role || 'owner',
      allergies: JSON.stringify(INITIAL_CHILD.allergies || []),
    });

    // 2. Insert milestones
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

    // 3. Insert vaccines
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

    // 4. Insert medications
    for (const med of INITIAL_MEDICATIONS) {
      await client.insert('medications', {
        ...med,
        doseHistory: JSON.stringify(med.doseHistory || []),
      });
    }

    // 5. Insert growth
    for (const g of INITIAL_GROWTH_RECORDS) {
      await client.insert('growth', g);
    }

    // 6. Insert teeth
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

    // 7. Insert visits
    for (const v of INITIAL_VISITS) {
      await client.insert('visits', v);
    }

    // 8. Insert symptoms
    for (const s of INITIAL_SYMPTOMS) {
      await client.insert('symptoms', {
        ...s,
        resolved: s.resolved ? 1 : 0,
      });
    }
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
export async function clearAndReseedDb(client: LocalFirstClient): Promise<void> {
  for (const table of APP_TABLES) {
    await client.query(`DELETE FROM ${table};`);
  }
  await seedInitialDb(client);
}

// ----------------- Data Persistence Operations -----------------

export async function persistInsertChild(client: LocalFirstClient, child: Child): Promise<void> {
  await client.insert('children', {
    ...child,
    isActive: child.isActive ? 1 : 0,
    role: child.role || 'owner',
    allergies: JSON.stringify(child.allergies || []),
  });
}

export async function persistUpdateChild(
  client: LocalFirstClient,
  id: string,
  updates: Partial<Child>
): Promise<void> {
  const payload: any = { ...updates };
  if (updates.allergies) {
    payload.allergies = JSON.stringify(updates.allergies);
  }
  if (updates.isActive !== undefined) {
    payload.isActive = updates.isActive ? 1 : 0;
  }
  await client.update('children', id, payload);
}

export async function persistSetActiveChild(client: LocalFirstClient, activeId: string): Promise<void> {
  const allChildren = await client.findMany<Child>('children');
  for (const child of allChildren) {
    const shouldBeActive = child.id === activeId ? 1 : 0;
    if ((child.isActive ? 1 : 0) !== shouldBeActive) {
      await client.update('children', child.id, { isActive: shouldBeActive });
    }
  }
}

export async function persistDeleteChild(client: LocalFirstClient, id: string): Promise<void> {
  await client.transaction((tx) => deleteWithRelationships(tx, 'children', id));
}

export async function persistMilestoneRecord(
  client: LocalFirstClient,
  childId: string,
  record: ChildMilestoneRecord
): Promise<void> {
  const rowId = `${childId}_${record.milestoneId}`;
  const existing = await client.findById('milestones', rowId);
  const payload = {
    id: rowId,
    childId,
    milestoneId: record.milestoneId,
    status: record.status,
    achievedDate: record.achievedDate,
    notes: record.notes,
  };

  if (existing) {
    await client.update('milestones', rowId, payload);
  } else {
    await client.insert('milestones', payload);
  }
}

export async function persistVaccineRecord(
  client: LocalFirstClient,
  childId: string,
  record: ChildVaccineRecord
): Promise<void> {
  const rowId = `${childId}_${record.vaccineId}`;
  const existing = await client.findById('vaccines', rowId);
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

  if (existing) {
    await client.update('vaccines', rowId, payload);
  } else {
    await client.insert('vaccines', payload);
  }
}

export async function persistInsertMedication(client: LocalFirstClient, med: Medication): Promise<void> {
  await client.insert('medications', {
    ...med,
    doseHistory: JSON.stringify(med.doseHistory || []),
  });
}

export async function persistUpdateMedication(
  client: LocalFirstClient,
  id: string,
  updates: Partial<Medication>
): Promise<void> {
  const payload: any = { ...updates };
  if (updates.doseHistory) {
    payload.doseHistory = JSON.stringify(updates.doseHistory);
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
  const existing = await client.findById('teeth', rowId);
  const payload = {
    id: rowId,
    childId,
    toothId: record.toothId,
    isErupted: record.isErupted ? 1 : 0,
    eruptedDate: record.eruptedDate,
    notes: record.notes,
  };

  if (existing) {
    await client.update('teeth', rowId, payload);
  } else {
    await client.insert('teeth', payload);
  }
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
    resolved: log.resolved ? 1 : 0,
  });
}

export async function persistUpdateSymptom(
  client: LocalFirstClient,
  id: string,
  resolved: boolean
): Promise<void> {
  await client.update('symptoms', id, { resolved: resolved ? 1 : 0 });
}
