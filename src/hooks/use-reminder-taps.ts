import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';

import { showPause } from '@/lib/show-pause';

// With DownTime already on screen, there's no scrolling to interrupt.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Opens the pause when you tap the 10-minute reminder, even if the app was closed. */
export function useReminderTaps() {
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    const source = response?.notification.request.content.data?.pause;
    if (typeof source !== 'string') return;
    // Forget it, or the next launch would open the pause again.
    Notifications.clearLastNotificationResponse();
    showPause(source);
  }, [response]);
}
