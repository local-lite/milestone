import { useCallback, useEffect, useMemo, useState } from 'react';
import type { LocalFirstClient } from 'local-lite';
import type { OAuthProvider } from '../auth';
import { accessEngine, MilestoneAccessEvaluator } from '../access';
import {
  INITIAL_CHILD,
  INITIAL_GROWTH_RECORDS,
  INITIAL_MEDICATIONS,
  INITIAL_MILESTONE_RECORDS,
  INITIAL_SYMPTOMS,
  INITIAL_TEETH_RECORDS,
  INITIAL_VACCINE_RECORDS,
  INITIAL_VISITS,
} from '../constants/seedData';
import {
  APP_RELATIONSHIPS,
  getActiveDatabaseUser,
  getSyncClient,
  setActiveDatabaseUser,
  stopSyncClient,
} from '../db';
import {
  clearAndReseedDb,
  loadAppDataFromDb,
  seedInitialDb,
} from '../db/syncHelpers';
import { Child, ChildRole } from '../types';

import { getActiveChildIdSync } from '../services/settingsService';
import { useChildren } from './useChildren';
import { useDoctorVisits } from './useDoctorVisits';
import { useGrowth } from './useGrowth';
import { useMedications } from './useMedications';
import { useMilestones } from './useMilestones';
import { useSymptoms } from './useSymptoms';
import { useTeeth } from './useTeeth';
import { useVaccines } from './useVaccines';

export interface UserIdentifiable {
  id: string;
  provider?: OAuthProvider | 'demo';
  name?: string;
  email?: string;
}

/**
 * Modular custom hook coordinating the user's isolated clinical SQLite database
 * and domain sub-hooks (children, milestones, vaccines, meds, growth, teeth, visits, symptoms).
 */
