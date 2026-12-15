import type { LocalFirstClient } from 'local-lite';
import { uuidv4 } from 'local-lite/uuid';
import { MILESTONES_CATALOG } from '../constants/milestonesData';
import { PRIMARY_TEETH } from '../constants/teethData';
import { VACCINES_CATALOG } from '../constants/vaccinesData';
import type { Child, ToothPosition } from '../types';
import { computeAge } from '../utils/age';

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

export interface SeedChildResult {
  milestonesSeeded: number;
  vaccinesSeeded: number;
  teethSeeded: number;
  totalSeeded: number;
}

function formatYmd(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Adds whole months to a child's birth date and clamps to `maxDate` (defaults to today)
 * so seeded completion dates never fall in the future.
 */
export function addMonthsToBirthDate(
  birthDateStr: string,
  monthsToAdd: number,
  maxDate: Date = new Date(),
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDateStr.trim());
  const base = match
    ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
    : new Date(birthDateStr);

  if (Number.isNaN(base.getTime())) {
    return formatYmd(maxDate);
  }

  const targetMonthIndex = base.getUTCMonth() + monthsToAdd;
  const year = base.getUTCFullYear() + Math.floor(targetMonthIndex / 12);
  const month = ((targetMonthIndex % 12) + 12) % 12;
  const daysInTargetMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const day = Math.min(base.getUTCDate(), daysInTargetMonth);
  const result = new Date(Date.UTC(year, month, day));

  const todayUtc = new Date(
    Date.UTC(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate()),
  );
  return formatYmd(result > todayUtc ? todayUtc : result);
}

/**
 * Pure helper that computes all age-expected milestones, vaccines, and baby teeth
 * that should already be completed for a child based on their date of birth.
 */
export function buildAgeBasedRecordsForChild(
  birthDate: string,
  now: Date = new Date(),
): {
  ageMonths: number;
  milestones: { milestoneId: string; achievedDate: string }[];
  vaccines: { vaccineId: string; administeredDate: string }[];
  teeth: { toothId: ToothPosition; eruptedDate: string }[];
} {
  const { totalMonths: ageMonths } = computeAge(birthDate, now);

  const milestones = MILESTONES_CATALOG.filter(
    (m) => m.ageMonthTier <= ageMonths,
  ).map((m) => ({
    milestoneId: m.id,
    achievedDate: addMonthsToBirthDate(birthDate, m.ageMonthTier, now),
  }));

  const vaccines = VACCINES_CATALOG.filter(
    (v) => v.dueAgeMonths <= ageMonths,
  ).map((v) => ({
    vaccineId: v.id,
    administeredDate: addMonthsToBirthDate(birthDate, v.dueAgeMonths, now),
  }));

  const teeth = PRIMARY_TEETH.filter((t) => {
    const [min, max] = t.typicalEruptionMonthRange;
    const expectedMonth = Math.round((min + max) / 2);
    return expectedMonth <= ageMonths;
  }).map((t) => {
    const [min, max] = t.typicalEruptionMonthRange;
    const expectedMonth = Math.round((min + max) / 2);
    return {
      toothId: t.id,
      eruptedDate: addMonthsToBirthDate(birthDate, expectedMonth, now),
    };
  });

  return { ageMonths, milestones, vaccines, teeth };
}

/**
 * Idempotently seeds age-appropriate completed milestones, vaccines, and erupted teeth
 * for a single child based on their date of birth. Preserves any already-completed rows.
 */
export async function seedChildRecordsByDob(
  client: LocalFirstClient,
  child: Pick<Child, 'id' | 'birthDate' | 'familyId'>,
  onProgress?: (message: string, progress: number) => void,
): Promise<SeedChildResult> {
  const fam = child.familyId || 'fam_local_default';
  const plan = buildAgeBasedRecordsForChild(child.birthDate);

  let milestonesSeeded = 0;
  let vaccinesSeeded = 0;
  let teethSeeded = 0;

  await client.transaction(async (tx) => {
    onProgress?.('Seeding age-expected milestones', 30);
    const existingMilestones = await tx.findMany<{
      id: string;
      childId: string;
      milestoneId: string;
      status?: string;
    }>('milestones');
    const milestoneMap = new Map(
      existingMilestones
        .filter((m) => m.childId === child.id)
        .map((m) => [m.milestoneId, m]),
    );

    for (const item of plan.milestones) {
      const existing = milestoneMap.get(item.milestoneId);
      if (existing?.status === 'achieved') continue;
      if (existing) {
        await tx.update('milestones', existing.id, {
          status: 'achieved',
          achievedDate: item.achievedDate,
        });
      } else {
        await tx.insert('milestones', {
          id: uuidv4(),
          childId: child.id,
          familyId: fam,
          milestoneId: item.milestoneId,
          status: 'achieved',
          achievedDate: item.achievedDate,
        });
      }
      milestonesSeeded += 1;
    }

    onProgress?.('Seeding age-expected vaccines', 60);
    const existingVaccines = await tx.findMany<{
      id: string;
      childId: string;
      vaccineId: string;
      status?: string;
    }>('vaccines');
    const vaccineMap = new Map(
      existingVaccines
        .filter((v) => v.childId === child.id)
        .map((v) => [v.vaccineId, v]),
    );

    for (const item of plan.vaccines) {
      const existing = vaccineMap.get(item.vaccineId);
      if (existing?.status === 'completed') continue;
      if (existing) {
        await tx.update('vaccines', existing.id, {
          status: 'completed',
          administeredDate: item.administeredDate,
        });
      } else {
        await tx.insert('vaccines', {
          id: uuidv4(),
          childId: child.id,
          familyId: fam,
          vaccineId: item.vaccineId,
          status: 'completed',
          administeredDate: item.administeredDate,
        });
      }
      vaccinesSeeded += 1;
    }

    onProgress?.('Seeding age-expected baby teeth', 85);
    const existingTeeth = await tx.findMany<{
      id: string;
      childId: string;
      toothId: string;
      isErupted?: boolean;
    }>('teeth');
    const teethMap = new Map(
      existingTeeth
        .filter((t) => t.childId === child.id)
        .map((t) => [t.toothId, t]),
    );

    for (const item of plan.teeth) {
      const existing = teethMap.get(item.toothId);
      if (existing?.isErupted) continue;
      if (existing) {
        await tx.update('teeth', existing.id, {
          isErupted: true,
          eruptedDate: item.eruptedDate,
        });
      } else {
        await tx.insert('teeth', {
          id: uuidv4(),
          childId: child.id,
          familyId: fam,
          toothId: item.toothId,
          isErupted: true,
          eruptedDate: item.eruptedDate,
        });
      }
      teethSeeded += 1;
    }
  });

  onProgress?.('Records updated', 100);
  return {
    milestonesSeeded,
    vaccinesSeeded,
    teethSeeded,
    totalSeeded: milestonesSeeded + vaccinesSeeded + teethSeeded,
  };
}
