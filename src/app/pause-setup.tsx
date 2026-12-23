import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform, ScrollView, StyleSheet } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { timeAgo } from '@/lib/format';
import { PAUSED_APPS, PASS_MINUTES } from '@/lib/paused-apps';
import { askForReminders, getReminderPermission, type ReminderPermission } from '@/lib/reminder';
import DowntimePause from '../../modules/downtime-pause';

// Wording matches Shortcuts on iOS 26.
const stepsFor = (name: string) => [
  'Open the Shortcuts app and tap Automation at the bottom. The + on the Shortcuts tab makes something else.',
  'Tap + and scroll down to the trigger called App.',
  `Choose ${name}. Keep "Is Opened" ticked, choose Run Immediately, and tap Next.`,
  'Tap Create New Shortcut, then search for "Pause Before Scrolling" and tap it.',
  `The action says "Pause before opening App". Tap the word App, choose ${name}, and tap Done.`,
];

const REMINDER_TEXT: Record<ReminderPermission, string> = {
  on: 'On. You get a notification when your 10 minutes are up.',
  off: 'Off. Allow notifications for DownTime in Settings to be told when your 10 minutes are up.',
  'not-asked': 'Get a notification when your 10 minutes are up.',
};

const readStatus = () =>
  PAUSED_APPS.map((app) => ({ app, status: DowntimePause?.getStatus(app.source) }));

export default function PauseSetupScreen() {
  const [rows, setRows] = useState(readStatus);
  const [reminders, setReminders] = useState<ReminderPermission>('not-asked');
  const refresh = useCallback(() => {
    setRows(readStatus());
    getReminderPermission().then(setReminders);
  }, []);

  // You leave to set things up in Shortcuts, so check again on return.
  useEffect(() => {
    getReminderPermission().then(setReminders);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const supported = DowntimePause?.isSupported() ?? false;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {!supported && (
        <ThemedText themeColor="textSecondary">
          The pause needs the iPhone app on iOS 26 or later.
        </ThemedText>
      )}

      {rows.map(({ app, status }) => (
        <ThemedView key={app.source} type="backgroundElement" style={styles.card}>
          <ThemedText type="smallBold">{app.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {status?.lastRunAt
              ? `Automation last ran ${timeAgo(status.lastRunAt)}`
              : 'Automation has not run yet'}
          </ThemedText>
        </ThemedView>
      ))}

      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.heading}>
        SET UP ONCE PER APP
      </ThemedText>
      {stepsFor('Instagram').map((step, i) => (
        <ThemedText key={step}>
          {i + 1}. {step}
        </ThemedText>
      ))}
      <ThemedText>Then do the same again, choosing TikTok both times.</ThemedText>

      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.heading}>
        10-MINUTE REMINDER
      </ThemedText>
      <ThemedText>{REMINDER_TEXT[reminders]}</ThemedText>
      {reminders === 'not-asked' && (
        <Button
          title="Turn on reminders"
          variant="secondary"
          onPress={() => askForReminders().then(setReminders)}
        />
      )}
      {reminders === 'off' && Platform.OS === 'ios' && (
        <Button title="Open Settings" variant="secondary" onPress={() => Linking.openSettings()} />
      )}

      <ThemedText themeColor="textSecondary">
        &quot;Scroll anyway&quot; lets you back in for {PASS_MINUTES} minutes. After that, the next
        opening is paused again.
      </ThemedText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, gap: Spacing.three },
  card: { gap: Spacing.one, padding: Spacing.three, borderRadius: 16 },
  heading: { marginTop: Spacing.two },
});
