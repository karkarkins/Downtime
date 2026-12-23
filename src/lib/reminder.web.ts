// Reminders are for the phone app only.
import type { ReminderPermission } from './reminder';

export const getReminderPermission = async (): Promise<ReminderPermission> => 'off';
export const askForReminders = getReminderPermission;
export async function schedulePassReminder() {}
export function cancelPassReminder() {}
export function cancelAllReminders() {}
