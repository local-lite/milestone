import * as Notifications from 'expo-notifications';
import {
  AndroidImportance,
  SchedulableTriggerInputTypes,
} from 'expo-notifications';
import { Platform } from 'react-native';
import type { Medication } from '../types';

// Configure foreground notification presentation
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const NOTIFICATION_CHANNELS = {
  MEDICATIONS: 'medications',
  MILESTONES: 'milestones',
  GENERAL: 'general',
} as const;

/**
 * Configure Android notification channels for distinct notification priority and sounds
 */
export async function setupNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    await Notifications.setNotificationChannelAsync(
      NOTIFICATION_CHANNELS.MEDICATIONS,
      {
        name: 'Medication Dose Reminders',
        description:
          'Alerts and daily reminders for scheduled pediatric medication doses',
        importance: AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#208AEF',
      },
    );

    await Notifications.setNotificationChannelAsync(
      NOTIFICATION_CHANNELS.MILESTONES,
      {
        name: 'Milestone Check-ins',
        description:
          'Reminders to record developmental milestones and surveillance checks',
        importance: AndroidImportance.DEFAULT,
        vibrationPattern: [0, 200, 200, 200],
        lightColor: '#10B981',
      },
    );

    await Notifications.setNotificationChannelAsync(
      NOTIFICATION_CHANNELS.GENERAL,
      {
        name: 'General Health Alerts',
        description: 'General updates and surveillance tips',
        importance: AndroidImportance.DEFAULT,
      },
    );
  } catch (error) {
    console.warn(
      '[NotificationService] Error creating notification channels:',
      error,
    );
  }
}

/**
 * Request notification permissions from the OS.
 * On Android 13+, channels must be established first.
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  try {
    await setupNotificationChannels();

    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    return finalStatus === 'granted';
  } catch (error) {
    console.warn(
      '[NotificationService] Error requesting notification permissions:',
      error,
    );
    return false;
  }
}

/**
 * Trigger an immediate friendly nudge notification
 */
export async function triggerLocalNotification(options: {
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channelId?: string;
}): Promise<string | null> {
  try {
    await setupNotificationChannels();

    const trigger = options.channelId ? { channelId: options.channelId } : null;

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: options.title,
        body: options.body,
        data: options.data,
        sound: 'default',
      },
      trigger,
    });

    return identifier;
  } catch (error) {
    console.warn(
      '[NotificationService] Error delivering local notification:',
      error,
    );
    return null;
  }
}

/**
 * Immediate nudge dispatched when Medication Reminders are activated
 */
export async function sendMedicationActivationNudge(
  activeMedications: Medication[],
  childName?: string,
): Promise<string | null> {
  const child = childName ? childName.trim() : 'your child';
  const activeCount = activeMedications.filter((m) => m.isActive).length;

  const title = '💊 Medication Reminders Active';
  let body = '';

  if (activeCount > 0) {
    const medNames = activeMedications
      .filter((m) => m.isActive)
      .slice(0, 2)
      .map((m) => m.name)
      .join(', ');
    const suffix = activeCount > 2 ? ` and ${activeCount - 2} more` : '';
    body = `Daily dose reminders are set for ${child}: ${medNames}${suffix}. Tap to view schedule.`;
  } else {
    body = `Daily dose notifications enabled for ${child}. Add prescriptions in the Health tab to schedule specific alerts.`;
  }

  return triggerLocalNotification({
    title,
    body,
    data: { url: '/(tabs)/health', type: 'medication_nudge' },
    channelId: NOTIFICATION_CHANNELS.MEDICATIONS,
  });
}

/**
 * Immediate nudge dispatched when Milestone Check-ins are activated
 */
export async function sendMilestoneActivationNudge(
  childName?: string,
  ageDescription?: string,
): Promise<string | null> {
  const child = childName ? childName.trim() : 'your child';
  const age = ageDescription ? ` (${ageDescription})` : '';

  return triggerLocalNotification({
    title: '🌟 Milestone Check-ins Active',
    body: `We'll help you track developmental milestones for ${child}${age}. Tap to see CDC milestone checklists.`,
    data: { url: '/(tabs)/milestones', type: 'milestone_nudge' },
    channelId: NOTIFICATION_CHANNELS.MILESTONES,
  });
}

