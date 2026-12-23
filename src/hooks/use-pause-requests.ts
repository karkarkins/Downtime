import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import DowntimePause from '../../modules/downtime-pause';

/** Shows the pause screen when the Shortcuts automation asks for one. */
export function usePauseRequests() {
  useEffect(() => {
    if (!DowntimePause) return;
    const native = DowntimePause;

    const showPending = () => {
      const source = native.takePendingPause();
      if (!source) return;
      // Close whatever was open, so "Not now" never lands on a half-finished screen.
      if (router.canDismiss()) router.dismissAll();
      router.push({ pathname: '/nudge', params: { source } });
    };

    // The request can come before this code has loaded, so also look on launch and on return.
    showPending();
    const requests = native.addListener('onPauseRequested', showPending);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') showPending();
    });
    return () => {
      requests.remove();
      appState.remove();
    };
  }, []);
}
