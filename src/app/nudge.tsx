import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { openFirst, PASS_MINUTES, pausedApp, type PausedApp } from '@/lib/paused-apps';
import { parseSource } from '@/lib/roll';
import type { TriggerSource } from '@/lib/types';
import DowntimePause from '../../modules/downtime-pause';

const PROMPTS: Record<TriggerSource, string> = {
  manual: 'Got some free time?',
  'leaving-work': "Heading home. What'll you do with your evening?",
  'arrived-home': "You're home. Got some free time?",
  instagram: 'About to scroll? Got some free time instead?',
  tiktok: 'About to scroll? Got some free time instead?',
};

/** Opened by the Shortcuts automation, or by deep link (downtime://nudge?source=…). */
export default function NudgeScreen() {
  const source = parseSource(useLocalSearchParams<{ source?: string }>().source);
  const app = pausedApp(source);
  const [openFailed, setOpenFailed] = useState(false);

  async function scrollAnyway(target: PausedApp) {
    // The pass has to exist first: opening the app fires the automation again.
    DowntimePause?.grantPass(target.source, PASS_MINUTES * 60);
    if (await openFirst(target.urls, (url) => Linking.openURL(url))) {
      router.dismissTo('/');
    } else {
      setOpenFailed(true);
    }
  }

  return (
    <ThemedView style={styles.container}>
      <View style={styles.hero}>
        <ThemedText style={styles.emoji}>⏸️</ThemedText>
        <ThemedText type="subtitle" style={styles.center}>
          {PROMPTS[source]}
        </ThemedText>
        {app && openFailed && (
          <ThemedText themeColor="textSecondary" style={styles.center}>
            Couldn&apos;t open {app.name} from here. Open it yourself; it won&apos;t be paused for{' '}
            {PASS_MINUTES} minutes.
          </ThemedText>
        )}
      </View>
      <View style={styles.actions}>
        <Button
          title="I'm free, roll something"
          size="large"
          onPress={() => router.replace({ pathname: '/roll', params: { source } })}
        />
        <Button
          title={app ? 'Never mind' : 'Not now'}
          variant={app ? 'secondary' : 'plain'}
          onPress={() => router.dismissTo('/')}
        />
        {app && (
          <Button
            title={`Scroll anyway (${PASS_MINUTES} min)`}
            variant="plain"
            onPress={() => scrollAnyway(app)}
          />
        )}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: Spacing.four, justifyContent: 'space-between' },
  hero: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: Spacing.three },
  emoji: { fontSize: 64, lineHeight: 76 },
  center: { textAlign: 'center' },
  actions: { gap: Spacing.two, paddingBottom: Spacing.three },
});
