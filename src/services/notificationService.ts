import * as Notifications from 'expo-notifications';
import {
  AndroidImportance,
  SchedulableTriggerInputTypes,
} from 'expo-notifications';
import { Platform } from 'react-native';
import type { Medication } from '../types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const NOTIFICATION_CHANNELS = {
  MEDICATIONS: 'medications',
  MILESTONES: 'milestones',
  GENERAL: 'general',
} as const;

export async function setupNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const defs = [
    {
      id: NOTIFICATION_CHANNELS.MEDICATIONS,
      name: 'Medicine Dose Reminders',
      importance: AndroidImportance.HIGH,
      lightColor: '#208AEF',
    },
    {
      id: NOTIFICATION_CHANNELS.MILESTONES,
      name: 'Milestone Check-ins',
      importance: AndroidImportance.DEFAULT,
      lightColor: '#10B981',
    },
    {
      id: NOTIFICATION_CHANNELS.GENERAL,
      name: 'General Health Alerts',
      importance: AndroidImportance.DEFAULT,
      lightColor: '#208AEF',
    },
  ];
  for (const ch of defs) {
    await Notifications.setNotificationChannelAsync(ch.id, ch).catch(() => {});
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await setupNotificationChannels();
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

async function triggerLocalNotification(options: {
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channelId?: string;
}): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    await setupNotificationChannels();
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: options.title,
        body: options.body,
        data: options.data,
        sound: true,
      },
      trigger:
        options.channelId && Platform.OS === 'android'
          ? { channelId: options.channelId }
          : null,
    });
  } catch {
    return null;
  }
}

export async function sendMedicationActivationNudge(
  activeMedications: Medication[],
  childName?: string,
): Promise<string | null> {
  const child = childName?.trim() || 'your child';
  const active = activeMedications.filter((m) => m.isActive);
  const body =
    active.length > 0
      ? `Daily dose reminders are on for ${child}: ${active
          .slice(0, 2)
          .map((m) => m.name)
          .join(
            ', ',
          )}${active.length > 2 ? ` and ${active.length - 2} more` : ''}.`
      : `Daily medicine reminders are on for ${child}. Add medicines in the Care tab to schedule alerts.`;
  return triggerLocalNotification({
    title: '💊 Medicine Reminders Active',
    body,
    data: { url: '/(tabs)/care', type: 'medication_nudge' },
    channelId: NOTIFICATION_CHANNELS.MEDICATIONS,
  });
}

export async function sendMilestoneActivationNudge(
  childName?: string,
  ageDescription?: string,
): Promise<string | null> {
  const child = childName?.trim() || 'your child';
  const age = ageDescription ? ` (${ageDescription})` : '';
  return triggerLocalNotification({
    title: '🌟 Milestone Check-ins Active',
    body: `We'll remind you to check milestones for ${child}${age}. Tap to view checklists.`,
    data: { url: '/(tabs)/milestones', type: 'milestone_nudge' },
    channelId: NOTIFICATION_CHANNELS.MILESTONES,
  });
}

interface MedicationScheduleInfo {
  intervalHours: number | null;
  dueTime: Date;
  nextDoseTime: Date;
  isOverdue: boolean;
  statusLabel: string;
}

function formatScheduleTime(date: Date, ref: Date): string {
  const timeStr = date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const dayDiff = Math.round(
    (new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() -
      new Date(ref.getFullYear(), ref.getMonth(), ref.getDate()).getTime()) /
      86_400_000,
  );
  if (dayDiff === 0) return `Today, ${timeStr}`;
  if (dayDiff === 1) return `Tomorrow, ${timeStr}`;
  if (dayDiff === -1) return `Yesterday, ${timeStr}`;
  return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${timeStr}`;
}

export function parseMedicationSchedule(
  med: Medication,
  now: Date = new Date(),
): MedicationScheduleInfo {
  const f = (med.frequency || '').toLowerCase();
  let intervalHours: number | null = null;
  const everyH = f.match(/every\s+(\d+)\s*(?:-\s*\d+\s*)?h/);
  if (everyH) intervalHours = parseInt(everyH[1], 10);
  else if (f.includes('twice') || f.includes('2x') || f.includes('bid'))
    intervalHours = 12;
  else if (f.includes('three') || f.includes('3x') || f.includes('tid'))
    intervalHours = 8;
  else if (f.includes('four') || f.includes('4x') || f.includes('qid'))
    intervalHours = 6;
  else if (f.includes('daily') || f.includes('once')) intervalHours = 24;

  const last = med.lastDoseTime ? new Date(med.lastDoseTime) : null;
  const base = last && !Number.isNaN(last.getTime()) ? last : now;
  const dueTime = new Date(base.getTime() + (intervalHours ?? 24) * 3_600_000);
  const isOverdue = Boolean(last && dueTime.getTime() < now.getTime());
  const nextDoseTime = isOverdue ? now : dueTime;

  return {
    intervalHours,
    dueTime,
    nextDoseTime,
    isOverdue,
    statusLabel: isOverdue
      ? 'Due now'
      : `Next: ${formatScheduleTime(nextDoseTime, now)}`,
  };
}

async function cancelScheduledByType(
  type: 'medication_reminder' | 'milestone_checkin',
) {
  if (Platform.OS === 'web') return;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const req of scheduled) {
      if (req.content.data?.type === type) {
        await Notifications.cancelScheduledNotificationAsync(req.identifier);
      }
    }
  } catch {}
}

export async function cancelMedicationReminders(): Promise<void> {
  await cancelScheduledByType('medication_reminder');
}

export async function cancelMilestoneCheckins(): Promise<void> {
  await cancelScheduledByType('milestone_checkin');
}

export async function scheduleMedicationReminders(
  medications: Medication[],
  childName?: string,
): Promise<void> {
  await cancelMedicationReminders();
  const active = medications.filter((m) => m.isActive);
  if (Platform.OS === 'web' || active.length === 0) return;
  await setupNotificationChannels();
  const child = childName?.trim() || 'your child';
  for (const med of active) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `💊 Time for ${med.name}`,
          body: `${med.dosage} for ${child} (${med.frequency}).`,
          data: {
            type: 'medication_reminder',
            medId: med.id,
            url: '/(tabs)/care',
          },
        },
        trigger: {
          type: SchedulableTriggerInputTypes.DAILY,
          hour: 9,
          minute: 0,
          ...(Platform.OS === 'android'
            ? { channelId: NOTIFICATION_CHANNELS.MEDICATIONS }
            : {}),
        },
      });
    } catch {}
  }
}

export async function scheduleMilestoneCheckins(
  childName?: string,
  ageDescription?: string,
): Promise<void> {
  await cancelMilestoneCheckins();
  if (Platform.OS === 'web') return;
  await setupNotificationChannels();
  const child = childName?.trim() || 'your child';
  const age = ageDescription ? ` (${ageDescription})` : '';
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `🌟 Weekly Milestone Check-in`,
        body: `Review new milestones for ${child}${age}.`,
        data: { type: 'milestone_checkin', url: '/(tabs)/milestones' },
      },
      trigger: {
        type: SchedulableTriggerInputTypes.WEEKLY,
        weekday: 1,
        hour: 10,
        minute: 0,
        ...(Platform.OS === 'android'
          ? { channelId: NOTIFICATION_CHANNELS.MILESTONES }
          : {}),
      },
    });
  } catch {}
}
