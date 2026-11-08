import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { AccessProvider, MilestoneAccessEvaluator } from '../access';
import {
  AUTH_PROVIDERS,
  gitHubAuthClient,
  googleAuthClient,
  isSessionExpiredError,
  microsoftAuthClient,
  onSessionExpired,
  type GitHubUser,
  type GoogleUser,
  type MicrosoftUser,
} from '../auth';
import { ProgressIndicator } from '../components/ProgressIndicator';
import { type AppTheme, type AppThemeColors, type ThemeMode } from '../constants/theme';
import { isCloudSyncConfigured, resetSyncClientCache, setActiveDatabaseUser, stopSyncClient } from '../db';
import { useUserData } from '../hooks';
import { useFamily } from '../hooks/useFamily';
import {
  createCloudBackup,
  deleteCloudBackup,
  getBackupPreferences,
  listCloudBackups,
  restoreCloudBackup,
  setBackupEnabled,
  setDriveProvider,
  type CloudBackupFile,
  type DriveProvider,
} from '../services/backupService';
import {
  cancelMedicationReminders,
  cancelMilestoneCheckins,
  requestNotificationPermissions,
  scheduleMedicationReminders,
  scheduleMilestoneCheckins,
  sendMedicationActivationNudge,
  sendMilestoneActivationNudge,
} from '../services/notificationService';
import { exportDatabaseToJson, type ExportResult } from '../services/exportService';
import {
  getDoseRemindersSync,
  getHeightUnitSync,
  getMilestoneRemindersSync,
  getTempUnitSync,
  getWeightUnitSync,
  getCloudSyncEnabledSync,
  setCloudSyncEnabledSync,
  setDoseRemindersSync,
  setHeightUnitSync,
  setMilestoneRemindersSync,
  setTempUnitSync,
  setWeightUnitSync,
  type HeightUnit,
  type TemperatureUnit,
  type WeightUnit,
} from '../services/settingsService';
import {
  Child,
  ChildMilestoneRecord,
  ChildRole,
  ChildToothRecord,
  ChildVaccineRecord,
  DoctorVisit,
  Family,
  FamilyDoctor,
  FamilyMember,
  FamilyRole,
  GrowthRecord,
  Medication,
  MilestoneStatus,
  PendingFamily,
  SymptomLog,
  ToothPosition,
  VaccineStatus,
} from '../types';
import { AgeBreakdown, computeAge } from '../utils/age';
import { useTheme } from './ThemeContext';

export type { HeightUnit, TemperatureUnit, WeightUnit };

export type AuthProviderType = 'google' | 'microsoft' | 'github' | 'demo';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  picture?: string | null;
  provider: AuthProviderType;
}

// Re-export utility functions, types, and hooks for component consumers
export { computeAge, useUserData };
export type { AgeBreakdown, CloudBackupFile, DriveProvider };

interface AppContextValue {

  isLoading: boolean;
  childrenList: Child[];
  activeChild: Child | null;
  activeChildId: string;
  activeAge: AgeBreakdown;
  setActiveChildId: (id: string) => void;
  addChild: (childData: Omit<Child, 'id'>) => Child;
  updateChild: (id: string, updates: Partial<Child>) => void;
  deleteChild: (id: string) => void;

  // Access Control & RBAC (native-access-control)
  accessGuard: MilestoneAccessEvaluator;
  activeRole: ChildRole;
  can: (action: string, subject: string, context?: any) => boolean;
  cannot: (action: string, subject: string, context?: any) => boolean;
  hasRole: (role: ChildRole | ChildRole[] | string) => boolean;

  // Milestones
  milestoneRecords: ChildMilestoneRecord[];
  setMilestoneStatus: (milestoneId: string, status: MilestoneStatus, notes?: string, achievedDate?: string) => void;

  // Vaccines
  vaccineRecords: ChildVaccineRecord[];
  setVaccineStatus: (
    vaccineId: string,
    status: VaccineStatus,
    details?: { administeredDate?: string; clinic?: string; batchLot?: string; notes?: string }
  ) => void;

  // Medications
  medications: Medication[];
  addMedication: (med: Omit<Medication, 'id' | 'childId' | 'doseHistory'>) => void;
  toggleMedicationActive: (id: string) => void;
  logMedicationDose: (medId: string, notes?: string, givenBy?: string, timestamp?: string) => void;
  deleteMedication: (id: string) => void;

