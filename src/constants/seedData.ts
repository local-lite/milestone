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
  ToothPosition,
} from '../types';

const monthsAgo = (m: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() - m);
  return d.toISOString().split('T')[0];
};
const daysAgoIso = (days: number) =>
  new Date(Date.now() - days * 86_400_000).toISOString();

export const INITIAL_CHILD_ID = 'e7b0d244-15c4-42b7-a36a-6ebc41df2a10';

export const INITIAL_CHILD: Child = {
  id: INITIAL_CHILD_ID,
  name: 'Kim Alexandra',
  birthDate: monthsAgo(14),
  gender: 'boy',
  bloodType: 'O+',
  allergies: ['Peanuts (Mild sensitivity)', 'Amoxicillin (Mild rash)'],
  pediatricianName: 'Dr. Elena Rostova, MD',
  pediatricianPhone: '+1 (555) 234-8910',
  pediatricianClinic: 'St. Jude Children’s Clinic',
  emergencyContact: 'David — +1 (555) 987-6543',
  avatarColor: '#0284C7',
  isActive: true,
  role: 'owner',
  familyId: 'fam_local_default',
};

export const INITIAL_DOCTORS: FamilyDoctor[] = [
  {
    id: 'doc-1',
    familyId: 'fam_local_default',
    name: 'Dr. Elena Rostova, MD',
    specialty: 'Pediatrician',
    clinic: 'St. Jude Children’s Clinic',
    phone: '+1 (555) 234-8910',
    email: 'e.rostova@stjudeclinic.org',
    address: '450 Medical Plaza, Suite 300',
    isPrimary: true,
    notes: 'Primary doctor since birth. Walk-in hours 8am–10am.',
  },
  {
    id: 'doc-2',
    familyId: 'fam_local_default',
    name: 'Dr. Marcus Chen, DDS',
    specialty: 'Kids Dentist',
    clinic: 'Bright Smiles Dental',
    phone: '+1 (555) 392-1140',
    isPrimary: false,
    notes: 'First dental checkup scheduled at 18 months.',
  },
];

const ACHIEVED_MILESTONES: [string, number][] = [
  ['m-2m-soc-1', 12], ['m-2m-soc-2', 12], ['m-2m-lang-1', 12], ['m-2m-cog-1', 12], ['m-2m-mot-1', 12], ['m-2m-mot-2', 12],
  ['m-4m-soc-1', 10], ['m-4m-soc-2', 10], ['m-4m-lang-1', 10], ['m-4m-cog-1', 10], ['m-4m-mot-1', 10], ['m-4m-mot-2', 10],
  ['m-6m-soc-1', 8], ['m-6m-lang-1', 8], ['m-6m-cog-1', 8], ['m-6m-mot-1', 8], ['m-6m-mot-2', 8], ['m-6m-mot-3', 8],
  ['m-9m-soc-1', 5], ['m-9m-lang-1', 5], ['m-9m-lang-2', 5], ['m-9m-cog-1', 5], ['m-9m-mot-1', 5], ['m-9m-mot-2', 5],
  ['m-12m-soc-1', 2], ['m-12m-lang-1', 2], ['m-12m-lang-2', 2], ['m-12m-cog-1', 2], ['m-12m-mot-1', 2], ['m-12m-mot-2', 2], ['m-12m-mot-3', 2],
  ['m-15m-soc-1', 1], ['m-15m-lang-1', 1], ['m-15m-mot-1', 1],
];

export const INITIAL_MILESTONE_RECORDS: Record<string, ChildMilestoneRecord[]> = {
  [INITIAL_CHILD_ID]: [
    ...ACHIEVED_MILESTONES.map(([milestoneId, m]) => ({
      milestoneId,
      status: 'achieved' as const,
      achievedDate: monthsAgo(m),
    })),
    { milestoneId: 'm-15m-cog-1', status: 'in_progress' },
  ],
};

const COMPLETED_VACCINES: [string, number][] = [
  ['v-hepb-1', 14], ['v-bcg', 14],
  ['v-hepb-2', 12], ['v-dtap-1', 12], ['v-rv-1', 12], ['v-hib-1', 12], ['v-pcv-1', 12], ['v-ipv-1', 12],
  ['v-dtap-2', 10], ['v-rv-2', 10], ['v-hib-2', 10], ['v-pcv-2', 10], ['v-ipv-2', 10],
  ['v-hepb-3', 8], ['v-dtap-3', 8], ['v-rv-3', 8], ['v-hib-3', 8], ['v-pcv-3', 8], ['v-ipv-3', 8], ['v-flu-annual', 6],
  ['v-mmr-1', 2],
];

