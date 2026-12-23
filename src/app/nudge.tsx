import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';

import { Button } from '@/components/button';
import { SuggestionPicker } from '@/components/suggestion-picker';
import { ThemedText } from '@/components/themed-text';
import { openFirst, PASS_MINUTES, pausedApp, type PausedApp } from '@/lib/paused-apps';
import { cancelAllReminders, cancelPassReminder, schedulePassReminder } from '@/lib/reminder';
import { parseSource } from '@/lib/roll';
import type { PauseOutcome, TriggerSource } from '@/lib/types';
import { useDowntime, useHydrated } from '@/store/store';
import DowntimePause from '../../modules/downtime-pause';

const PROMPTS: Record<TriggerSource, string> = {
  manual: 'Got some free time?',
  'leaving-work': "Heading home. What'll you do with your evening?",
  'arrived-home': "You're home. Got some free time?",
  instagram: 'Before Instagram, how about this?',
  tiktok: 'Before TikTok, how about this?',
};

/** Opened by the Shortcuts automation, the 10-minute reminder, or downtime://nudge?source=… */
export default function NudgeScreen() {
  const source = parseSource(useLocalSearchParams<{ source?: string }>().source);
  const hydrated = useHydrated();
  return hydrated ? <Pause source={source} /> : null;
}

function Pause({ source }: { source: TriggerSource }) {
  const app = pausedApp(source);
  const startActivity = useDowntime((s) => s.startActivity);
  const recordPause = useDowntime((s) => s.recordPause);
  const setPauseOutcome = useDowntime((s) => s.setPauseOutcome);
  const [openFailed, setOpenFailed] = useState(false);
  const pauseId = useRef<string>(undefined);

  useEffect(() => {
    if (!app || pauseId.current) return;
    pauseId.current = recordPause(app.source);
    // You're already here, so the reminder has nothing left to say.
    cancelPassReminder(app.source);
  }, [app, recordPause]);

  const end = (outcome: PauseOutcome) => {
    if (pauseId.current) setPauseOutcome(pauseId.current, outcome);
  };

  async function scrollAnyway(target: PausedApp) {
    end('scrolled');
    // Set these up first: opening the app fires the automation again.
    await schedulePassReminder(target);
    DowntimePause?.grantPass(target.source, PASS_MINUTES * 60);
    if (await openFirst(target.urls, (url) => Linking.openURL(url))) {
      router.dismissTo('/');
    } else {
      setOpenFailed(true);
    }
  }

  return (
    <SuggestionPicker
      title={PROMPTS[source]}
      onStart={(suggestion) => {
        end('started');
        cancelAllReminders();
        startActivity(suggestion, source);
        router.dismissTo('/');
      }}
      onOpenLibrary={() => router.replace('/library')}>
      <Button
        title={app ? 'Never mind' : 'Not now'}
        variant="plain"
        onPress={() => {
          end('left');
          router.dismissTo('/');
        }}
      />
      {app && (
        <Button
          title={`Scroll anyway (${PASS_MINUTES} min)`}
          variant="plain"
          onPress={() => scrollAnyway(app)}
        />
      )}
      {app && openFailed && (
        <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
          Couldn&apos;t open {app.name} from here. Open it yourself; it won&apos;t be paused for{' '}
          {PASS_MINUTES} minutes.
        </ThemedText>
      )}
    </SuggestionPicker>
  );
}