  // Growth
  growthRecords: GrowthRecord[];
  addGrowthRecord: (record: Omit<GrowthRecord, 'id' | 'childId'>) => void;
  deleteGrowthRecord: (id: string) => void;

  // Teeth
  teethRecords: ChildToothRecord[];
  toggleToothErupted: (toothId: ToothPosition, eruptedDate?: string, notes?: string) => void;

  // Doctor Visits
  doctorVisits: DoctorVisit[];
  addDoctorVisit: (visit: Omit<DoctorVisit, 'id' | 'childId'>) => void;
  deleteDoctorVisit: (id: string) => void;

  // Symptoms
  symptomLogs: SymptomLog[];
  addSymptomLog: (log: Omit<SymptomLog, 'id' | 'childId'>) => void;
  toggleSymptomResolved: (id: string) => void;

  // Family Doctors
  doctors: FamilyDoctor[];
  primaryDoctor: FamilyDoctor | undefined;
  addDoctor: (doctor: Omit<FamilyDoctor, 'id'>) => void;
  updateDoctor: (id: string, updates: Partial<FamilyDoctor>) => void;
  deleteDoctor: (id: string) => void;
  setPrimaryDoctor: (id: string) => void;

  // Reset & Export
  resetToSampleData: () => Promise<void>;
  clearDemoData: () => Promise<void>;
  exportAllDataAsJson: () => Promise<ExportResult>;

  // Family & Household Sharing
  isCloudSyncEnabled: boolean;
  setCloudSyncEnabled: (enabled: boolean) => Promise<void>;
  family: Family | null;
  familyRole: FamilyRole;
  familyMembers: FamilyMember[];
  pendingMembers: FamilyMember[];
  pendingFamily: PendingFamily | null;
  isLoadingFamily: boolean;
  refreshFamily: () => Promise<void>;
  joinExistingFamily: (code: string, displayName?: string, role?: 'parent' | 'caregiver' | 'kid') => Promise<{ success: boolean; familyId?: string; name?: string; role?: FamilyRole; alreadyMember?: boolean; pendingApproval?: boolean; message?: string; error?: string }>;
  removeFamilyMember: (userId: string) => Promise<boolean>;
  approveFamilyMember: (userId: string) => Promise<boolean>;
  declineFamilyMember: (userId: string) => Promise<boolean>;
  updateFamilyName: (name: string) => Promise<boolean>;
  sendInviteViaEmail: (recipientEmail: string, customMessage?: string) => Promise<{ success: boolean; simulated?: boolean; message?: string; error?: string }>;

  // Multi-Provider Auth (Google, Microsoft/OneDrive, GitHub, Demo)
  currentUser: AppUser | null;
  isSignedIn: boolean;
  isLoadingAuth: boolean;
  authError: Error | null;
  authProvider: AuthProviderType | null;

  signInWithGoogle: () => Promise<GoogleUser | null>;
  signInWithMicrosoft: () => Promise<MicrosoftUser | null>;
  signInWithOneDrive: () => Promise<MicrosoftUser | null>;
  signInWithGitHub: () => Promise<GitHubUser | null>;
  signInAsDemoUser: () => Promise<AppUser>;
  signOut: () => Promise<void>;

  // Theme & Appearance (react-native-paper MD3)
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  isDark: boolean;
  theme: AppTheme;
  colors: AppThemeColors;

  // Cloud Backup & Drive Sync (.db database vault)
  isBackupEnabled: boolean;
  driveProvider: DriveProvider;
  lastBackupTime: string | null;
  lastBackupFileName: string | null;
  isBackingUp: boolean;
  isRestoring: boolean;
  toggleBackupEnabled: (enabled: boolean) => Promise<void>;
  changeDriveProvider: (provider: DriveProvider) => Promise<void>;
  triggerBackup: () => Promise<{ fileName: string; timestamp: string }>;
  fetchBackupsList: () => Promise<CloudBackupFile[]>;
  restoreBackup: (fileIdOrName: string) => Promise<void>;
  deleteBackup: (fileIdOrName: string) => Promise<void>;

