import { useCallback, useEffect, useState } from 'react';
import { AppState, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { timeAgo } from '@/lib/format';
import { PAUSED_APPS, PASS_MINUTES } from '@/lib/paused-apps';
import DowntimePause from '../../modules/downtime-pause';

const STEPS = [
  'Open the Shortcuts app and go to the Automation tab.',
  'Tap +, then choose App.',
  'Choose Instagram, keep "Is Opened" selected, and choose Run Immediately. Tap Next.',
  'Create a new shortcut and search for "Pause Before Scrolling".',
  'Tap App in the action and choose Instagram. Tap Done.',
  'Repeat for TikTok, choosing TikTok both times.',
];

const readStatus = () =>
  PAUSED_APPS.map((app) => ({ app, status: DowntimePause?.getStatus(app.source) }));

export default function PauseSetupScreen() {
  const [rows, setRows] = useState(readStatus);
  const refresh = useCallback(() => setRows(readStatus()), []);

  // You leave to set things up in Shortcuts, so check again on return.
  useEffect(() => {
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
      {STEPS.map((step, i) => (
        <ThemedText key={step}>
          {i + 1}. {step}
        </ThemedText>
      ))}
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
