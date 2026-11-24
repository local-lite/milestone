export type Gender = 'boy' | 'girl' | 'other';

export type ChildRole = 'owner' | 'editor' | 'viewer';

export type FamilyRole = 'owner' | 'parent' | 'caregiver' | 'kid';

export interface PendingFamily {
  id: string;
  name: string;
  inviteCode: string;
  role: FamilyRole;
  requestedAt: number;
}

export interface Family {
  id: string;
  name: string;
  ownerId: string;
  inviteCode: string;
  createdAt: number;
}

export interface FamilyMember {
  userId: string;
  displayName: string;
  email?: string;
  role: FamilyRole;
  joinedAt: number;
  status?: 'active' | 'pending' | 'declined';
  isSelf?: boolean;
}

export interface FamilyDoctor {
  id: string;
  familyId?: string;
  name: string;
  specialty?: string; // e.g. "Pediatrician", "Family Doctor", "Dentist", "ENT", etc.
  clinic?: string;
  phone?: string;
  email?: string;
  address?: string;
  isPrimary?: boolean;
  notes?: string;
}

export interface Child {
  id: string;
  name: string;
  birthDate: string; // ISO date string: YYYY-MM-DD
  gender: Gender;
  bloodType?: string;
  allergies?: string[];
  pediatricianName?: string; // Legacy/fallback field
  pediatricianPhone?: string; // Legacy/fallback field
  pediatricianClinic?: string; // Legacy/fallback field
  emergencyContact?: string;
  avatarColor: string;
  photoUri?: string;
  isActive?: boolean;
  role?: ChildRole;
  familyId?: string;
}

export type MilestoneCategory = 'motor' | 'cognitive' | 'language' | 'social';

export type MilestoneStatus = 'achieved' | 'in_progress' | 'not_yet';

export interface MilestoneDefinition {
  id: string;
  ageMonthTier: number; // e.g. 2, 4, 6, 9, 12, 15, 18, 24, 36, 48, 60
  ageTierLabel: string; // e.g. "2 Months", "1 Year"
  category: MilestoneCategory;
  title: string;
  description: string;
  redFlagWarning?: string; // e.g. "Consult pediatrician if..."
}

export interface ChildMilestoneRecord {
  milestoneId: string;
  status: MilestoneStatus;
  achievedDate?: string;
  notes?: string;
}

export type VaccineStatus = 'completed' | 'due' | 'upcoming' | 'delayed';

export interface VaccineDefinition {
  id: string;
  code: string; // e.g. "HepB", "DTaP", "MMR"
  name: string; // e.g. "Hepatitis B"
  doseNumber: number; // e.g. 1, 2, 3
  totalDoses: number;
  dueAgeMonths: number; // Months from birth: 0 for birth, 2, 4, 6, 12, 15, etc.
  dueAgeLabel: string; // "At Birth", "2 Months", "4 Months", etc.
  description: string;
  targetDisease: string;
  isMandatory: boolean;
}

export interface ChildVaccineRecord {
  vaccineId: string;
  administeredDate?: string;
  administeredBy?: string;
  clinic?: string;
  batchLot?: string;
  notes?: string;
  status: VaccineStatus;
}

export interface DoseRecord {
  id: string;
  timestamp: string;
  givenBy?: string;
  notes?: string;
}

export interface Medication {
  id: string;
  childId: string;
  name: string;
  dosage: string; // e.g. "5 ml", "250 mg"
  frequency: string; // e.g. "Twice a day", "Every 6 hours as needed"
  route: 'Oral' | 'Drops' | 'Topical' | 'Inhaler' | 'Other';
  reason: string; // e.g. "Ear infection", "Vitamin D Supplement"
  startDate: string;
  endDate?: string;
  isActive: boolean;
  notes?: string;
  lastDoseTime?: string;
  doseHistory: DoseRecord[];
}

export interface GrowthRecord {
  id: string;
  childId: string;
  date: string;
  weightKg?: number; // e.g. 9.4
  heightCm?: number; // e.g. 76.5
  headCircumferenceCm?: number; // e.g. 45.2
  notes?: string;
}

export type ToothPosition =
  | 'upper_central_left'
  | 'upper_central_right'
  | 'upper_lateral_left'
  | 'upper_lateral_right'
  | 'upper_canine_left'
  | 'upper_canine_right'
  | 'upper_first_molar_left'
  | 'upper_first_molar_right'
  | 'upper_second_molar_left'
  | 'upper_second_molar_right'
  | 'lower_central_left'
  | 'lower_central_right'
  | 'lower_lateral_left'
  | 'lower_lateral_right'
  | 'lower_canine_left'
  | 'lower_canine_right'
  | 'lower_first_molar_left'
  | 'lower_first_molar_right'
  | 'lower_second_molar_left'
  | 'lower_second_molar_right';

export interface ToothDefinition {
  id: ToothPosition;
  name: string;
  jaw: 'upper' | 'lower';
  side: 'left' | 'right';
  typicalEruptionMonthRange: [number, number]; // e.g. [6, 10]
}

export interface ChildToothRecord {
  toothId: ToothPosition;
  isErupted: boolean;
  eruptedDate?: string;
  notes?: string;
}

export interface DoctorVisit {
  id: string;
  childId: string;
  date: string;
  reason: string; // e.g. "12-Month Well-Child Visit", "Fever & Earache"
  pediatricianName: string;
  clinic: string;
  weightKg?: number;
  heightCm?: number;
  diagnosis?: string;
  instructions?: string;
  followUpDate?: string;
}

export interface SymptomLog {
  id: string;
  childId: string;
  timestamp: string;
  symptomType:
    | 'Fever'
    | 'Cough'
    | 'Rash'
    | 'Vomiting'
    | 'Diarrhea'
    | 'Pain/Fussiness'
    | 'Other';
  severity: 'Mild' | 'Moderate' | 'Severe';
  temperatureC?: number; // For fever tracking
  notes: string;
  resolved: boolean;
}