  // Simple Settings & Units (expo-secure-store)
  weightUnit: WeightUnit;
  setWeightUnit: (unit: WeightUnit) => void;
  heightUnit: HeightUnit;
  setHeightUnit: (unit: HeightUnit) => void;
  tempUnit: TemperatureUnit;
  setTempUnit: (unit: TemperatureUnit) => void;
  doseReminders: boolean;
  setDoseReminders: (enabled: boolean) => Promise<boolean>;
  milestoneReminders: boolean;
  setMilestoneReminders: (enabled: boolean) => Promise<boolean>;
  triggerMedicationNudge: () => Promise<string | null>;
  triggerMilestoneNudge: () => Promise<string | null>;

  // Backward-compatibility aliases
  googleUser: GoogleUser | null;
  isGoogleSignedIn: boolean;
  isGoogleLoading: boolean;
  googleError: Error | null;
  signOutGoogle: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Theme & Appearance
  const themeContext = useTheme();

  // Multi-Provider Auth State (Google, Microsoft, GitHub, Demo)
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<Error | null>(null);
  const [googleUser, setGoogleUser] = useState<GoogleUser | null>(null);
  const [demoDataOperation, setDemoDataOperation] = useState<{
    message: string;
    progress: number;
  } | null>(null);

  // Cloud Backup State (.db database vault)
  const [isBackupEnabled, setIsBackupEnabled] = useState(false);
  const [driveProvider, setDriveProviderState] = useState<DriveProvider>('google');
  const [lastBackupTime, setLastBackupTime] = useState<string | null>(null);
  const [lastBackupFileName, setLastBackupFileName] = useState<string | null>(null);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  // Simple App Settings (expo-secure-store)
  const [weightUnit, setWeightUnitState] = useState<WeightUnit>(() => getWeightUnitSync());
  const [heightUnit, setHeightUnitState] = useState<HeightUnit>(() => getHeightUnitSync());
  const [tempUnit, setTempUnitState] = useState<TemperatureUnit>(() => getTempUnitSync());
  const [doseReminders, setDoseRemindersState] = useState<boolean>(() => getDoseRemindersSync());
  const [milestoneReminders, setMilestoneRemindersState] = useState<boolean>(() => getMilestoneRemindersSync());

  const setWeightUnit = useCallback((unit: WeightUnit) => {
    setWeightUnitState(unit);
    setWeightUnitSync(unit);
  }, []);

  const setHeightUnit = useCallback((unit: HeightUnit) => {
    setHeightUnitState(unit);
    setHeightUnitSync(unit);
  }, []);

  const setTempUnit = useCallback((unit: TemperatureUnit) => {
    setTempUnitState(unit);
    setTempUnitSync(unit);
  }, []);

  // Hook controlling user-scoped clinical SQLite data
  const {
    isLoadingData,
    childrenList,
    activeChild,
    activeChildId,
    setActiveChildId,
    addChild,
    updateChild,
    deleteChild,
    accessGuard,
    activeRole,
    can,
    cannot,
    hasRole,
    milestoneRecords,
    setMilestoneStatus,
    vaccineRecords,
    setVaccineStatus,
    medications,
    addMedication,
    toggleMedicationActive,
    logMedicationDose,
    deleteMedication,
    growthRecords,
    addGrowthRecord,
    deleteGrowthRecord,
    teethRecords,
    toggleToothErupted,
    doctorVisits,
    addDoctorVisit,
    deleteDoctorVisit,
    symptomLogs,
    addSymptomLog,
    toggleSymptomResolved,
    doctors,
    primaryDoctor,
    addDoctor,
    updateDoctor,
    deleteDoctor,
    setPrimaryDoctor,
    resetToSampleData: resetSampleData,
    clearDemoData: clearDemoRecords,
    clearUserData,
    reloadUserData,
  } = useUserData(currentUser, isLoadingAuth);

  const {
    family,
    familyRole,
    members: familyMembers,
    pendingMembers,
    pendingFamily,
    isLoadingFamily,
    refreshFamily,
    joinExistingFamily,
    removeFamilyMember,
    approveFamilyMember,
    declineFamilyMember,
    updateName: updateFamilyName,
    sendInviteViaEmail,
  } = useFamily(currentUser, isLoadingAuth);

  const [cloudSyncSettingEnabled, setCloudSyncSettingEnabled] = useState<boolean>(() =>
    getCloudSyncEnabledSync()
  );

  const isCloudSyncEnabled = Boolean(
    currentUser &&
    currentUser.provider !== 'demo' &&
    cloudSyncSettingEnabled &&
    isCloudSyncConfigured(currentUser.provider, cloudSyncSettingEnabled)
  );

