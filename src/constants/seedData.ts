import { Child, ChildMilestoneRecord, ChildVaccineRecord, Medication, GrowthRecord, ChildToothRecord, DoctorVisit, SymptomLog } from '../types';

// Let's create an anchor date for a realistic 13-14 month toddler
// Assuming 2026 current date, birthDate ~ 14 months ago
const today = new Date();
const birthDateObj = new Date(today.getFullYear() - 1, today.getMonth() - 2, 12);
const birthDateStr = birthDateObj.toISOString().split('T')[0];

export const INITIAL_CHILD: Child = {
  id: 'child-liam-01',
  name: 'Liam Alexander',
  birthDate: birthDateStr,
  gender: 'boy',
  bloodType: 'O+',
  allergies: ['Amoxicillin (mild rash)', 'Eggs (mild)'],
  pediatricianName: 'Dr. Sarah Mitchell, MD',
  pediatricianPhone: '+1 (555) 234-5678',
  pediatricianClinic: 'St. Jude Pediatric Wellness Center',
  emergencyContact: 'Emma Alexander (Mother): +1 (555) 987-6543',
  avatarColor: '#0284C7',
};

export const INITIAL_MILESTONE_RECORDS: Record<string, ChildMilestoneRecord[]> = {
  'child-liam-01': [
    // 2 Months (All Achieved)
    { milestoneId: 'm-2m-soc-1', status: 'achieved', achievedDate: '2 Months' },
    { milestoneId: 'm-2m-soc-2', status: 'achieved', achievedDate: '2 Months' },
    { milestoneId: 'm-2m-lang-1', status: 'achieved', achievedDate: '2 Months' },
    { milestoneId: 'm-2m-cog-1', status: 'achieved', achievedDate: '2 Months' },
    { milestoneId: 'm-2m-mot-1', status: 'achieved', achievedDate: '2 Months' },
    { milestoneId: 'm-2m-mot-2', status: 'achieved', achievedDate: '2 Months' },

    // 4 Months (All Achieved)
    { milestoneId: 'm-4m-soc-1', status: 'achieved', achievedDate: '4 Months' },
    { milestoneId: 'm-4m-soc-2', status: 'achieved', achievedDate: '4 Months' },
    { milestoneId: 'm-4m-lang-1', status: 'achieved', achievedDate: '4 Months' },
    { milestoneId: 'm-4m-cog-1', status: 'achieved', achievedDate: '4 Months' },
    { milestoneId: 'm-4m-mot-1', status: 'achieved', achievedDate: '4 Months' },
    { milestoneId: 'm-4m-mot-2', status: 'achieved', achievedDate: '4 Months' },

    // 6 Months (All Achieved)
    { milestoneId: 'm-6m-soc-1', status: 'achieved', achievedDate: '6 Months' },
    { milestoneId: 'm-6m-lang-1', status: 'achieved', achievedDate: '6 Months' },
    { milestoneId: 'm-6m-cog-1', status: 'achieved', achievedDate: '6 Months' },
    { milestoneId: 'm-6m-mot-1', status: 'achieved', achievedDate: '6 Months' },
    { milestoneId: 'm-6m-mot-2', status: 'achieved', achievedDate: '6 Months' },
    { milestoneId: 'm-6m-mot-3', status: 'achieved', achievedDate: '6 Months' },

    // 9 Months
    { milestoneId: 'm-9m-soc-1', status: 'achieved', achievedDate: '9 Months' },
    { milestoneId: 'm-9m-lang-1', status: 'achieved', achievedDate: '9 Months' },
    { milestoneId: 'm-9m-lang-2', status: 'achieved', achievedDate: '9 Months' },
    { milestoneId: 'm-9m-cog-1', status: 'achieved', achievedDate: '9 Months' },
    { milestoneId: 'm-9m-mot-1', status: 'achieved', achievedDate: '9 Months' },
    { milestoneId: 'm-9m-mot-2', status: 'achieved', achievedDate: '9 Months' },

    // 12 Months
    { milestoneId: 'm-12m-soc-1', status: 'achieved', achievedDate: '12 Months' },
    { milestoneId: 'm-12m-lang-1', status: 'achieved', achievedDate: '12 Months' },
    { milestoneId: 'm-12m-lang-2', status: 'achieved', achievedDate: '12 Months', notes: 'Says mama and dada clearly!' },
    { milestoneId: 'm-12m-cog-1', status: 'achieved', achievedDate: '12 Months' },
    { milestoneId: 'm-12m-mot-1', status: 'achieved', achievedDate: '11 Months' },
    { milestoneId: 'm-12m-mot-2', status: 'achieved', achievedDate: '12 Months' },
    { milestoneId: 'm-12m-mot-3', status: 'achieved', achievedDate: '11 Months' },

    // 15 Months (In progress)
    { milestoneId: 'm-15m-soc-1', status: 'achieved', achievedDate: '13 Months' },
    { milestoneId: 'm-15m-lang-1', status: 'in_progress', notes: 'Trying "ba" for ball and "woof" for dog' },
    { milestoneId: 'm-15m-cog-1', status: 'in_progress' },
    { milestoneId: 'm-15m-mot-1', status: 'achieved', achievedDate: '13 Months', notes: 'First 5 independent steps!' },
  ],
};

