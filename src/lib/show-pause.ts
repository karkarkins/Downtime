import { router } from 'expo-router';

/** Opens the pause screen, closing whatever was open so its buttons lead straight home. */
export function showPause(source: string) {
  if (router.canDismiss()) router.dismissAll();
  router.push({ pathname: '/nudge', params: { source } });
}