  const setCloudSyncEnabled = useCallback(
    async (enabled: boolean) => {
      setCloudSyncEnabledSync(enabled);
      setCloudSyncSettingEnabled(enabled);
      if (currentUser?.id) {
        await stopSyncClient(currentUser.id).catch(() => {});
        resetSyncClientCache(currentUser.id);
        await reloadUserData();
      }
      await refreshFamily();
    },
    [currentUser?.id, reloadUserData, refreshFamily]
  );

  const resetToSampleData = useCallback(async () => {
    setDemoDataOperation({ message: 'Preparing demo data', progress: 0 });
    try {
      await resetSampleData((message, progress) => {
        setDemoDataOperation({ message, progress });
      }, family?.id);
    } finally {
      setDemoDataOperation(null);
    }
  }, [resetSampleData, family?.id]);

  const clearDemoData = useCallback(async () => {
    setDemoDataOperation({ message: 'Preparing to clear records', progress: 0 });
    try {
      await clearDemoRecords((message, progress) => {
        setDemoDataOperation({ message, progress });
      });
    } finally {
      setDemoDataOperation(null);
    }
  }, [clearDemoRecords]);

  const exportAllDataAsJson = useCallback(async () => {
    return exportDatabaseToJson(currentUser?.id, currentUser?.provider);
  }, [currentUser]);

