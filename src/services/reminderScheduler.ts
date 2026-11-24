import type { LocalFirstClient } from 'local-lite';
import type { Medication } from '../types';
import {
  cancelMedicationReminders,
  cancelMilestoneCheckins,
  scheduleMedicationReminders,
  scheduleMilestoneCheckins,
} from './notificationService';

export const MEDICATION_REMINDER_JOB_ID = 'milestone_medication_reminders';
export const MILESTONE_CHECKIN_JOB_ID = 'milestone_developmental_checkins';

export interface ReminderScheduleOptions {
  doseReminders: boolean;
  milestoneReminders: boolean;
  childName?: string;
  childAgeLabel?: string;
}

/**
 * Registers and toggles persistent local-lite scheduler jobs that keep
 * Expo local notifications aligned with SQLite medication and milestone data.
 */
export async function syncReminderJobs(
  client: LocalFirstClient,
  options: ReminderScheduleOptions,
): Promise<void> {
  try {
    await client.scheduler.register({
      id: MEDICATION_REMINDER_JOB_ID,
      name: 'Sync medication dose reminders',
      schedule: 'every 1 hour',
      enabled: options.doseReminders,
      handler: async () => {
        const meds = await client.findMany<Medication>('medications');
        const activeMeds = meds.filter((m) => Boolean(m.isActive));
        if (activeMeds.length > 0) {
          await scheduleMedicationReminders(activeMeds, options.childName);
        } else {
          await cancelMedicationReminders();
        }
      },
    });

    if (options.doseReminders) {
      await client.scheduler.enable(MEDICATION_REMINDER_JOB_ID);
    } else {
      await client.scheduler.disable(MEDICATION_REMINDER_JOB_ID);
    }

    await client.scheduler.register({
      id: MILESTONE_CHECKIN_JOB_ID,
      name: 'Sync developmental milestone check-ins',
      schedule: 'daily',
      enabled: options.milestoneReminders,
      handler: async () => {
        if (options.childName) {
          await scheduleMilestoneCheckins(
            options.childName,
            options.childAgeLabel,
          );
        } else {
          await cancelMilestoneCheckins();
        }
      },
    });

    if (options.milestoneReminders) {
      await client.scheduler.enable(MILESTONE_CHECKIN_JOB_ID);
    } else {
      await client.scheduler.disable(MILESTONE_CHECKIN_JOB_ID);
    }

    if (options.doseReminders || options.milestoneReminders) {
      client.scheduler.start();
    } else {
      client.scheduler.stop();
    }
  } catch (err) {
    console.warn('[local-lite scheduler] Could not sync reminder jobs:', err);
  }
}
