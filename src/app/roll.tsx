import { router, useLocalSearchParams } from 'expo-router';

import { Button } from '@/components/button';
import { SuggestionPicker } from '@/components/suggestion-picker';
import { cancelAllReminders } from '@/lib/reminder';
import { parseSource } from '@/lib/roll';
import { useDowntime, useHydrated } from '@/store/store';

export default function RollScreen() {
  const source = parseSource(useLocalSearchParams<{ source?: string }>().source);
  const hydrated = useHydrated();
  const startActivity = useDowntime((s) => s.startActivity);

  if (!hydrated) return null;

  return (
    <SuggestionPicker
      askTime
      onStart={(suggestion) => {
        cancelAllReminders();
        startActivity(suggestion, source);
        router.dismissTo('/');
      }}
      onOpenLibrary={() => router.replace('/library')}>
      <Button title="Not this time" variant="plain" onPress={() => router.dismissTo('/')} />
    </SuggestionPicker>
  );
}
