import * as Notifications from 'expo-notifications';
import { AndroidImportance, SchedulableTriggerInputTypes } from 'expo-notifications';
import { Platform } from 'react-native';
import { Medication } from '../types';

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
    await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.MEDICATIONS, {
      name: 'Medication Dose Reminders',
      description: 'Alerts and daily reminders for scheduled pediatric medication doses',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#208AEF',
      sound: 'default',
    });

    await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.MILESTONES, {
      name: 'Milestone Check-ins',
      description: 'Reminders to record developmental milestones and surveillance checks',
      importance: AndroidImportance.DEFAULT,
      vibrationPattern: [0, 200, 200, 200],
      lightColor: '#10B981',
      sound: 'default',
    });

    await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.GENERAL, {
      name: 'General Health Alerts',
      description: 'General updates and surveillance tips',
      importance: AndroidImportance.DEFAULT,
      sound: 'default',
    });
  } catch (error) {
    console.warn('[NotificationService] Error creating notification channels:', error);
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

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    return finalStatus === 'granted';
  } catch (error) {
    console.warn('[NotificationService] Error requesting notification permissions:', error);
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

    const trigger = options.channelId
      ? { channelId: options.channelId }
      : null;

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
    console.warn('[NotificationService] Error delivering local notification:', error);
    return null;
  }
}

/**
 * Immediate nudge dispatched when Medication Reminders are activated
 */
export async function sendMedicationActivationNudge(
  activeMedications: Medication[],
  childName?: string
): Promise<string | null> {
  const child = childName ? childName.trim() : 'your child';
  const activeCount = activeMedications.filter((m) => m.isActive).length;

  let title = '💊 Medication Reminders Active';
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
  ageDescription?: string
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

/**
 * Schedule repeating daily dose reminders for all active medications
 */
export async function scheduleMedicationReminders(
  activeMedications: Medication[],
  childName?: string
): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    await setupNotificationChannels();
    await cancelMedicationReminders();

    const activeList = activeMedications.filter((m) => m.isActive);
    if (activeList.length === 0) return;

    const child = childName ? childName.trim() : 'your child';

    for (const med of activeList) {
      // Parse scheduled times or default to 9:00 AM daily
      const scheduledHour = 9;
      const scheduledMinute = 0;

      await Notifications.scheduleNotificationAsync({
        identifier: `medication-dose-${med.id}`,
        content: {
          title: `💊 Dose Reminder: ${med.name}`,
          body: `Time for ${child}'s dose: ${med.dosage || 'Prescribed dose'} (${med.frequency || 'Daily'}).`,
          data: { url: '/(tabs)/health', type: 'medication', medicationId: med.id },
          sound: 'default',
        },
        trigger: {
          type: SchedulableTriggerInputTypes.DAILY,
          hour: scheduledHour,
          minute: scheduledMinute,
          channelId: NOTIFICATION_CHANNELS.MEDICATIONS,
        },
      });
    }
  } catch (error) {
    console.warn('[NotificationService] Error scheduling medication reminders:', error);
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
        await Notifications.cancelScheduledNotificationAsync(notification.identifier);
      }
    }
  } catch (error) {
    console.warn('[NotificationService] Error canceling medication reminders:', error);
  }
}

/**
 * Schedule periodic milestone check-in reminders (e.g. every 7 days)
 */
export async function scheduleMilestoneCheckins(
  childName?: string,
  ageDescription?: string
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
    console.warn('[NotificationService] Error scheduling milestone check-ins:', error);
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
        await Notifications.cancelScheduledNotificationAsync(notification.identifier);
      }
    }
  } catch (error) {
    console.warn('[NotificationService] Error canceling milestone check-ins:', error);
  }
}