export const INITIAL_VACCINE_RECORDS: Record<string, ChildVaccineRecord[]> = {
  'child-liam-01': [
    // Birth
    { vaccineId: 'v-hepb-1', status: 'completed', administeredDate: '2025-08-12', clinic: 'St. Jude Maternity Hospital', batchLot: 'HPB-9021' },
    // 2 Months
    { vaccineId: 'v-hepb-2', status: 'completed', administeredDate: '2025-10-15', clinic: 'St. Jude Pediatrics', batchLot: 'HPB-9442' },
    { vaccineId: 'v-dtap-1', status: 'completed', administeredDate: '2025-10-15', clinic: 'St. Jude Pediatrics', batchLot: 'DTP-3810' },
    { vaccineId: 'v-rv-1', status: 'completed', administeredDate: '2025-10-15', clinic: 'St. Jude Pediatrics', batchLot: 'RV-1029' },
    { vaccineId: 'v-hib-1', status: 'completed', administeredDate: '2025-10-15', clinic: 'St. Jude Pediatrics', batchLot: 'HIB-4401' },
    { vaccineId: 'v-pcv-1', status: 'completed', administeredDate: '2025-10-15', clinic: 'St. Jude Pediatrics', batchLot: 'PCV-8231' },
    { vaccineId: 'v-ipv-1', status: 'completed', administeredDate: '2025-10-15', clinic: 'St. Jude Pediatrics', batchLot: 'IPV-6602' },
    // 4 Months
    { vaccineId: 'v-dtap-2', status: 'completed', administeredDate: '2025-12-18', clinic: 'St. Jude Pediatrics', batchLot: 'DTP-4192' },
    { vaccineId: 'v-rv-2', status: 'completed', administeredDate: '2025-12-18', clinic: 'St. Jude Pediatrics', batchLot: 'RV-2041' },
    { vaccineId: 'v-hib-2', status: 'completed', administeredDate: '2025-12-18', clinic: 'St. Jude Pediatrics', batchLot: 'HIB-4912' },
    { vaccineId: 'v-pcv-2', status: 'completed', administeredDate: '2025-12-18', clinic: 'St. Jude Pediatrics', batchLot: 'PCV-8941' },
    { vaccineId: 'v-ipv-2', status: 'completed', administeredDate: '2025-12-18', clinic: 'St. Jude Pediatrics', batchLot: 'IPV-7001' },
    // 6 Months
    { vaccineId: 'v-dtap-3', status: 'completed', administeredDate: '2026-02-20', clinic: 'St. Jude Pediatrics', batchLot: 'DTP-5021' },
    { vaccineId: 'v-hib-3', status: 'completed', administeredDate: '2026-02-20', clinic: 'St. Jude Pediatrics', batchLot: 'HIB-5511' },
    { vaccineId: 'v-pcv-3', status: 'completed', administeredDate: '2026-02-20', clinic: 'St. Jude Pediatrics', batchLot: 'PCV-9310' },
    { vaccineId: 'v-ipv-3', status: 'completed', administeredDate: '2026-02-20', clinic: 'St. Jude Pediatrics', batchLot: 'IPV-7420' },
    { vaccineId: 'v-flu-annual', status: 'completed', administeredDate: '2026-02-20', clinic: 'St. Jude Pediatrics', batchLot: 'FLU-2026' },
    // 12 Months (Due Now / Next)
    { vaccineId: 'v-mmr-1', status: 'due', notes: 'Scheduled for 14-month well visit' },
    { vaccineId: 'v-var-1', status: 'due' },
    { vaccineId: 'v-hepa-1', status: 'due' },
    { vaccineId: 'v-pcv-4', status: 'due' },
    { vaccineId: 'v-hib-4', status: 'due' },
  ],
};