export interface MedicationScheduleInfo {
  intervalHours: number | null;
  dueTime: Date;
  nextDoseTime: Date;
  nextDoseDisplay: string;
  isOverdue: boolean;
  statusLabel: string;
}

function formatScheduleTime(date: Date, referenceDate: Date): string {
  const timeStr = date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const refDay = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  ).getTime();
  const targetDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
  const diffDays = Math.round((targetDay - refDay) / (24 * 3600 * 1000));

  if (diffDays === 0) {
    return `Today at ${timeStr}`;
  } else if (diffDays === 1) {
    return `Tomorrow at ${timeStr}`;
  } else if (diffDays === -1) {
    return `Yesterday at ${timeStr}`;
  } else {
    const monthStr = date.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
    });
    return `${monthStr} at ${timeStr}`;
  }
}

/**
 * Parse medication frequency (e.g. "Every 4 hours", "Every 4–6 hours", "Twice daily", "q6h")
 * and compute the actual due dose timestamp and the next scheduled alarm timestamp.
 */
export function parseMedicationSchedule(
  med: Medication,
  referenceDate: Date = new Date(),
): MedicationScheduleInfo {
  const clean = (med.frequency || '').toLowerCase().trim();
  const refTime = referenceDate.getTime();

  // Match: "every 4 hours", "every 4–6 hours", "every 4 to 6 hours", "every 4 hrs", "every 4h", "q4h", "4 hours"
  const hourlyMatch =
    clean.match(
      /(?:every|q)?\s*(\d+)(?:\s*(?:–|-|to)\s*(\d+))?\s*(?:hours?|hrs?|h)\b/i,
    ) || clean.match(/every\s*(\d+)\s*$/i);
  let intervalHours: number | null = null;

  if (hourlyMatch) {
    const val = parseInt(hourlyMatch[1], 10);
    if (val > 0 && val <= 48) {
      intervalHours = val;
    }
  } else if (
    clean.includes('twice') ||
    clean.includes('bid') ||
    clean.includes('every 12')
  ) {
    intervalHours = 12;
  } else if (
    clean.includes('3 times') ||
    clean.includes('three times') ||
    clean.includes('tid') ||
    clean.includes('every 8')
  ) {
    intervalHours = 8;
  } else if (
    clean.includes('4 times') ||
    clean.includes('four times') ||
    clean.includes('qid') ||
    clean.includes('every 6')
  ) {
    intervalHours = 6;
  }

  let dueTimestamp: number;
  let nextAlarmTimestamp: number;
  let isOverdue = false;

  if (intervalHours) {
    if (med.lastDoseTime) {
      const lastTime = new Date(med.lastDoseTime).getTime();
      const firstDue = lastTime + intervalHours * 3600 * 1000;
      dueTimestamp = firstDue;

      if (firstDue <= refTime) {
        isOverdue = true;
        // Project forward only for future notification trigger
        let futureCandidate = firstDue;
        while (futureCandidate <= refTime) {
          futureCandidate += intervalHours * 3600 * 1000;
        }
        nextAlarmTimestamp = futureCandidate;
      } else {
        isOverdue = false;
        nextAlarmTimestamp = firstDue;
      }
    } else {
      // No dose logged yet: anchor from med.startDate datetime
      let anchorTime: number;
      if (med.startDate) {
        const parsedStart = new Date(med.startDate);
        if (!isNaN(parsedStart.getTime())) {
          anchorTime = parsedStart.getTime();
        } else {
          anchorTime = refTime;
        }
      } else {
        anchorTime = refTime;
      }

      if (anchorTime > refTime) {
        // First dose time is scheduled in the future
        dueTimestamp = anchorTime;
        nextAlarmTimestamp = anchorTime;
        isOverdue = false;
      } else {
        // Started today: next dose is anchor + interval (e.g. 10am + 4h = 14:00)
        const firstDue = anchorTime + intervalHours * 3600 * 1000;
        dueTimestamp = firstDue;

        if (firstDue <= refTime) {
          isOverdue = true;
          let futureCandidate = firstDue;
          while (futureCandidate <= refTime) {
            futureCandidate += intervalHours * 3600 * 1000;
          }
          nextAlarmTimestamp = futureCandidate;
        } else {
          isOverdue = false;
          nextAlarmTimestamp = firstDue;
        }
      }
    }
  } else {
    // Default once-daily schedule: use startDate hour/minute or default to 9:00 AM
    let targetHour = 9;
    let targetMinute = 0;
    if (med.startDate) {
      const parsedStart = new Date(med.startDate);
      if (!isNaN(parsedStart.getTime()) && med.startDate.includes('T')) {
        targetHour = parsedStart.getHours();
        targetMinute = parsedStart.getMinutes();
      }
    }

    const candidate = new Date(referenceDate);
    candidate.setHours(targetHour, targetMinute, 0, 0);

    if (med.lastDoseTime) {
      const lastDoseDate = new Date(med.lastDoseTime);
      const isTakenToday =
        lastDoseDate.toDateString() === referenceDate.toDateString();
      if (isTakenToday) {
        candidate.setDate(candidate.getDate() + 1);
        dueTimestamp = candidate.getTime();
        nextAlarmTimestamp = candidate.getTime();
        isOverdue = false;
      } else {
        dueTimestamp = candidate.getTime();
        if (candidate.getTime() <= refTime) {
          isOverdue = true;
          const nextDay = new Date(candidate);
          nextDay.setDate(nextDay.getDate() + 1);
          nextAlarmTimestamp = nextDay.getTime();
        } else {
          nextAlarmTimestamp = candidate.getTime();
          isOverdue = false;
        }
      }
    } else {
      dueTimestamp = candidate.getTime();
      if (candidate.getTime() <= refTime) {
        isOverdue = true;
        const nextDay = new Date(candidate);
        nextDay.setDate(nextDay.getDate() + 1);
        nextAlarmTimestamp = nextDay.getTime();
      } else {
        nextAlarmTimestamp = candidate.getTime();
        isOverdue = false;
      }
    }
  }

  const dueTime = new Date(dueTimestamp);
  const nextDoseTime = new Date(nextAlarmTimestamp);
  const displayDate = isOverdue ? dueTime : nextDoseTime;
  const nextDoseDisplay = formatScheduleTime(displayDate, referenceDate);
  const statusLabel = isOverdue ? 'Overdue: ' : 'Next alarm: ';

  return {
    intervalHours,
    dueTime,
    nextDoseTime,
    nextDoseDisplay,
    isOverdue,
    statusLabel,
  };
}

