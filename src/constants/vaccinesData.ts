import type { VaccineDefinition, VaccineStatus } from '../types';

export const VACCINES_CATALOG: VaccineDefinition[] = [
  // =========================================================================
  // AT BIRTH (ACIP & WHO Universal Childhood Schedule)
  // =========================================================================
  {
    id: 'v-hepb-1',
    code: 'HepB',
    name: 'Hepatitis B (Dose 1)',
    doseNumber: 1,
    totalDoses: 3,
    dueAgeMonths: 0,
    dueAgeLabel: 'At Birth',
    description:
      'First dose given within 24 hours of birth to prevent vertical transmission of Hepatitis B virus and chronic liver damage.',
    targetDisease: 'Hepatitis B Liver Disease',
    isMandatory: true,
  },
  {
    id: 'v-bcg',
    code: 'BCG',
    name: 'BCG (Bacille Calmette-Guérin)',
    doseNumber: 1,
    totalDoses: 1,
    dueAgeMonths: 0,
    dueAgeLabel: 'At Birth',
    description:
      'WHO recommended vaccine at birth protecting against severe childhood tuberculosis meningitis and disseminated TB.',
    targetDisease: 'Tuberculosis (TB)',
    isMandatory: true,
  },

  // =========================================================================
  // 2 MONTHS (ACIP & WHO Primary Series)
  // =========================================================================
  {
    id: 'v-hepb-2',
    code: 'HepB',
    name: 'Hepatitis B (Dose 2)',
    doseNumber: 2,
    totalDoses: 3,
    dueAgeMonths: 2,
    dueAgeLabel: '1–2 Months',
    description:
      'Second dose of Hepatitis B series to build active immune antibodies.',
    targetDisease: 'Hepatitis B',
    isMandatory: true,
  },
  {
    id: 'v-dtap-1',
    code: 'DTaP',
    name: 'Diphtheria, Tetanus, Pertussis (Dose 1)',
    doseNumber: 1,
    totalDoses: 5,
    dueAgeMonths: 2,
    dueAgeLabel: '2 Months',
    description:
      'First dose protecting against Diphtheria pseudomembrane, Tetanus lockjaw, and Pertussis whooping cough.',
    targetDisease: 'Diphtheria, Tetanus, Pertussis',
    isMandatory: true,
  },
  {
    id: 'v-rv-1',
    code: 'RV',
    name: 'Rotavirus (Oral Dose 1)',
    doseNumber: 1,
    totalDoses: 3,
    dueAgeMonths: 2,
    dueAgeLabel: '2 Months',
    description:
      'Oral drops protecting against severe rotavirus gastroenteritis and infant dehydration.',
    targetDisease: 'Rotavirus Diarrhea',
    isMandatory: true,
  },
  {
    id: 'v-hib-1',
    code: 'Hib',
    name: 'Haemophilus influenzae type b (Dose 1)',
    doseNumber: 1,
    totalDoses: 4,
    dueAgeMonths: 2,
    dueAgeLabel: '2 Months',
    description:
      'Protects against Hib invasive bacterial meningitis, severe pneumonia, and epiglottitis.',
    targetDisease: 'Hib Bacterial Meningitis',
    isMandatory: true,
  },
  {
    id: 'v-pcv-1',
    code: 'PCV',
    name: 'Pneumococcal Conjugate (PCV15/20 Dose 1)',
    doseNumber: 1,
    totalDoses: 4,
    dueAgeMonths: 2,
    dueAgeLabel: '2 Months',
    description:
      'Protects against Streptococcus pneumoniae causing bacteremia, pneumonia, and acute otitis media.',
    targetDisease: 'Pneumococcal Disease & Sepsis',
    isMandatory: true,
  },
  {
    id: 'v-ipv-1',
    code: 'IPV',
    name: 'Inactivated Poliovirus (Dose 1)',
    doseNumber: 1,
    totalDoses: 4,
    dueAgeMonths: 2,
    dueAgeLabel: '2 Months',
    description:
      'Protects against poliovirus spinal paralysis and poliomyelitis disability.',
    targetDisease: 'Polio',
    isMandatory: true,
  },

  // =========================================================================
  // 4 MONTHS (ACIP & WHO Primary Series)
  // =========================================================================
  {
    id: 'v-dtap-2',
    code: 'DTaP',
    name: 'Diphtheria, Tetanus, Pertussis (Dose 2)',
    doseNumber: 2,
    totalDoses: 5,
    dueAgeMonths: 4,
    dueAgeLabel: '4 Months',
    description: 'Second dose of DTaP combination vaccine.',
    targetDisease: 'Diphtheria, Tetanus, Pertussis',
    isMandatory: true,
  },
  {
    id: 'v-rv-2',
    code: 'RV',
    name: 'Rotavirus (Oral Dose 2)',
    doseNumber: 2,
    totalDoses: 3,
    dueAgeMonths: 4,
    dueAgeLabel: '4 Months',
    description: 'Second dose of oral rotavirus immunization drops.',
    targetDisease: 'Rotavirus Diarrhea',
    isMandatory: true,
  },
  {
    id: 'v-hib-2',
    code: 'Hib',
    name: 'Haemophilus influenzae type b (Dose 2)',
    doseNumber: 2,
    totalDoses: 4,
    dueAgeMonths: 4,
    dueAgeLabel: '4 Months',
    description: 'Second dose of Hib conjugate vaccine.',
    targetDisease: 'Hib Bacterial Meningitis',
    isMandatory: true,
  },
  {
    id: 'v-pcv-2',
    code: 'PCV',
    name: 'Pneumococcal Conjugate (PCV15/20 Dose 2)',
    doseNumber: 2,
    totalDoses: 4,
    dueAgeMonths: 4,
    dueAgeLabel: '4 Months',
    description: 'Second dose of PCV conjugate vaccine.',
    targetDisease: 'Pneumococcal Disease & Sepsis',
    isMandatory: true,
  },
  {
    id: 'v-ipv-2',
    code: 'IPV',
    name: 'Inactivated Poliovirus (Dose 2)',
    doseNumber: 2,
    totalDoses: 4,
    dueAgeMonths: 4,
    dueAgeLabel: '4 Months',
    description: 'Second dose of Inactivated Polio Vaccine.',
    targetDisease: 'Polio',
    isMandatory: true,
  },

  // =========================================================================
  // 6 MONTHS (ACIP & WHO Primary Series & Seasonal)
  // =========================================================================
  {
    id: 'v-hepb-3',
    code: 'HepB',
    name: 'Hepatitis B (Dose 3)',
    doseNumber: 3,
    totalDoses: 3,
    dueAgeMonths: 6,
    dueAgeLabel: '6–18 Months',
    description: 'Final dose of Hepatitis B primary immunization series.',
    targetDisease: 'Hepatitis B',
    isMandatory: true,
  },
  {
    id: 'v-dtap-3',
    code: 'DTaP',
    name: 'Diphtheria, Tetanus, Pertussis (Dose 3)',
    doseNumber: 3,
    totalDoses: 5,
    dueAgeMonths: 6,
    dueAgeLabel: '6 Months',
    description: 'Third dose of DTaP combination vaccine.',
    targetDisease: 'Diphtheria, Tetanus, Pertussis',
    isMandatory: true,
  },
  {
    id: 'v-rv-3',
    code: 'RV',
    name: 'Rotavirus (Oral Dose 3)',
    doseNumber: 3,
    totalDoses: 3,
    dueAgeMonths: 6,
    dueAgeLabel: '6 Months',
    description:
      'Third dose of oral rotavirus drops (if 3-dose pentavalent formula).',
    targetDisease: 'Rotavirus Diarrhea',
    isMandatory: true,
  },
  {
    id: 'v-hib-3',
    code: 'Hib',
    name: 'Haemophilus influenzae type b (Dose 3)',
    doseNumber: 3,
    totalDoses: 4,
    dueAgeMonths: 6,
    dueAgeLabel: '6 Months',
    description: 'Third dose of Hib conjugate vaccine.',
    targetDisease: 'Hib Bacterial Meningitis',
    isMandatory: true,
  },
  {
    id: 'v-pcv-3',
    code: 'PCV',
    name: 'Pneumococcal Conjugate (PCV15/20 Dose 3)',
    doseNumber: 3,
    totalDoses: 4,
    dueAgeMonths: 6,
    dueAgeLabel: '6 Months',
    description: 'Third dose of PCV conjugate vaccine.',
    targetDisease: 'Pneumococcal Disease & Sepsis',
    isMandatory: true,
  },
  {
    id: 'v-ipv-3',
    code: 'IPV',
    name: 'Inactivated Poliovirus (Dose 3)',
    doseNumber: 3,
    totalDoses: 4,
    dueAgeMonths: 6,
    dueAgeLabel: '6–18 Months',
    description: 'Third dose of Polio vaccine.',
    targetDisease: 'Polio',
    isMandatory: true,
  },
  {
    id: 'v-flu-annual',
    code: 'Flu',
    name: 'Influenza (Seasonal Annual)',
    doseNumber: 1,
    totalDoses: 1,
    dueAgeMonths: 6,
    dueAgeLabel: '6 Months & Annual',
    description:
      'Annual seasonal flu vaccine recommended by CDC and AAP for all children 6 months and older.',
    targetDisease: 'Influenza A & B',
    isMandatory: false,
  },
  {
    id: 'v-covid-1',
    code: 'COVID-19',
    name: 'COVID-19 Updated Formula',
    doseNumber: 1,
    totalDoses: 1,
    dueAgeMonths: 6,
    dueAgeLabel: '6 Months & Up',
    description:
      'ACIP recommended updated formula protecting against severe pediatric hospitalization.',
    targetDisease: 'COVID-19 / SARS-CoV-2',
    isMandatory: false,
  },

  // =========================================================================
  // 12–15 MONTHS (ACIP & WHO Toddler Boosters)
  // =========================================================================
  {
    id: 'v-mmr-1',
    code: 'MMR',
    name: 'Measles, Mumps, Rubella (Dose 1)',
    doseNumber: 1,
    totalDoses: 2,
    dueAgeMonths: 12,
    dueAgeLabel: '12–15 Months',
    description:
      'First dose protecting against Measles high fever & pneumonia, Mumps parotitis, and Rubella congenital defects.',
    targetDisease: 'Measles, Mumps, Rubella',
    isMandatory: true,
  },
  {
    id: 'v-var-1',
    code: 'VAR',
    name: 'Varicella (Chickenpox Dose 1)',
    doseNumber: 1,
    totalDoses: 2,
    dueAgeMonths: 12,
    dueAgeLabel: '12–15 Months',
    description:
      'First dose protecting against Varicella-Zoster blisters, skin infections, and encephalitis.',
    targetDisease: 'Chickenpox',
    isMandatory: true,
  },
  {
    id: 'v-hepa-1',
    code: 'HepA',
    name: 'Hepatitis A (Dose 1)',
    doseNumber: 1,
    totalDoses: 2,
    dueAgeMonths: 12,
    dueAgeLabel: '12–23 Months',
    description:
      'First dose protecting against foodborne and contact-borne Hepatitis A acute liver inflammation.',
    targetDisease: 'Hepatitis A',
    isMandatory: true,
  },
  {
    id: 'v-pcv-4',
    code: 'PCV',
    name: 'Pneumococcal Conjugate (PCV15/20 Booster 4)',
    doseNumber: 4,
    totalDoses: 4,
    dueAgeMonths: 12,
    dueAgeLabel: '12–15 Months',
    description:
      'Fourth and final booster dose of Pneumococcal Conjugate vaccine.',
    targetDisease: 'Pneumococcal Disease & Sepsis',
    isMandatory: true,
  },
  {
    id: 'v-hib-4',
    code: 'Hib',
    name: 'Haemophilus influenzae type b (Booster 4)',
    doseNumber: 4,
    totalDoses: 4,
    dueAgeMonths: 12,
    dueAgeLabel: '12–15 Months',
    description: 'Fourth and final booster dose of Hib vaccine.',
    targetDisease: 'Hib Bacterial Meningitis',
    isMandatory: true,
  },

  // =========================================================================
  // 15–18 MONTHS (Toddler Boosters)
  // =========================================================================
  {
    id: 'v-dtap-4',
    code: 'DTaP',
    name: 'Diphtheria, Tetanus, Pertussis (Booster 4)',
    doseNumber: 4,
    totalDoses: 5,
    dueAgeMonths: 15,
    dueAgeLabel: '15–18 Months',
    description: 'Fourth dose of DTaP ensuring long-lasting toddler immunity.',
    targetDisease: 'Diphtheria, Tetanus, Pertussis',
    isMandatory: true,
  },
  {
    id: 'v-hepa-2',
    code: 'HepA',
    name: 'Hepatitis A (Dose 2)',
    doseNumber: 2,
    totalDoses: 2,
    dueAgeMonths: 18,
    dueAgeLabel: '18–24 Months',
    description:
      'Second and final dose given at least 6 months after dose 1 for lifelong Hepatitis A protection.',
    targetDisease: 'Hepatitis A',
    isMandatory: true,
  },

  // =========================================================================
  // 4–6 YEARS (Preschool & Kindergarten Entry)
  // =========================================================================
  {
    id: 'v-dtap-5',
    code: 'DTaP',
    name: 'Diphtheria, Tetanus, Pertussis (Dose 5)',
    doseNumber: 5,
    totalDoses: 5,
    dueAgeMonths: 48,
    dueAgeLabel: '4–6 Years',
    description:
      'Fifth and final childhood DTaP booster required prior to kindergarten and elementary school entry.',
    targetDisease: 'Diphtheria, Tetanus, Pertussis',
    isMandatory: true,
  },
  {
    id: 'v-ipv-4',
    code: 'IPV',
    name: 'Inactivated Poliovirus (Dose 4)',
    doseNumber: 4,
    totalDoses: 4,
    dueAgeMonths: 48,
    dueAgeLabel: '4–6 Years',
    description:
      'Fourth and final childhood Polio booster for long-term immunity.',
    targetDisease: 'Polio',
    isMandatory: true,
  },
  {
    id: 'v-mmr-2',
    code: 'MMR',
    name: 'Measles, Mumps, Rubella (Dose 2)',
    doseNumber: 2,
    totalDoses: 2,
    dueAgeMonths: 48,
    dueAgeLabel: '4–6 Years',
    description: 'Second dose of MMR ensuring 97%+ lifetime measles immunity.',
    targetDisease: 'Measles, Mumps, Rubella',
    isMandatory: true,
  },
  {
    id: 'v-var-2',
    code: 'VAR',
    name: 'Varicella (Chickenpox Dose 2)',
    doseNumber: 2,
    totalDoses: 2,
    dueAgeMonths: 48,
    dueAgeLabel: '4–6 Years',
    description:
      'Second dose of Chickenpox vaccine for complete childhood protection.',
    targetDisease: 'Chickenpox',
    isMandatory: true,
  },

  // =========================================================================
  // 9–12 YEARS (Adolescent ACIP & WHO Pre-Teen Vaccines)
  // =========================================================================
  {
    id: 'v-hpv-1',
    code: 'HPV',
    name: 'Human Papillomavirus (Dose 1)',
    doseNumber: 1,
    totalDoses: 2,
    dueAgeMonths: 108,
    dueAgeLabel: '9–12 Years',
    description:
      'First dose protecting against HPV-associated cervical, oropharyngeal, and genital cancers.',
    targetDisease: 'HPV Cancer Prevention',
    isMandatory: false,
  },
  {
    id: 'v-hpv-2',
    code: 'HPV',
    name: 'Human Papillomavirus (Dose 2)',
    doseNumber: 2,
    totalDoses: 2,
    dueAgeMonths: 114,
    dueAgeLabel: '6–12 Mos After Dose 1',
    description:
      'Second and final dose in the 2-dose series for adolescents initiating before age 15.',
    targetDisease: 'HPV Cancer Prevention',
    isMandatory: false,
  },
  {
    id: 'v-menacwy-1',
    code: 'MenACWY',
    name: 'Meningococcal Conjugate (Dose 1)',
    doseNumber: 1,
    totalDoses: 2,
    dueAgeMonths: 132,
    dueAgeLabel: '11–12 Years',
    description:
      'Protects against Neisseria meningitidis serogroups A, C, W, and Y causing deadly bloodstream infections.',
    targetDisease: 'Meningococcal Meningitis',
    isMandatory: true,
  },
  {
    id: 'v-tdap-booster',
    code: 'Tdap',
    name: 'Tetanus, Diphtheria, Pertussis Adolescent Booster',
    doseNumber: 1,
    totalDoses: 1,
    dueAgeMonths: 132,
    dueAgeLabel: '11–12 Years',
    description:
      'Adolescent booster given at age 11–12 to refresh waning pertussis and tetanus antibodies.',
    targetDisease: 'Tetanus, Diphtheria, Whooping Cough',
    isMandatory: true,
  },
];

/**
 * Calculates current clinical status for a vaccine based on the child's age in months and records.
 */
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
