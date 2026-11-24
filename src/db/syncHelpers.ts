import type { BatchMutation, LocalFirstClient } from 'local-lite';
import { uuidv4 } from 'local-lite/uuid';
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

export function getSeedMutations(familyId?: string): BatchMutation[] {
  const fam = familyId || INITIAL_CHILD.familyId || 'fam_local_default';
  const child = {
    ...INITIAL_CHILD,
    familyId: fam,
    isActive: true,
    role: INITIAL_CHILD.role || 'owner',
  };
  const cid = child.id;

  return [
    { tableName: 'children', rowId: cid, operation: 'INSERT', payload: child },
    ...(INITIAL_MILESTONE_RECORDS[cid] || []).map((m) => {
      const id = uuidv4();
      return {
        tableName: 'milestones',
        rowId: id,
        operation: 'INSERT' as const,
        payload: { id, childId: cid, familyId: fam, ...m },
      };
    }),
    ...(INITIAL_VACCINE_RECORDS[cid] || []).map((v) => {
      const id = uuidv4();
      return {
        tableName: 'vaccines',
        rowId: id,
        operation: 'INSERT' as const,
        payload: { id, childId: cid, familyId: fam, ...v },
      };
    }),
    ...INITIAL_MEDICATIONS.map((med) => ({
      tableName: 'medications',
      rowId: med.id,
      operation: 'INSERT' as const,
      payload: { ...med, familyId: fam },
    })),
    ...INITIAL_GROWTH_RECORDS.map((g) => ({
      tableName: 'growth',
      rowId: g.id,
      operation: 'INSERT' as const,
      payload: { ...g, familyId: fam },
    })),
    ...(INITIAL_TEETH_RECORDS[cid] || []).map((t) => {
      const id = uuidv4();
      return {
        tableName: 'teeth',
        rowId: id,
        operation: 'INSERT' as const,
        payload: { id, childId: cid, familyId: fam, ...t },
      };
    }),
    ...INITIAL_VISITS.map((v) => ({
      tableName: 'visits',
      rowId: v.id,
      operation: 'INSERT' as const,
      payload: { ...v, familyId: fam },
    })),
    ...INITIAL_SYMPTOMS.map((s) => ({
      tableName: 'symptoms',
      rowId: s.id,
      operation: 'INSERT' as const,
      payload: { ...s, familyId: fam },
    })),
    ...INITIAL_DOCTORS.map((d) => ({
      tableName: 'doctors',
      rowId: d.id,
      operation: 'INSERT' as const,
      payload: { ...d, familyId: fam },
    })),
  ];
}

export async function seedInitialDb(client: LocalFirstClient, familyId?: string): Promise<void> {
  await client.batch(getSeedMutations(familyId));
}

export async function clearAndReseedDb(client: LocalFirstClient, familyId?: string): Promise<void> {
  await client.transaction(async (tx) => {
    for (const table of APP_TABLES) {
      const rows = await tx.findMany<{ id: string }>(table);
      for (const row of rows) await tx.delete(table, row.id);
    }
    for (const m of getSeedMutations(familyId)) {
      if (m.payload) await tx.insert(m.tableName, m.payload);
    }
  });
}