/**
 * Schedule dose reminders based on each active medication's frequency and last dose time
 */
export async function scheduleMedicationReminders(
  activeMedications: Medication[],
  childName?: string,
): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    await setupNotificationChannels();
    await cancelMedicationReminders();

    const activeList = activeMedications.filter((m) => m.isActive);
    if (activeList.length === 0) return;

    const child = childName ? childName.trim() : 'your child';

    for (const med of activeList) {
      const schedule = parseMedicationSchedule(med);

      if (schedule.intervalHours) {
        // 1. Schedule exact upcoming dose reminder
        await Notifications.scheduleNotificationAsync({
          identifier: `medication-dose-${med.id}-next`,
          content: {
            title: `💊 Dose Reminder: ${med.name}`,
            body: `Time for ${child}'s dose: ${med.dosage || 'Prescribed dose'} (${med.frequency}).`,
            data: {
              url: '/(tabs)/health',
              type: 'medication',
              medicationId: med.id,
            },
            sound: 'default',
          },
          trigger: {
            type: SchedulableTriggerInputTypes.DATE,
            date: schedule.nextDoseTime,
            channelId: NOTIFICATION_CHANNELS.MEDICATIONS,
          },
        });

        // 2. Pre-schedule subsequent sequential dose reminders (e.g. +4h, +8h, +12h)
        for (let i = 1; i <= 3; i++) {
          const subsequentDate = new Date(
            schedule.nextDoseTime.getTime() +
              i * schedule.intervalHours * 3600 * 1000,
          );
          await Notifications.scheduleNotificationAsync({
            identifier: `medication-dose-${med.id}-seq-${i}`,
            content: {
              title: `💊 Dose Reminder: ${med.name}`,
              body: `Time for ${child}'s dose: ${med.dosage || 'Prescribed dose'} (${med.frequency}).`,
              data: {
                url: '/(tabs)/health',
                type: 'medication',
                medicationId: med.id,
              },
              sound: 'default',
            },
            trigger: {
              type: SchedulableTriggerInputTypes.DATE,
              date: subsequentDate,
              channelId: NOTIFICATION_CHANNELS.MEDICATIONS,
            },
          });
        }
      } else {
        // Standard daily recurring schedule at 9:00 AM
        await Notifications.scheduleNotificationAsync({
          identifier: `medication-dose-${med.id}-daily`,
          content: {
            title: `💊 Dose Reminder: ${med.name}`,
            body: `Time for ${child}'s dose: ${med.dosage || 'Prescribed dose'} (${med.frequency || 'Daily'}).`,
            data: {
              url: '/(tabs)/health',
              type: 'medication',
              medicationId: med.id,
            },
            sound: 'default',
          },
          trigger: {
            type: SchedulableTriggerInputTypes.DAILY,
            hour: schedule.nextDoseTime.getHours(),
            minute: schedule.nextDoseTime.getMinutes(),
            channelId: NOTIFICATION_CHANNELS.MEDICATIONS,
          },
        });
      }
    }
  } catch (error) {
    console.warn(
      '[NotificationService] Error scheduling medication reminders:',
      error,
    );
  }
}