export const INITIAL_VACCINE_RECORDS: Record<string, ChildVaccineRecord[]> = {
  [INITIAL_CHILD_ID]: [
    ...COMPLETED_VACCINES.map(([vaccineId, m]) => ({
      vaccineId,
      status: 'completed' as const,
      administeredDate: monthsAgo(m),
      clinic: 'St. Jude Children’s Clinic',
    })),
    { vaccineId: 'v-var-1', status: 'due' },
    { vaccineId: 'v-hepa-1', status: 'due' },
    { vaccineId: 'v-pcv-4', status: 'due' },
    { vaccineId: 'v-hib-4', status: 'due' },
  ],
};

export const INITIAL_MEDICATIONS: Medication[] = [
  {
    id: 'med-1',
    childId: INITIAL_CHILD_ID,
    name: 'Vitamin D3 Infant Drops',
    dosage: '400 IU (1 mL)',
    frequency: 'Once daily (morning)',
    route: 'Drops',
    reason: 'Daily vitamin supplement',
    startDate: monthsAgo(13),
    isActive: true,
    notes: 'Give with morning milk or breakfast.',
    lastDoseTime: daysAgoIso(0),
    doseHistory: [
      { id: 'd-1', timestamp: daysAgoIso(0), givenBy: 'Mom' },
      { id: 'd-2', timestamp: daysAgoIso(1), givenBy: 'Dad' },
    ],
  },
  {
    id: 'med-2',
    childId: INITIAL_CHILD_ID,
    name: 'Children’s Acetaminophen',
    dosage: '3.75 mL (120 mg)',
    frequency: 'Every 4–6 hours as needed',
    route: 'Oral',
    reason: 'Teething discomfort / mild fever',
    startDate: monthsAgo(2),
    isActive: true,
    notes: 'Do not exceed 5 doses in 24 hours.',
    doseHistory: [],
  },
];

export const INITIAL_GROWTH_RECORDS: GrowthRecord[] = [
  { id: 'g-1', childId: INITIAL_CHILD_ID, date: monthsAgo(14), weightKg: 3.4, heightCm: 50.2, headCircumferenceCm: 34.5, notes: 'Birth' },
  { id: 'g-2', childId: INITIAL_CHILD_ID, date: monthsAgo(12), weightKg: 5.5, heightCm: 58.1, headCircumferenceCm: 39.0, notes: '2-month checkup' },
  { id: 'g-3', childId: INITIAL_CHILD_ID, date: monthsAgo(8), weightKg: 7.9, heightCm: 67.5, headCircumferenceCm: 43.2, notes: '6-month checkup' },
  { id: 'g-4', childId: INITIAL_CHILD_ID, date: monthsAgo(5), weightKg: 8.9, heightCm: 72.0, headCircumferenceCm: 45.0, notes: '9-month checkup' },
  { id: 'g-5', childId: INITIAL_CHILD_ID, date: monthsAgo(2), weightKg: 9.8, heightCm: 76.2, headCircumferenceCm: 46.2, notes: '12-month checkup' },
];

const ERUPTED_TEETH: [ToothPosition, number][] = [
  ['lower_central_left', 7],
  ['lower_central_right', 6],
  ['upper_central_left', 5],
  ['upper_central_right', 5],
  ['upper_lateral_left', 3],
  ['upper_lateral_right', 3],
  ['lower_lateral_left', 2],
  ['lower_lateral_right', 1],
];

export const INITIAL_TEETH_RECORDS: Record<string, ChildToothRecord[]> = {
  [INITIAL_CHILD_ID]: ERUPTED_TEETH.map(([toothId, m]) => ({
    toothId,
    isErupted: true,
    eruptedDate: monthsAgo(m),
  })),
};

export const INITIAL_VISITS: DoctorVisit[] = [
  {
    id: 'v-1',
    childId: INITIAL_CHILD_ID,
    date: monthsAgo(2),
    reason: '12-Month Well-Child Checkup',
    pediatricianName: 'Dr. Elena Rostova, MD',
    clinic: 'St. Jude Children’s Clinic',
    weightKg: 9.8,
    heightCm: 76.2,
    diagnosis: 'Healthy growth and development',
    instructions: 'Transition to whole milk; next checkup at 15 months.',
    followUpDate: monthsAgo(-1),
  },
];

export const INITIAL_SYMPTOMS: SymptomLog[] = [
  {
    id: 's-1',
    childId: INITIAL_CHILD_ID,
    timestamp: daysAgoIso(4),
    symptomType: 'Fever',
    severity: 'Mild',
    temperatureC: 37.9,
    notes: 'Mild warmth and drooling from teething. Eating and playing normally.',
    resolved: true,
  },
];