  useEffect(() => {
    let isMounted = true;
    getBackupPreferences().then((prefs) => {
      if (isMounted) {
        setIsBackupEnabled(prefs.isEnabled);
        setDriveProviderState(prefs.driveProvider);
        setLastBackupTime(prefs.lastBackupTime);
        setLastBackupFileName(prefs.lastBackupFileName);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const toggleBackupEnabled = useCallback(async (enabled: boolean) => {
    setIsBackupEnabled(enabled);
    await setBackupEnabled(enabled);
  }, []);

  const changeDriveProvider = useCallback(async (provider: DriveProvider) => {
    setDriveProviderState(provider);
    await setDriveProvider(provider);
  }, []);

  const triggerBackup = useCallback(async () => {
    setIsBackingUp(true);
    try {
      const result = await createCloudBackup(currentUser?.id, driveProvider, currentUser?.provider);
      setLastBackupTime(result.timestamp);
      setLastBackupFileName(result.fileName);
      return result;
    } finally {
      setIsBackingUp(false);
    }
  }, [currentUser?.id, currentUser?.provider, driveProvider]);

  const fetchBackupsList = useCallback(async () => {
    return await listCloudBackups(driveProvider);
  }, [driveProvider]);

  const restoreBackup = useCallback(
    async (fileIdOrName: string) => {
      setIsRestoring(true);
      try {
        await restoreCloudBackup(fileIdOrName, currentUser?.id, driveProvider, currentUser?.provider);
        await reloadUserData();
      } finally {
        setIsRestoring(false);
      }
    },
    [currentUser?.id, currentUser?.provider, driveProvider, reloadUserData]
  );

  const deleteBackup = useCallback(
    async (fileIdOrName: string) => {
      await deleteCloudBackup(fileIdOrName, driveProvider);
    },
    [driveProvider]
  );


  useEffect(() => {
    let isMounted = true;

    async function checkAuthSession(
      client: any,
      provider: AuthProviderType,
      mapUser: (u: any) => AppUser
    ): Promise<AppUser | null> {
      const u = await client.getUser();
      if (!u) return null;
      try {
        if (client.getValidAccessToken) {
          await client.getValidAccessToken();
        }
        return mapUser(u);
      } catch (err) {
        if (isSessionExpiredError(err)) {
          console.warn(`${provider} session expired on startup:`, err);
          await client.signOut().catch(() => {});
          throw err;
        }
        // Allow offline usage with cached profile if unrevoked
        return mapUser(u);
      }
    }

    async function loadActiveUser() {
      try {
        // 1. Check Google / Demo
        if (AUTH_PROVIDERS.google.active || AUTH_PROVIDERS.demo.active) {
          const gUser = await googleAuthClient.getUser();
          if (gUser && isMounted) {
            if (gUser.id === 'demo-parent-001' && AUTH_PROVIDERS.demo.active) {
              setGoogleUser(gUser);
              setCurrentUser({
                id: gUser.id,
                name: gUser.name,
                email: gUser.email,
                picture: gUser.picture,
                provider: 'demo',
              });
              return;
            }
            if (AUTH_PROVIDERS.google.active) {
              const user = await checkAuthSession(googleAuthClient, 'google', (u) => ({
                id: u.id,
                name: u.name,
                email: u.email,
                picture: u.picture,
                provider: 'google',
              }));
              if (user && isMounted) {
                setGoogleUser(gUser);
                setCurrentUser(user);
                return;
              }
            }
          }
        }

        // 2. Check Microsoft / OneDrive
        if (AUTH_PROVIDERS.microsoft.active) {
          const user = await checkAuthSession(microsoftAuthClient, 'microsoft', (u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            picture: u.picture,
            provider: 'microsoft',
          }));
          if (user && isMounted) {
            setCurrentUser(user);
            return;
          }
        }

        // 3. Check GitHub
        if (AUTH_PROVIDERS.github.active) {
          const ghUser = await gitHubAuthClient.getUser();
          if (ghUser && isMounted) {
            setCurrentUser({
              id: ghUser.id,
              name: ghUser.name,
              email: ghUser.email,
              picture: ghUser.avatarUrl,
              provider: 'github',
            });
            return;
          }
        }
      } catch (err: any) {
        if (isMounted) setAuthError(err);
      } finally {
        if (isMounted) setIsLoadingAuth(false);
      }
    }

    const authTimeout = setTimeout(() => {
      if (isMounted) setIsLoadingAuth(false);
    }, 1500);

    loadActiveUser().finally(() => {
      clearTimeout(authTimeout);
    });

    // Listen to changes across all providers
    const unsubGoogle = googleAuthClient.onAuthStateChange((u) => {
      if (!isMounted) return;
      setGoogleUser(u);
      if (u) {
        setCurrentUser({
          id: u.id,
          name: u.name,
          email: u.email,
          picture: u.picture,
          provider: u.id === 'demo-parent-001' ? 'demo' : 'google',
        });
      } else {
        setCurrentUser((prev) => (prev?.provider === 'google' || prev?.provider === 'demo' ? null : prev));
      }
    });

    const unsubMs = AUTH_PROVIDERS.microsoft.active
      ? microsoftAuthClient.onAuthStateChange((u) => {
        if (!isMounted) return;
        if (u) {
          setCurrentUser({
            id: u.id,
            name: u.name,
            email: u.email,
            picture: u.picture,
            provider: 'microsoft',
          });
        } else {
          setCurrentUser((prev) => (prev?.provider === 'microsoft' ? null : prev));
        }
      })
      : () => { };

    const unsubGh = AUTH_PROVIDERS.github.active
      ? gitHubAuthClient.onAuthStateChange((u) => {
        if (!isMounted) return;
        if (u) {
          setCurrentUser({
            id: u.id,
            name: u.name,
            email: u.email,
            picture: u.avatarUrl,
            provider: 'github',
          });
        } else {
          setCurrentUser((prev) => (prev?.provider === 'github' ? null : prev));
        }
      })
      : () => { };

    // Handle session expired events from background sync or Convex
    const unsubExpired = onSessionExpired(async (reason) => {
      if (!isMounted) return;
      console.warn('Session expired, redirecting to login:', reason);
      try {
        resetSyncClientCache();
        setActiveDatabaseUser(null);
        await Promise.allSettled([
          googleAuthClient.signOut(),
          microsoftAuthClient.signOut(),
          gitHubAuthClient.signOut(),
        ]);
      } catch (err) {
        console.warn('Error during session expired cleanup:', err);
      }
      if (isMounted) {
        setGoogleUser(null);
        setCurrentUser(null);
        setIsLoadingAuth(false);
        setAuthError(new Error(reason || 'Your sign-in session expired. Please sign in again.'));
      }
    });

    return () => {
      isMounted = false;
      unsubGoogle();
      unsubMs();
      unsubGh();
      unsubExpired();
    };
  }, []);

  const executeSignIn = useCallback(
    async <T,>(fn: () => Promise<T>, onUser: (user: NonNullable<T>) => void): Promise<T> => {
      setIsLoadingAuth(true);
      setAuthError(null);
      try {
        resetSyncClientCache();
        const u = await fn();
        if (u) onUser(u as NonNullable<T>);
        return u;
      } catch (err: any) {
        setAuthError(err);
        throw err;
      } finally {
        setIsLoadingAuth(false);
      }
    },
    []
  );

  const signInWithGoogle = useCallback(
    () =>
      executeSignIn(
        () => googleAuthClient.signIn(),
        (u) => {
          setGoogleUser(u);
          setCurrentUser({
            id: u.id,
            name: u.name,
            email: u.email,
            picture: u.picture,
            provider: 'google',
          });
        }
      ),
    [executeSignIn]
  );

  const signInWithMicrosoft = useCallback(
    () =>
      executeSignIn(
        () => microsoftAuthClient.signIn(),
        (u) =>
          setCurrentUser({
            id: u.id,
            name: u.name,
            email: u.email,
            picture: u.picture,
            provider: 'microsoft',
          })
      ),
    [executeSignIn]
  );

  const signInWithOneDrive = signInWithMicrosoft;

  const signInWithGitHub = useCallback(
    () =>
      executeSignIn(
        () => gitHubAuthClient.signIn(),
        (u) =>
          setCurrentUser({
            id: u.id,
            name: u.name,
            email: u.email,
            picture: u.avatarUrl,
            provider: 'github',
          })
      ),
    [executeSignIn]
  );

  const signInAsDemoUser = useCallback(async () => {
    setIsLoadingAuth(true);
    setAuthError(null);
    try {
      resetSyncClientCache();
      const demoUser: AppUser = {
        id: 'demo-parent-001',
        email: 'sarah.miller@example.com',
        name: 'Sarah Miller',
        picture: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
        provider: 'demo',
      };
      const gDemo: GoogleUser = {
        id: demoUser.id,
        userId: demoUser.id,
        email: demoUser.email,
        emailVerified: true,
        name: demoUser.name,
        displayName: demoUser.name,
        givenName: 'Sarah',
        familyName: 'Miller',
        picture: demoUser.picture,
        provider: 'google',
        providerAccountId: 'demo-parent-001',
      };
      setGoogleUser(gDemo);
      setCurrentUser(demoUser);

      // Persist in tokenStore so it survives app restarts
      const tokenStore = (googleAuthClient as any).tokenStore;
      if (tokenStore?.setUser) {
        await tokenStore.setUser(gDemo);
        await tokenStore.setTokens?.({
          accessToken: 'demo-local-access-token',
          expiresAt: Date.now() + 86400000 * 30,
        });
      }
      return demoUser;
    } catch (err: any) {
      setAuthError(err);
      throw err;
    } finally {
      setIsLoadingAuth(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setIsLoadingAuth(true);
    setAuthError(null);
    try {
      // 1. Immediately disconnect Convex client to stop queries and token exchanges
      resetSyncClientCache();
      setActiveDatabaseUser(null);

      // 2. Safely stop the sync client
      const prevUserId = currentUser?.id;
      if (prevUserId) {
        await stopSyncClient(prevUserId).catch(() => { });
      }

      // 3. Sign out of providers
      await Promise.allSettled([
        googleAuthClient.signOut(),
        microsoftAuthClient.signOut(),
        gitHubAuthClient.signOut(),
      ]);

      // 4. Clear all user state and data
      setGoogleUser(null);
      setCurrentUser(null);
      clearUserData();
    } catch (err: any) {
      console.warn('Error during sign out:', err);
      setAuthError(err);
    } finally {
      setIsLoadingAuth(false);
    }
  }, [clearUserData, currentUser?.id]);

  const activeAge = useMemo(() => {
    if (!activeChild) return { years: 0, months: 0, days: 0, totalMonths: 0, totalDays: 0, formatted: '0 days' };
    return computeAge(activeChild.birthDate);
  }, [activeChild]);

  // Medication Dose Reminders Activation & Handling
  const setDoseReminders = useCallback(
    async (enabled: boolean): Promise<boolean> => {
      if (enabled) {
        const granted = await requestNotificationPermissions();
        if (!granted) {
          Alert.alert(
            'Notifications Required',
            'Please enable notifications in your device settings to receive daily medication dose alerts.'
          );
          return false;
        }
        setDoseRemindersState(true);
        setDoseRemindersSync(true);
        await scheduleMedicationReminders(medications, activeChild?.name);
        await sendMedicationActivationNudge(medications, activeChild?.name);
        return true;
      } else {
        setDoseRemindersState(false);
        setDoseRemindersSync(false);
        await cancelMedicationReminders();
        return true;
      }
    },
    [medications, activeChild?.name]
  );

  // Milestone Check-ins Activation & Handling
  const setMilestoneReminders = useCallback(
    async (enabled: boolean): Promise<boolean> => {
      if (enabled) {
        const granted = await requestNotificationPermissions();
        if (!granted) {
          Alert.alert(
            'Notifications Required',
            'Please enable notifications in your device settings to receive developmental milestone alerts.'
          );
          return false;
        }
        setMilestoneRemindersState(true);
        setMilestoneRemindersSync(true);
        await scheduleMilestoneCheckins(activeChild?.name, activeAge.formatted);
        await sendMilestoneActivationNudge(activeChild?.name, activeAge.formatted);
        return true;
      } else {
        setMilestoneRemindersState(false);
        setMilestoneRemindersSync(false);
        await cancelMilestoneCheckins();
        return true;
      }
    },
    [activeChild?.name, activeAge.formatted]
  );

  // Manual Nudge Triggers for preview or test
  const triggerMedicationNudge = useCallback(async () => {
    return sendMedicationActivationNudge(medications, activeChild?.name);
  }, [medications, activeChild?.name]);

  const triggerMilestoneNudge = useCallback(async () => {
    return sendMilestoneActivationNudge(activeChild?.name, activeAge.formatted);
  }, [activeChild?.name, activeAge.formatted]);

  // Keep scheduled dose reminders in sync when medications or active child changes
  useEffect(() => {
    if (doseReminders) {
      scheduleMedicationReminders(medications, activeChild?.name);
    }
  }, [doseReminders, medications, activeChild?.name]);

  // Keep scheduled milestone checkins in sync when active child changes
  useEffect(() => {
    if (milestoneReminders) {
      scheduleMilestoneCheckins(activeChild?.name, activeAge.formatted);
    }
  }, [milestoneReminders, activeChild?.name, activeAge.formatted]);

  // Associate any child without familyId to the active family
  useEffect(() => {
    if (family?.id && childrenList.length > 0) {
      for (const child of childrenList) {
        if (!child.familyId) {
          updateChild(child.id, { familyId: family.id });
        }
      }
    }
  }, [family?.id, childrenList, updateChild]);

  // Ensure initial/seeded child profile displays full name "Kim Alexandra"
  useEffect(() => {
    if (childrenList.length > 0) {
      for (const child of childrenList) {
        const trimmed = child.name.trim().toLowerCase();
        if (
          trimmed === 'liam' ||
          trimmed === 'liam alexander' ||
          trimmed === 'liam alexandra' ||
          trimmed === 'kim'
        ) {
          updateChild(child.id, { name: 'Kim Alexandra' });
        }
      }
    }
  }, [childrenList, updateChild]);

  const handleAddChild = useCallback(
    (childData: Omit<Child, 'id'>) => {
      return addChild({
        ...childData,
        familyId: childData.familyId || family?.id,
      });
    },
    [addChild, family?.id]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      isLoading: isLoadingAuth || isLoadingData,
      childrenList,
      activeChild,
      activeChildId,
      activeAge,
      setActiveChildId,
      addChild: handleAddChild,
      updateChild,
      deleteChild,
      accessGuard,
      activeRole,
      can,
      cannot,
      hasRole,
      milestoneRecords,
      setMilestoneStatus,
      vaccineRecords,
      setVaccineStatus,
      medications,
      addMedication,
      toggleMedicationActive,
      logMedicationDose,
      deleteMedication,
      growthRecords,
      addGrowthRecord,
      deleteGrowthRecord,
      teethRecords,
      toggleToothErupted,
      doctorVisits,
      addDoctorVisit,
      deleteDoctorVisit,
      symptomLogs,
      addSymptomLog,
      toggleSymptomResolved,
      doctors,
      primaryDoctor,
      addDoctor,
      updateDoctor,
      deleteDoctor,
      setPrimaryDoctor,
      resetToSampleData,
      clearDemoData,
      exportAllDataAsJson,

      // Family & Household Sharing
      isCloudSyncEnabled,
      setCloudSyncEnabled,
      family,
      familyRole,
      familyMembers,
      pendingMembers,
      pendingFamily,
      isLoadingFamily,
      refreshFamily,
      joinExistingFamily,
      removeFamilyMember,
      approveFamilyMember,
      declineFamilyMember,
      updateFamilyName,
      sendInviteViaEmail,

      // Multi-Provider Auth
      currentUser,
      isSignedIn: !!currentUser,
      isLoadingAuth,
      authError,
      authProvider: currentUser?.provider || null,
      signInWithGoogle,
      signInWithMicrosoft,
      signInWithOneDrive,
      signInWithGitHub,
      signInAsDemoUser,
      signOut,

      // Theme & Appearance (react-native-paper MD3)
      themeMode: themeContext.themeMode,
      setThemeMode: themeContext.setThemeMode,
      isDark: themeContext.isDark,
      theme: themeContext.theme,
      colors: themeContext.colors,

      // Cloud Backup & Vault
      isBackupEnabled,
      driveProvider,
      lastBackupTime,
      lastBackupFileName,
      isBackingUp,
      isRestoring,
      toggleBackupEnabled,
      changeDriveProvider,
      triggerBackup,
      fetchBackupsList,
      restoreBackup,
      deleteBackup,

      // Simple Settings (expo-secure-store)
      weightUnit,
      setWeightUnit,
      heightUnit,
      setHeightUnit,
      tempUnit,
      setTempUnit,
      doseReminders,
      setDoseReminders,
      milestoneReminders,
      setMilestoneReminders,
      triggerMedicationNudge,
      triggerMilestoneNudge,

      // Backward-compat aliases
      googleUser,
      isGoogleSignedIn: !!currentUser && currentUser.provider === 'google',
      isGoogleLoading: isLoadingAuth,
      googleError: authError,
      signOutGoogle: signOut,
    }),
    [
      isLoadingAuth,
      isLoadingData,
      childrenList,
      activeChild,
      activeChildId,
      activeAge,
      setActiveChildId,
      handleAddChild,
      updateChild,
      deleteChild,
      accessGuard,
      activeRole,
      can,
      cannot,
      hasRole,
      milestoneRecords,
      setMilestoneStatus,
      vaccineRecords,
      setVaccineStatus,
      medications,
      addMedication,
      toggleMedicationActive,
      logMedicationDose,
      deleteMedication,
      growthRecords,
      addGrowthRecord,
      deleteGrowthRecord,
      teethRecords,
      toggleToothErupted,
      doctorVisits,
      addDoctorVisit,
      deleteDoctorVisit,
      symptomLogs,
      addSymptomLog,
      toggleSymptomResolved,
      doctors,
      primaryDoctor,
      addDoctor,
      updateDoctor,
      deleteDoctor,
      setPrimaryDoctor,
      resetToSampleData,
      clearDemoData,
      exportAllDataAsJson,
      isCloudSyncEnabled,
      setCloudSyncEnabled,
      family,
      familyRole,
      familyMembers,
      pendingMembers,
      pendingFamily,
      isLoadingFamily,
      refreshFamily,
      joinExistingFamily,
      removeFamilyMember,
      approveFamilyMember,
      declineFamilyMember,
      updateFamilyName,
      sendInviteViaEmail,
      currentUser,
      authError,
      themeContext.themeMode,
      themeContext.setThemeMode,
      themeContext.isDark,
      themeContext.theme,
      themeContext.colors,
      signInWithGoogle,
      signInWithMicrosoft,
      signInWithOneDrive,
      signInWithGitHub,
      signInAsDemoUser,
      signOut,
      googleUser,
      isBackupEnabled,
      driveProvider,
      lastBackupTime,
      lastBackupFileName,
      isBackingUp,
      isRestoring,
      toggleBackupEnabled,
      changeDriveProvider,
      triggerBackup,
      fetchBackupsList,
      restoreBackup,
      deleteBackup,
      weightUnit,
      setWeightUnit,
      heightUnit,
      setHeightUnit,
      tempUnit,
      setTempUnit,
      doseReminders,
      setDoseReminders,
      milestoneReminders,
      setMilestoneReminders,
      triggerMedicationNudge,
      triggerMilestoneNudge,
    ]
  );

  return (
    <AppContext.Provider value={value}>
      <AccessProvider roles={[activeRole]} isSuperUser={activeRole === 'owner'}>
        {children}
      </AccessProvider>
      <ProgressIndicator
        visible={demoDataOperation !== null}
        message={demoDataOperation?.message}
        progress={demoDataOperation?.progress}
        colors={themeContext.colors}
      />
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