export const INITIAL_MEDICATIONS: Medication[] = [
  {
    id: 'med-vit-d',
    childId: 'child-liam-01',
    name: 'Vitamin D3 Drops',
    dosage: '400 IU (1 drop)',
    frequency: 'Once daily in the morning',
    route: 'Drops',
    reason: 'Bone development & healthy immune system support',
    startDate: '2025-09-01',
    isActive: true,
    notes: 'Give directly on spoon or mix with milk',
    lastDoseTime: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
    doseHistory: [
      {
        id: 'dh-1',
        timestamp: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
        givenBy: 'Emma (Mom)',
        notes: 'Taken with breakfast',
      },
    ],
  },
  {
    id: 'med-tylenol-infant',
    childId: 'child-liam-01',
    name: 'Infant Acetaminophen (Tylenol)',
    dosage: '2.5 ml (80mg)',
    frequency: 'Every 4–6 hours as needed',
    route: 'Oral',
    reason: 'Teething discomfort & fever relief',
    startDate: '2026-04-10',
    isActive: true,
    notes: 'Do not exceed 4 doses in 24 hours. Check temperature first.',
    lastDoseTime: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
    doseHistory: [
      {
        id: 'dh-2',
        timestamp: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
        givenBy: 'Liam (Dad)',
        notes: 'Lower canine teething pain before bedtime',
      },
    ],
  },
];

export const INITIAL_GROWTH_RECORDS: GrowthRecord[] = [
  {
    id: 'growth-1',
    childId: 'child-liam-01',
    date: '2025-08-12',
    weightKg: 3.4,
    heightCm: 50.0,
    headCircumferenceCm: 35.0,
    notes: 'Birth measurement. APGAR 9/10.',
  },
  {
    id: 'growth-2',
    childId: 'child-liam-01',
    date: '2025-10-15',
    weightKg: 5.6,
    heightCm: 58.5,
    headCircumferenceCm: 39.2,
    notes: '2-Month checkup. Healthy weight gain trajectory.',
  },
  {
    id: 'growth-3',
    childId: 'child-liam-01',
    date: '2025-12-18',
    weightKg: 7.2,
    heightCm: 64.0,
    headCircumferenceCm: 42.1,
    notes: '4-Month checkup. Double birth weight achieved!',
  },
  {
    id: 'growth-4',
    childId: 'child-liam-01',
    date: '2026-02-20',
    weightKg: 8.5,
    heightCm: 68.5,
    headCircumferenceCm: 44.0,
    notes: '6-Month checkup. 65th percentile weight.',
  },
  {
    id: 'growth-5',
    childId: 'child-liam-01',
    date: '2026-05-15',
    weightKg: 9.8,
    heightCm: 75.0,
    headCircumferenceCm: 46.0,
    notes: '9-Month checkup. Crawling actively.',
  },
  {
    id: 'growth-6',
    childId: 'child-liam-01',
    date: '2026-08-14',
    weightKg: 10.6,
    heightCm: 79.5,
    headCircumferenceCm: 47.2,
    notes: '12-Month milestone visit. Standing and cruising.',
  },
];

export const INITIAL_TEETH_RECORDS: Record<string, ChildToothRecord[]> = {
  'child-liam-01': [
    { toothId: 'lower_central_left', isErupted: true, eruptedDate: '2026-01-20', notes: 'First tooth! Came through at 5.5 months.' },
    { toothId: 'lower_central_right', isErupted: true, eruptedDate: '2026-02-02', notes: 'Second tooth.' },
    { toothId: 'upper_central_left', isErupted: true, eruptedDate: '2026-04-10' },
    { toothId: 'upper_central_right', isErupted: true, eruptedDate: '2026-04-18' },
    { toothId: 'upper_lateral_left', isErupted: true, eruptedDate: '2026-06-05' },
    { toothId: 'upper_lateral_right', isErupted: true, eruptedDate: '2026-06-22' },
  ],
};

export const INITIAL_VISITS: DoctorVisit[] = [
  {
    id: 'visit-1',
    childId: 'child-liam-01',
    date: '2026-08-14',
    reason: '12-Month Well-Child Checkup',
    pediatricianName: 'Dr. Sarah Mitchell, MD',
    clinic: 'St. Jude Pediatric Wellness Center',
    weightKg: 10.6,
    heightCm: 79.5,
    diagnosis: 'Healthy, active infant meeting all developmental milestones.',
    instructions: 'Switch to whole milk or fortified plant milk. Continue Vitamin D. Schedule 15-month visit and vaccines.',
    followUpDate: '2026-11-15',
  },
  {
    id: 'visit-2',
    childId: 'child-liam-01',
    date: '2026-06-10',
    reason: 'Mild Fever & Ear Pulling',
    pediatricianName: 'Dr. Sarah Mitchell, MD',
    clinic: 'St. Jude Pediatric Wellness Center',
    weightKg: 10.1,
    heightCm: 77.2,
    diagnosis: 'Mild acute otitis media (left ear).',
    instructions: 'Warm compress, infant acetaminophen for pain. Resolved within 4 days.',
  },
];

export const INITIAL_SYMPTOMS: SymptomLog[] = [
  {
    id: 'symp-1',
    childId: 'child-liam-01',
    timestamp: '2026-06-09T20:15:00Z',
    symptomType: 'Fever',
    severity: 'Moderate',
    temperatureC: 38.4,
    notes: 'Tugged at left ear, fussy before bed. Gave 2.5ml acetaminophen.',
    resolved: true,
  },
];
