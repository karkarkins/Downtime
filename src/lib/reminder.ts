import * as Notifications from 'expo-notifications';

import { PASS_MINUTES, PAUSED_APPS, type PausedApp } from './paused-apps';
import type { PausedSource } from './types';

const reminderId = (source: PausedSource) => `pass-${source}`;

export type ReminderPermission = 'on' | 'off' | 'not-asked';

export async function getReminderPermission(): Promise<ReminderPermission> {
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  return granted ? 'on' : canAskAgain ? 'not-asked' : 'off';
}

/** Shows the iPhone's permission question if it hasn't been answered yet. */
export async function askForReminders(): Promise<ReminderPermission> {
  if ((await getReminderPermission()) === 'not-asked') {
    await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    });
  }
  return getReminderPermission();
}

/** Never throws: a missing reminder shouldn't stop you getting where you were going. */
export async function schedulePassReminder(app: PausedApp) {
  try {
    if ((await askForReminders()) !== 'on') return;
    await Notifications.scheduleNotificationAsync({
      // Reusing the id replaces an earlier reminder for the same app.
      identifier: reminderId(app.source),
      content: {
        title: `Your ${PASS_MINUTES} minutes on ${app.name} are up`,
        body: 'Tap for something better to do.',
        data: { pause: app.source },
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: PASS_MINUTES * 60,
      },
    });
  } catch (error) {
    console.warn('Could not schedule the reminder', error);
  }
}

export function cancelPassReminder(source: PausedSource) {
  Notifications.cancelScheduledNotificationAsync(reminderId(source)).catch(() => {});
  Notifications.dismissNotificationAsync(reminderId(source)).catch(() => {});
}

/** For when you've picked something to do, so nothing interrupts it. */
export function cancelAllReminders() {
  PAUSED_APPS.forEach((app) => cancelPassReminder(app.source));
}