export function useUserData(
  currentUser: UserIdentifiable | null,
  isLoadingAuth: boolean = false
) {
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Persistence callback scoped strictly to the current authenticated user's database
  const safePersist = useCallback(
    (fn: (client: LocalFirstClient) => Promise<unknown>) => {
      getSyncClient(currentUser?.id, currentUser?.provider)
        .then(fn)
        .catch((err) => {
          console.warn('Database persistence skipped (running in-memory):', err?.message || err);
        });
    },
    [currentUser]
  );

  // Domain sub-hooks
  const childrenHook = useChildren(safePersist);
  const activeChildId = childrenHook.activeChild?.id ?? null;
  const activeRole: ChildRole = childrenHook.activeChild?.role || 'owner';

  // Access Control Evaluator from native-access-control
  const accessGuard: MilestoneAccessEvaluator = useMemo(() => {
    return accessEngine.buildEvaluator(
      [activeRole],
      activeRole === 'owner'
    );
  }, [activeRole]);

  const milestonesHook = useMilestones(activeChildId, safePersist);
  const vaccinesHook = useVaccines(activeChildId, safePersist);
  const medicationsHook = useMedications(activeChildId, safePersist);
  const growthHook = useGrowth(activeChildId, safePersist);
  const teethHook = useTeeth(activeChildId, safePersist);
  const visitsHook = useDoctorVisits(activeChildId, safePersist);
  const symptomsHook = useSymptoms(activeChildId, safePersist);

  const clearUserData = useCallback(() => {
    if (currentUser?.id) void stopSyncClient(currentUser.id).catch((err) => {
      console.warn('Could not stop account sync:', err);
    });
    setActiveDatabaseUser(null);
    childrenHook.clearChildren();
    milestonesHook.clearMilestones();
    vaccinesHook.clearVaccines();
    medicationsHook.clearMedications();
    growthHook.clearGrowth();
    teethHook.clearTeeth();
    visitsHook.clearDoctorVisits();
    symptomsHook.clearSymptoms();
    setIsLoadingData(false);
  }, [
    childrenHook,
    milestonesHook,
    vaccinesHook,
    medicationsHook,
    growthHook,
    teethHook,
    visitsHook,
    symptomsHook,
    currentUser,
  ]);

  const loadVaultForUser = useCallback(
    async (user: UserIdentifiable | null) => {
      if (!user) {
        clearUserData();
        return;
      }

      setIsLoadingData(true);
      const previousUserId = getActiveDatabaseUser();
      if (previousUserId && previousUserId !== user.id) {
        await stopSyncClient(previousUserId);
      }
      setActiveDatabaseUser(user.id);

      try {
        const client = await getSyncClient(user.id, user.provider);

        // If Demo account, initialize with sample dataset on first launch
        if (user.provider === 'demo') {
          const existing = await loadAppDataFromDb(client);
          if (!existing || existing.childrenList.length === 0) {
            await seedInitialDb(client);
          }
        }

        const loaded = await loadAppDataFromDb(client);

        if (loaded && loaded.childrenList.length > 0) {
          childrenHook.setChildrenList(loaded.childrenList);
          milestonesHook.setMilestonesByChild(loaded.milestonesByChild);
          vaccinesHook.setVaccinesByChild(loaded.vaccinesByChild);
          medicationsHook.setMedicationsList(loaded.medicationsList);
          growthHook.setGrowthList(loaded.growthList);
          teethHook.setTeethByChild(loaded.teethByChild);
          visitsHook.setVisitsList(loaded.visitsList);
          symptomsHook.setSymptomsList(loaded.symptomsList);

          const persistedChildId = getActiveChildIdSync();
          const activeChild =
            (persistedChildId && loaded.childrenList.find((c) => c.id === persistedChildId)) ||
            loaded.childrenList.find((c) => c.isActive) ||
            loaded.childrenList[0];
          childrenHook.setActiveChildIdState(activeChild.id);
        } else {
          // Fresh user account with no child profiles yet
          childrenHook.clearChildren();
          milestonesHook.clearMilestones();
          vaccinesHook.clearVaccines();
          medicationsHook.clearMedications();
          growthHook.clearGrowth();
          teethHook.clearTeeth();
          visitsHook.clearDoctorVisits();
          symptomsHook.clearSymptoms();
        }
      } catch (err) {
        console.warn('User vault database unavailable (continuing in-memory):', err);
      } finally {
        setIsLoadingData(false);
      }
    },
    [
      clearUserData,
      childrenHook,
      milestonesHook,
      vaccinesHook,
      medicationsHook,
      growthHook,
      teethHook,
      visitsHook,
      symptomsHook,
    ]
  );

  // Synchronize when the authenticated user or auth loading state resolves
  useEffect(() => {
    let isMounted = true;

    if (!isLoadingAuth) {
      Promise.resolve().then(() => {
        if (!isMounted) return;
        return loadVaultForUser(currentUser);
      });
    }

    return () => {
      isMounted = false;
    };
  }, [currentUser, isLoadingAuth, loadVaultForUser]);

  const reloadUserData = useCallback(async () => {
    await loadVaultForUser(currentUser);
  }, [currentUser, loadVaultForUser]);

  // Reset to sample clinical records
  const resetToSampleData = useCallback(async (
    onProgress?: (message: string, progress: number) => void,
    familyId?: string
  ) => {
    setIsLoadingData(true);
    try {
      onProgress?.('Connecting to the local database', 10);
      const client = await getSyncClient(currentUser?.id, currentUser?.provider);
      onProgress?.('Replacing existing records with the demo dataset', 35);
      const targetFamilyId = familyId || INITIAL_CHILD.familyId || 'fam_local_default';
      await clearAndReseedDb(client, targetFamilyId);

      onProgress?.('Refreshing the child profile and health records', 85);
      const seededChild: Child = {
        ...INITIAL_CHILD,
        familyId: targetFamilyId,
      };
      childrenHook.setChildrenList([seededChild]);
      childrenHook.setActiveChildIdState(seededChild.id);
      milestonesHook.setMilestonesByChild(INITIAL_MILESTONE_RECORDS);
      vaccinesHook.setVaccinesByChild(INITIAL_VACCINE_RECORDS);
      medicationsHook.setMedicationsList(INITIAL_MEDICATIONS);
      growthHook.setGrowthList(INITIAL_GROWTH_RECORDS);
      teethHook.setTeethByChild(INITIAL_TEETH_RECORDS);
      visitsHook.setVisitsList(INITIAL_VISITS);
      symptomsHook.setSymptomsList(INITIAL_SYMPTOMS);
      onProgress?.('Demo data is ready', 100);
    } catch (err) {
      console.error('Failed to reset to sample data:', err);
    } finally {
      setIsLoadingData(false);
    }
  }, [
    currentUser,
    childrenHook,
    milestonesHook,
    vaccinesHook,
    medicationsHook,
    growthHook,
    teethHook,
    visitsHook,
    symptomsHook,
  ]);

  // Remove every child profile; configured child relationships cascade its records.
  const clearDemoData = useCallback(async (onProgress?: (message: string, progress: number) => void) => {
    setIsLoadingData(true);
    try {
      onProgress?.('Connecting to the local database', 10);
      const client = await getSyncClient(currentUser?.id, currentUser?.provider);
      onProgress?.('Finding child profiles and linked health records', 25);
      await client.transaction(async (tx) => {
        const children = await tx.findMany<{ id: string }>('children');
        const childIds = new Set(children.map((child) => child.id));

        // Explicitly remove related rows in this clear operation as well as
        // relying on configured cascades, so legacy/orphaned rows are cleared.
        for (const [index, relationship] of APP_RELATIONSHIPS.entries()) {
          const progress = 30 + Math.round((index / APP_RELATIONSHIPS.length) * 50);
          onProgress?.(`Removing ${relationship.table} records`, progress);
          const relatedRows = await tx.findMany<Record<string, unknown> & { id: string }>(
            relationship.table,
            { includeDeleted: true }
          );
          for (const row of relatedRows) {
            if (childIds.has(String(row[relationship.foreignKey]))) {
              await tx.delete(relationship.table, row.id);
            }
          }
        }

        onProgress?.('Removing child profiles', 85);
        for (const child of children) await tx.delete('children', child.id);
      });

      onProgress?.('Refreshing the app with the cleared data', 95);
      childrenHook.clearChildren();
      milestonesHook.clearMilestones();
      vaccinesHook.clearVaccines();
      medicationsHook.clearMedications();
      growthHook.clearGrowth();
      teethHook.clearTeeth();
      visitsHook.clearDoctorVisits();
      symptomsHook.clearSymptoms();
      onProgress?.('Demo data is cleared', 100);
    } catch (err) {
      console.error('Failed to clear demo data:', err);
      throw err;
    } finally {
      setIsLoadingData(false);
    }
  }, [
    currentUser,
    childrenHook,
    milestonesHook,
    vaccinesHook,
    medicationsHook,
    growthHook,
    teethHook,
    visitsHook,
    symptomsHook,
  ]);

  return {
    isLoadingData,
    // Children
    childrenList: childrenHook.childrenList,
    activeChild: childrenHook.activeChild,
    activeChildId: childrenHook.activeChildId,
    setActiveChildId: childrenHook.setActiveChildId,
    addChild: childrenHook.addChild,
    updateChild: childrenHook.updateChild,
    deleteChild: childrenHook.deleteChild,
    // Access Control (native-access-control)
    accessGuard,
    activeRole,
    can: accessGuard.can,
    cannot: accessGuard.cannot,
    hasRole: accessGuard.hasRole,
    // Milestones
    milestoneRecords: milestonesHook.milestoneRecords,
    setMilestoneStatus: milestonesHook.setMilestoneStatus,
    // Vaccines
    vaccineRecords: vaccinesHook.vaccineRecords,
    setVaccineStatus: vaccinesHook.setVaccineStatus,
    // Medications
    medications: medicationsHook.medications,
    addMedication: medicationsHook.addMedication,
    toggleMedicationActive: medicationsHook.toggleMedicationActive,
    logMedicationDose: medicationsHook.logMedicationDose,
    deleteMedication: medicationsHook.deleteMedication,
    // Growth
    growthRecords: growthHook.growthRecords,
    addGrowthRecord: growthHook.addGrowthRecord,
    deleteGrowthRecord: growthHook.deleteGrowthRecord,
    // Teeth
    teethRecords: teethHook.teethRecords,
    toggleToothErupted: teethHook.toggleToothErupted,
    // Doctor Visits
    doctorVisits: visitsHook.doctorVisits,
    addDoctorVisit: visitsHook.addDoctorVisit,
    deleteDoctorVisit: visitsHook.deleteDoctorVisit,
    // Symptoms
    symptomLogs: symptomsHook.symptomLogs,
    addSymptomLog: symptomsHook.addSymptomLog,
    toggleSymptomResolved: symptomsHook.toggleSymptomResolved,
    // Actions
    resetToSampleData,
    clearDemoData,
    clearUserData,
    reloadUserData,
  };
}
