import type { VaccineDefinition, VaccineStatus } from '../types';

type VaccineRow = [
  id: string,
  code: string,
  name: string,
  doseNumber: number,
  totalDoses: number,
  dueAgeMonths: number,
  dueAgeLabel: string,
  targetDisease: string,
  description: string,
  isMandatory?: boolean,
];

// Official WHO & CDC recommended childhood vaccine schedule (plain parent language)
const RAW_VACCINES: VaccineRow[] = [
  ['v-hepb-1', 'HepB', 'Hepatitis B (Dose 1)', 1, 3, 0, 'At Birth', 'Hepatitis B', 'First dose given shortly after birth to protect the liver from Hepatitis B.'],
  ['v-bcg', 'BCG', 'BCG (Tuberculosis)', 1, 1, 0, 'At Birth', 'Tuberculosis (TB)', 'WHO recommended birth vaccine protecting babies from severe TB.'],
  ['v-hepb-2', 'HepB', 'Hepatitis B (Dose 2)', 2, 3, 2, '1–2 Months', 'Hepatitis B', 'Second dose building long-term Hepatitis B protection.'],
  ['v-dtap-1', 'DTaP', 'DTaP (Dose 1)', 1, 5, 2, '2 Months', 'Diphtheria, Tetanus & Whooping Cough', 'First dose protecting against diphtheria, tetanus, and whooping cough.'],
  ['v-rv-1', 'RV', 'Rotavirus (Dose 1)', 1, 3, 2, '2 Months', 'Rotavirus Stomach Flu', 'Oral drops protecting against severe baby diarrhea and dehydration.'],
  ['v-hib-1', 'Hib', 'Hib (Dose 1)', 1, 4, 2, '2 Months', 'Hib Meningitis', 'Protects against serious bacterial infections like meningitis and pneumonia.'],
  ['v-pcv-1', 'PCV', 'Pneumococcal (Dose 1)', 1, 4, 2, '2 Months', 'Pneumococcal Infections', 'Protects against lung, ear, and blood infections.'],
  ['v-ipv-1', 'IPV', 'Polio (Dose 1)', 1, 4, 2, '2 Months', 'Polio', 'First dose protecting against polio.'],

  ['v-dtap-2', 'DTaP', 'DTaP (Dose 2)', 2, 5, 4, '4 Months', 'Diphtheria, Tetanus & Whooping Cough', 'Second dose of the primary DTaP series.'],
  ['v-rv-2', 'RV', 'Rotavirus (Dose 2)', 2, 3, 4, '4 Months', 'Rotavirus Stomach Flu', 'Second oral rotavirus dose.'],
  ['v-hib-2', 'Hib', 'Hib (Dose 2)', 2, 4, 4, '4 Months', 'Hib Meningitis', 'Second Hib protection dose.'],
  ['v-pcv-2', 'PCV', 'Pneumococcal (Dose 2)', 2, 4, 4, '4 Months', 'Pneumococcal Infections', 'Second pneumococcal dose.'],
  ['v-ipv-2', 'IPV', 'Polio (Dose 2)', 2, 4, 4, '4 Months', 'Polio', 'Second polio dose.'],

  ['v-hepb-3', 'HepB', 'Hepatitis B (Dose 3)', 3, 3, 6, '6–18 Months', 'Hepatitis B', 'Final dose completing Hepatitis B protection.'],
  ['v-dtap-3', 'DTaP', 'DTaP (Dose 3)', 3, 5, 6, '6 Months', 'Diphtheria, Tetanus & Whooping Cough', 'Third dose completing the baby DTaP series.'],
  ['v-rv-3', 'RV', 'Rotavirus (Dose 3)', 3, 3, 6, '6 Months', 'Rotavirus Stomach Flu', 'Final oral dose (for 3-dose rotavirus brands).'],
  ['v-hib-3', 'Hib', 'Hib (Dose 3)', 3, 4, 6, '6 Months', 'Hib Meningitis', 'Third Hib dose (for 4-dose brands).'],
  ['v-pcv-3', 'PCV', 'Pneumococcal (Dose 3)', 3, 4, 6, '6 Months', 'Pneumococcal Infections', 'Third pneumococcal dose.'],
  ['v-ipv-3', 'IPV', 'Polio (Dose 3)', 3, 4, 6, '6–18 Months', 'Polio', 'Third polio dose.'],
  ['v-flu-annual', 'Flu', 'Annual Flu Shot', 1, 1, 6, '6 Months+ (Yearly)', 'Seasonal Flu', 'Recommended every year starting at 6 months.', false],

  ['v-mmr-1', 'MMR', 'MMR (Dose 1)', 1, 2, 12, '12–15 Months', 'Measles, Mumps & Rubella', 'First dose protecting against measles, mumps, and rubella.'],
  ['v-var-1', 'Varicella', 'Chickenpox (Dose 1)', 1, 2, 12, '12–15 Months', 'Chickenpox', 'First dose protecting against chickenpox.'],
  ['v-hepa-1', 'HepA', 'Hepatitis A (Dose 1)', 1, 2, 12, '12–23 Months', 'Hepatitis A', 'First of two doses protecting against Hepatitis A.'],
  ['v-hib-4', 'Hib', 'Hib Booster (Dose 4)', 4, 4, 12, '12–15 Months', 'Hib Meningitis', 'Toddler booster keeping Hib protection strong.'],
  ['v-pcv-4', 'PCV', 'Pneumococcal Booster (Dose 4)', 4, 4, 12, '12–15 Months', 'Pneumococcal Infections', 'Toddler booster dose.'],

  ['v-dtap-4', 'DTaP', 'DTaP Booster (Dose 4)', 4, 5, 15, '15–18 Months', 'Diphtheria, Tetanus & Whooping Cough', 'First toddler DTaP booster.'],
  ['v-hepa-2', 'HepA', 'Hepatitis A (Dose 2)', 2, 2, 18, '18–23 Months', 'Hepatitis A', 'Second dose given at least 6 months after Dose 1.'],

  ['v-dtap-5', 'DTaP', 'DTaP School Booster (Dose 5)', 5, 5, 48, '4–6 Years', 'Diphtheria, Tetanus & Whooping Cough', 'Pre-school DTaP booster.'],
  ['v-ipv-4', 'IPV', 'Polio School Booster (Dose 4)', 4, 4, 48, '4–6 Years', 'Polio', 'Final childhood polio booster before school.'],
  ['v-mmr-2', 'MMR', 'MMR School Booster (Dose 2)', 2, 2, 48, '4–6 Years', 'Measles, Mumps & Rubella', 'Second MMR dose for lifelong protection.'],
  ['v-var-2', 'Varicella', 'Chickenpox Booster (Dose 2)', 2, 2, 48, '4–6 Years', 'Chickenpox', 'Second chickenpox dose before school.'],
  ['v-tdap', 'Tdap', 'Tdap Pre-Teen Booster', 1, 1, 132, '11–12 Years', 'Tetanus, Diphtheria & Whooping Cough', 'Pre-teen booster refreshing protection.', true],
];

export const VACCINES_CATALOG: VaccineDefinition[] = RAW_VACCINES.map(
  ([
    id,
    code,
    name,
    doseNumber,
    totalDoses,
    dueAgeMonths,
    dueAgeLabel,
    targetDisease,
    description,
    isMandatory = true,
  ]) => ({
    id,
    code,
    name,
    doseNumber,
    totalDoses,
    dueAgeMonths,
    dueAgeLabel,
    targetDisease,
    description,
    isMandatory,
  }),
);

export function getVaccineStatus(
  dueAgeMonths: number,
  childAgeMonths: number,
  record?: { status?: VaccineStatus },
): VaccineStatus {
  if (record?.status === 'completed') return 'completed';
  if (childAgeMonths >= dueAgeMonths + 2) return 'delayed';
  if (childAgeMonths >= dueAgeMonths) return 'due';
  return 'upcoming';
}
