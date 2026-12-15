import type React from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Alert } from 'react-native';
import { api } from '../../convex/_generated/api';
import { AccessProvider, type MilestoneAccessEvaluator } from '../access';
import {
  AUTH_PROVIDERS,
  deleteCurrentLocalUser,
  getConvexSiteBaseUrl,
  getLocalAuthEngine,
  googleAuthClient,
  initLocalAuthEngine,
  isSessionExpiredError,
  onSessionExpired,
  resolveCanonicalAuthUser,
  signInLocal,
  signOutLocal,
  signUpLocal,
  type GoogleUser,
} from '../auth';
import { ProgressIndicator } from '../components/ProgressIndicator';
import type { AppTheme, AppThemeColors, ThemeMode } from '../constants/theme';
import {
  getSharedConvexClient,
  getSyncClient,
  isCloudSyncConfigured,
  resetSyncClientCache,
  setActiveDatabaseUser,
  stopSyncClient,
} from '../db';
import type { SeedChildResult } from '../db/syncHelpers';
import { useUserData } from '../hooks';
import { useFamily } from '../hooks/useFamily';
import {
  cancelMedicationReminders,
  cancelMilestoneCheckins,
  requestNotificationPermissions,
  scheduleMedicationReminders,
  scheduleMilestoneCheckins,
  sendMedicationActivationNudge,
  sendMilestoneActivationNudge,
} from '../services/notificationService';
import { syncReminderJobs } from '../services/reminderScheduler';
import {
  getCloudSyncEnabledSync,
  getDoseRemindersSync,
  getHeightUnitSync,
  getMilestoneRemindersSync,
  getTempUnitSync,
  getWeightUnitSync,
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
import type {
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
import { computeAge, type AgeBreakdown } from '../utils/age';
import { useTheme } from './ThemeContext';

export type { HeightUnit, TemperatureUnit, WeightUnit };

export type AuthProviderType = 'google' | 'local' | 'demo';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  picture?: string | null;
  provider: AuthProviderType;
}

export interface RemoteAppConfig {
  demoEnabled: boolean;
  googleAuthEnabled: boolean;
  localAuthEnabled: boolean;
  cloudSyncEnabled: boolean;
  familySharingEnabled: boolean;
  milestonesEnabled: boolean;
  privacyPolicyUrl: string | null;
}

function toUnifiedAppUser(
  rawUser: Record<string, any>,
  provider: Exclude<AuthProviderType, 'demo'>,
): AppUser {
  const unified = resolveCanonicalAuthUser(rawUser, provider);
  return {
    id: unified.id,
    name: unified.name,
    email: unified.email,
    picture: unified.avatarUrl,
    provider,
  };
}

// Re-export utility functions, types, and hooks for component consumers
export { computeAge, useUserData };
export type { AgeBreakdown };

interface AppContextValue {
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
  setMilestoneStatus: (
    milestoneId: string,
    status: MilestoneStatus,
    notes?: string,
    achievedDate?: string,
  ) => void;

  // Vaccines
  vaccineRecords: ChildVaccineRecord[];
  setVaccineStatus: (
    vaccineId: string,
    status: VaccineStatus,
    details?: {
      administeredDate?: string;
      clinic?: string;
      batchLot?: string;
      notes?: string;
    },
  ) => void;

  // Medications
  medications: Medication[];
  addMedication: (
    med: Omit<Medication, 'id' | 'childId' | 'doseHistory'>,
  ) => void;
  toggleMedicationActive: (id: string) => void;
  logMedicationDose: (
    medId: string,
    notes?: string,
    givenBy?: string,
    timestamp?: string,
  ) => void;
  deleteMedication: (id: string) => void;

  // Growth
  growthRecords: GrowthRecord[];
  addGrowthRecord: (record: Omit<GrowthRecord, 'id' | 'childId'>) => void;
  deleteGrowthRecord: (id: string) => void;

  // Teeth
  teethRecords: ChildToothRecord[];
  toggleToothErupted: (
    toothId: ToothPosition,
    eruptedDate?: string,
    notes?: string,
  ) => void;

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

  // Age-based record seeding & demo cleanup
  seedChildRecords: (childId?: string) => Promise<SeedChildResult>;
  clearDemoData: () => Promise<void>;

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
  joinExistingFamily: (
    code: string,
    displayName?: string,
    role?: 'parent' | 'caregiver' | 'kid',
  ) => Promise<{
    success: boolean;
    familyId?: string;
    name?: string;
    role?: FamilyRole;
    alreadyMember?: boolean;
    pendingApproval?: boolean;
    message?: string;
    error?: string;
  }>;
  removeFamilyMember: (userId: string) => Promise<boolean>;
  approveFamilyMember: (userId: string) => Promise<boolean>;
  declineFamilyMember: (userId: string) => Promise<boolean>;
  sendInviteViaEmail: (
    recipientEmail: string,
    customMessage?: string,
  ) => Promise<{
    success: boolean;
    simulated?: boolean;
    message?: string;
    error?: string;
  }>;

  // Multi-Provider Auth (Google, Local, Demo)
  currentUser: AppUser | null;
  isSignedIn: boolean;
  isLoadingAuth: boolean;
  authError: Error | null;
  authProvider: AuthProviderType | null;

  signInWithGoogle: () => Promise<GoogleUser | null>;
  signInWithLocal: (identifier: string, password: string) => Promise<AppUser>;
  signUpWithLocal: (
    email: string,
    password: string,
    displayName?: string,
  ) => Promise<AppUser>;
  signInAsDemoUser: () => Promise<AppUser>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  isDemoEnabled: boolean;
  remoteConfig: RemoteAppConfig;

  // Theme & Appearance (react-native-paper MD3)
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  isDark: boolean;
  theme: AppTheme;
  colors: AppThemeColors;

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
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  // Theme & Appearance
  const themeContext = useTheme();

  // Multi-Provider Auth State (Google, GitHub, Demo)
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<Error | null>(null);
  const [remoteConfig, setRemoteConfig] = useState<RemoteAppConfig>({
    demoEnabled: AUTH_PROVIDERS.demo.active,
    // Fail closed: Convex must explicitly enable Google auth at runtime.
    googleAuthEnabled: false,
    localAuthEnabled: AUTH_PROVIDERS.local.active,
    cloudSyncEnabled: true,
    familySharingEnabled: true,
    milestonesEnabled: false,
    privacyPolicyUrl: null,
  });

  useEffect(() => {
    const baseUrl = getConvexSiteBaseUrl();
    if (!baseUrl) return;
    let active = true;
    fetch(`${baseUrl}/config`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Partial<RemoteAppConfig> | null) => {
        if (!active || !data) return;
        setRemoteConfig((prev) => ({
          demoEnabled:
            typeof data.demoEnabled === 'boolean'
              ? data.demoEnabled
              : prev.demoEnabled,
          googleAuthEnabled:
            typeof data.googleAuthEnabled === 'boolean'
              ? data.googleAuthEnabled
              : prev.googleAuthEnabled,
          localAuthEnabled:
            typeof data.localAuthEnabled === 'boolean'
              ? data.localAuthEnabled
              : prev.localAuthEnabled,
          cloudSyncEnabled:
            typeof data.cloudSyncEnabled === 'boolean'
              ? data.cloudSyncEnabled
              : prev.cloudSyncEnabled,
          familySharingEnabled:
            typeof data.familySharingEnabled === 'boolean'
              ? data.familySharingEnabled
              : prev.familySharingEnabled,
          milestonesEnabled:
            typeof data.milestonesEnabled === 'boolean'
              ? data.milestonesEnabled
              : prev.milestonesEnabled,
          privacyPolicyUrl:
            typeof data.privacyPolicyUrl === 'string' &&
            data.privacyPolicyUrl.trim()
              ? data.privacyPolicyUrl.trim()
              : prev.privacyPolicyUrl,
        }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const isDemoEnabled = remoteConfig.demoEnabled;
  const [demoDataOperation, setDemoDataOperation] = useState<{
    message: string;
    progress: number;
  } | null>(null);

  // Simple App Settings (expo-secure-store)
  const [weightUnit, setWeightUnitState] = useState<WeightUnit>(() =>
    getWeightUnitSync(),
  );
  const [heightUnit, setHeightUnitState] = useState<HeightUnit>(() =>
    getHeightUnitSync(),
  );
  const [tempUnit, setTempUnitState] = useState<TemperatureUnit>(() =>
    getTempUnitSync(),
  );
  const [doseReminders, setDoseRemindersState] = useState<boolean>(() =>
    getDoseRemindersSync(),
  );
  const [milestoneReminders, setMilestoneRemindersState] = useState<boolean>(
    () => getMilestoneRemindersSync(),
  );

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

  // Hook controlling user-scoped local-lite SQLite data
  const userData = useUserData(currentUser, isLoadingAuth);
  const {
    childrenList,
    activeChild,
    activeRole,
    medications,
    addChild,
    updateChild,
    seedRecordsForChild,
    clearDemoData: clearDemoRecords,
    clearUserData,
    reloadUserData,
  } = userData;

  const familyData = useFamily(currentUser, isLoadingAuth);
  const { family, refreshFamily } = familyData;

  const [cloudSyncSettingEnabled, setCloudSyncSettingEnabled] =
    useState<boolean>(() => getCloudSyncEnabledSync());

  const isCloudSyncEnabled = Boolean(
    remoteConfig.cloudSyncEnabled &&
    currentUser &&
    currentUser.provider !== 'demo' &&
    cloudSyncSettingEnabled &&
    isCloudSyncConfigured(currentUser.provider, cloudSyncSettingEnabled),
  );

  const setCloudSyncEnabled = useCallback(
    async (enabled: boolean) => {
      setCloudSyncEnabledSync(enabled);
      setCloudSyncSettingEnabled(enabled);
      if (currentUser?.id) {
        // Detach live queries from the old client before closing its SQLite handle.
        clearUserData();
        await stopSyncClient(currentUser.id).catch(() => { });
        resetSyncClientCache(currentUser.id);
        await reloadUserData();
      }
      await refreshFamily();
    },
    [currentUser?.id, clearUserData, reloadUserData, refreshFamily],
  );

  const seedChildRecords = useCallback(
    async (childId?: string): Promise<SeedChildResult> => {
      setDemoDataOperation({ message: 'Preparing age-based records', progress: 0 });
      try {
        return await seedRecordsForChild(childId, (message, progress) => {
          setDemoDataOperation({ message, progress });
        });
      } finally {
        setDemoDataOperation(null);
      }
    },
    [seedRecordsForChild],
  );

  const clearDemoData = useCallback(async () => {
    setDemoDataOperation({
      message: 'Preparing to clear records',
      progress: 0,
    });
    try {
      await clearDemoRecords((message, progress) => {
        setDemoDataOperation({ message, progress });
      });
    } finally {
      setDemoDataOperation(null);
    }
  }, [clearDemoRecords]);

  useEffect(() => {
    let isMounted = true;

    async function checkAuthSession(
      client: any,
      provider: AuthProviderType,
      mapUser: (u: any) => AppUser,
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
          await client.signOut().catch(() => { });
          throw err;
        }
        // Allow offline usage with cached profile if unrevoked
        return mapUser(u);
      }
    }

    async function loadActiveUser() {
      try {
        // 1. Check Local Auth (local-lite)
        if (AUTH_PROVIDERS.local.active) {
          try {
            const localEngine = await initLocalAuthEngine();
            const lUser = await localEngine.getCurrentUser();
            if (lUser && isMounted) {
              setCurrentUser(toUnifiedAppUser(lUser, 'local'));
              return;
            }
          } catch (e) {
            console.warn('Error checking local auth session:', e);
          }
        }

        // 2. Check Google / Demo
        if (AUTH_PROVIDERS.google.active || AUTH_PROVIDERS.demo.active) {
          const gUser = await googleAuthClient.getUser();
          if (gUser && isMounted) {
            if (gUser.id === 'demo-parent-001' && AUTH_PROVIDERS.demo.active) {
              setCurrentUser({
                id: gUser.id,
                name: gUser.name,
                email: gUser.email,
                picture: gUser.avatarUrl,
                provider: 'demo',
              });
              return;
            }
            if (AUTH_PROVIDERS.google.active) {
              const user = await checkAuthSession(
                googleAuthClient,
                'google',
                (u) => toUnifiedAppUser(u, 'google'),
              );
              if (user && isMounted) {
                setCurrentUser(user);
                return;
              }
            }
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
      if (u) {
        if (u.id === 'demo-parent-001') {
          setCurrentUser({
            id: u.id,
            name: u.name,
            email: u.email,
            picture: u.avatarUrl,
            provider: 'demo',
          });
        } else {
          setCurrentUser(toUnifiedAppUser(u, 'google'));
        }
      } else {
        setCurrentUser((prev) =>
          prev?.provider === 'google' || prev?.provider === 'demo'
            ? null
            : prev,
        );
      }
    });

    const localEngine = getLocalAuthEngine();
    const unsubLocal = localEngine.onAuthStateChange((u: any) => {
      if (!isMounted) return;
      if (u) {
        setCurrentUser(toUnifiedAppUser(u, 'local'));
      } else {
        setCurrentUser((prev) => (prev?.provider === 'local' ? null : prev));
      }
    });

    // Handle session expired events from background sync or Convex
    const unsubExpired = onSessionExpired(async (reason) => {
      if (!isMounted) return;
      console.warn('Session expired, redirecting to login:', reason);
      try {
        resetSyncClientCache();
        setActiveDatabaseUser(null);
        await Promise.allSettled([
          googleAuthClient.signOut(),
          signOutLocal(),
        ]);
      } catch (err) {
        console.warn('Error during session expired cleanup:', err);
      }
      if (isMounted) {
        setCurrentUser(null);
        setIsLoadingAuth(false);
        setAuthError(
          new Error(
            reason || 'Your sign-in session expired. Please sign in again.',
          ),
        );
      }
    });

    return () => {
      isMounted = false;
      unsubGoogle();
      unsubLocal();
      unsubExpired();
    };
  }, []);

  const executeSignIn = useCallback(
    async <T,>(
      fn: () => Promise<T>,
      onUser: (user: NonNullable<T>) => void,
    ): Promise<T> => {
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
    [],
  );

  const signInWithGoogle = useCallback(
    () =>
      executeSignIn(
        () => googleAuthClient.signIn(),
        (u) => {
          setCurrentUser(toUnifiedAppUser(u, 'google'));
        },
      ),
    [executeSignIn],
  );

  const signInWithLocal = useCallback(
    async (identifier: string, password: string): Promise<AppUser> => {
      setIsLoadingAuth(true);
      setAuthError(null);
      try {
        const res = await signInLocal(identifier, password);
        resetSyncClientCache();
        const user = toUnifiedAppUser(res.user, 'local');
        setCurrentUser(user);
        return user;
      } catch (err: any) {
        setAuthError(err);
        throw err;
      } finally {
        setIsLoadingAuth(false);
      }
    },
    [],
  );

  const signUpWithLocal = useCallback(
    async (
      email: string,
      password: string,
      displayName?: string,
    ): Promise<AppUser> => {
      setIsLoadingAuth(true);
      setAuthError(null);
      try {
        const res = await signUpLocal({
          email,
          password,
          displayName: displayName || undefined,
        });
        resetSyncClientCache();
        const user = toUnifiedAppUser(res.user, 'local');
        setCurrentUser(user);
        return user;
      } catch (err: any) {
        setAuthError(err);
        throw err;
      } finally {
        setIsLoadingAuth(false);
      }
    },
    [],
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
        picture:
          'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
        provider: 'demo',
      };
      const gDemo: GoogleUser = {
        id: demoUser.id,
        email: demoUser.email,
        emailVerified: true,
        name: demoUser.name,
        givenName: 'Sarah',
        familyName: 'Miller',
        avatarUrl: demoUser.picture,
        provider: 'google',
        providerAccountId: 'demo-parent-001',
      };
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
        signOutLocal(),
      ]);

      // 4. Clear all user state and data
      setCurrentUser(null);
      clearUserData();
    } catch (err: any) {
      console.warn('Error during sign out:', err);
      setAuthError(err);
    } finally {
      setIsLoadingAuth(false);
    }
  }, [clearUserData, currentUser?.id]);

  const deleteAccount = useCallback(async () => {
    setIsLoadingAuth(true);
    setAuthError(null);
    try {
      const uid = currentUser?.id;
      const provider = currentUser?.provider;

      // 1. Delete cloud-synced data if this account uses cloud sync
      if (uid && provider && provider !== 'demo') {
        const convex = getSharedConvexClient(uid, provider);
        if (convex) {
          await convex.mutation(api.sync.deleteAccountData, {}).catch((err) => {
            console.warn('Cloud account deletion skipped:', err);
          });
        }
      }

      // 2. Wipe all local SQLite records for this account
      await userData.clearDemoData().catch(() => {});

      // 3. Disconnect & stop sync client
      resetSyncClientCache();
      setActiveDatabaseUser(null);
      if (uid) await stopSyncClient(uid).catch(() => {});

      // 4. Delete local credentials (or sign out of OAuth providers)
      await Promise.allSettled([
        googleAuthClient.signOut(),
        provider === 'local' ? deleteCurrentLocalUser() : signOutLocal(),
      ]);

      setCurrentUser(null);
      clearUserData();
    } catch (err: any) {
      console.warn('Error during account deletion:', err);
      setAuthError(err);
      throw err;
    } finally {
      setIsLoadingAuth(false);
    }
  }, [clearUserData, currentUser?.id, currentUser?.provider, userData]);

  const activeAge = useMemo(() => {
    if (!activeChild)
      return {
        years: 0,
        months: 0,
        days: 0,
        totalMonths: 0,
        totalDays: 0,
        formatted: '0 days',
      };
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
            'Please enable notifications in your device settings to receive daily medication dose alerts.',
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
    [medications, activeChild?.name],
  );

  // Milestone Check-ins Activation & Handling
  const setMilestoneReminders = useCallback(
    async (enabled: boolean): Promise<boolean> => {
      if (enabled) {
        const granted = await requestNotificationPermissions();
        if (!granted) {
          Alert.alert(
            'Notifications Required',
            'Please enable notifications in your device settings to receive developmental milestone alerts.',
          );
          return false;
        }
        setMilestoneRemindersState(true);
        setMilestoneRemindersSync(true);
        await scheduleMilestoneCheckins(activeChild?.name, activeAge.formatted);
        await sendMilestoneActivationNudge(
          activeChild?.name,
          activeAge.formatted,
        );
        return true;
      } else {
        setMilestoneRemindersState(false);
        setMilestoneRemindersSync(false);
        await cancelMilestoneCheckins();
        return true;
      }
    },
    [activeChild?.name, activeAge.formatted],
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

  // Keep local-lite background reminder scheduler jobs aligned with user toggles
  useEffect(() => {
    if (!currentUser?.id) return;
    getSyncClient(currentUser.id, currentUser.provider)
      .then((client) =>
        syncReminderJobs(client, {
          doseReminders,
          milestoneReminders,
          childName: activeChild?.name,
          childAgeLabel: activeAge.formatted,
        }),
      )
      .catch(() => { });
  }, [
    currentUser?.id,
    currentUser?.provider,
    doseReminders,
    milestoneReminders,
    activeChild?.name,
    activeAge.formatted,
  ]);

  // Trigger remote pull and reload user vault when family changes (e.g. joined or approved)
  useEffect(() => {
    if (family?.id && currentUser?.id) {
      getSyncClient(currentUser.id, currentUser.provider)
        .then(async (client) => {
          await client.syncWorker?.pullRemoteChanges().catch(() => { });
          await reloadUserData();
        })
        .catch(() => { });
    }
  }, [family?.id, currentUser?.id, currentUser?.provider, reloadUserData]);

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

  const handleAddChild = useCallback(
    (childData: Omit<Child, 'id'>) => {
      return addChild({
        ...childData,
        familyId: childData.familyId || family?.id,
      });
    },
    [addChild, family?.id],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ...userData,
      ...familyData,
      familyMembers: familyData.members,
      ...themeContext,
      activeAge,
      addChild: handleAddChild,
      seedChildRecords,
      clearDemoData,
      isCloudSyncEnabled,
      setCloudSyncEnabled,
      currentUser,
      isSignedIn: !!currentUser,
      isLoadingAuth,
      authError,
      authProvider: currentUser?.provider || null,
      signInWithGoogle,
      signInWithLocal,
      signUpWithLocal,
      signInAsDemoUser,
      signOut,
      deleteAccount,
      isDemoEnabled,
      remoteConfig,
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
    }),
    [
      userData,
      familyData,
      themeContext,
      isLoadingAuth,
      activeAge,
      handleAddChild,
      seedChildRecords,
      clearDemoData,
      isCloudSyncEnabled,
      setCloudSyncEnabled,
      currentUser,
      authError,
      signInWithGoogle,
      signInWithLocal,
      signUpWithLocal,
      signInAsDemoUser,
      signOut,
      deleteAccount,
      isDemoEnabled,
      remoteConfig,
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
    ],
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