/**
 * Cancel all scheduled medication reminders
 */
export async function cancelMedicationReminders(): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notification of scheduled) {
      if (
        notification.identifier.startsWith('medication-dose-') ||
        notification.content.data?.type === 'medication'
      ) {
        await Notifications.cancelScheduledNotificationAsync(
          notification.identifier,
        );
      }
    }
  } catch (error) {
    console.warn(
      '[NotificationService] Error canceling medication reminders:',
      error,
    );
  }
}

/**
 * Schedule periodic milestone check-in reminders (e.g. every 7 days)
 */
export async function scheduleMilestoneCheckins(
  childName?: string,
  ageDescription?: string,
): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    await setupNotificationChannels();
    await cancelMilestoneCheckins();

    const child = childName ? childName.trim() : 'your child';
    const age = ageDescription ? ` for ${ageDescription}` : '';

    await Notifications.scheduleNotificationAsync({
      identifier: 'milestone-periodic-checkin',
      content: {
        title: `🌟 Milestone Check-in: ${child}`,
        body: `Time to check off new developmental milestones${age}! Track motor, cognitive & social progress.`,
        data: { url: '/(tabs)/milestones', type: 'milestone' },
        sound: 'default',
      },
      trigger: {
        type: SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 7 * 24 * 60 * 60, // Weekly interval
        repeats: true,
        channelId: NOTIFICATION_CHANNELS.MILESTONES,
      },
    });
  } catch (error) {
    console.warn(
      '[NotificationService] Error scheduling milestone check-ins:',
      error,
    );
  }
}

/**
 * Cancel all scheduled milestone check-ins
 */
export async function cancelMilestoneCheckins(): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notification of scheduled) {
      if (
        notification.identifier.startsWith('milestone-') ||
        notification.content.data?.type === 'milestone'
      ) {
        await Notifications.cancelScheduledNotificationAsync(
          notification.identifier,
        );
      }
    }
  } catch (error) {
    console.warn(
      '[NotificationService] Error canceling milestone check-ins:',
      error,
    );
  }
}
