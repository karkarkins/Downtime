import { useEffect } from 'react';
import { Platform } from 'react-native';

import { widgetTimeline } from '@/lib/widget-ideas';
import { useDowntime, useHydrated } from '@/store/store';
import NextIdea from '@/widgets/next-idea';

/** Gives the home screen widget fresh ideas on launch and whenever the library changes. */
export function useWidgetSync() {
  const hydrated = useHydrated();
  const activities = useDowntime((s) => s.activities);

  useEffect(() => {
    if (Platform.OS !== 'ios' || !hydrated) return;
    try {
      const timeline = widgetTimeline(activities, Date.now());
      if (timeline.length > 0) NextIdea.updateTimeline(timeline);
      else NextIdea.updateSnapshot({});
    } catch (error) {
      // The widget is an extra; it must never stop the app or the pause from working.
      console.warn('Could not update the widget', error);
    }
  }, [hydrated, activities]);
}
