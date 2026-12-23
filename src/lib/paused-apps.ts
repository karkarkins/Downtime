import type { TriggerSource } from './types';

/** How long "Scroll anyway" lets you back in without another pause. */
export const PASS_MINUTES = 10;

export type PausedApp = {
  source: Extract<TriggerSource, 'instagram' | 'tiktok'>;
  name: string;
  /** Links that open the app, tried in order. */
  urls: readonly string[];
};

export const PAUSED_APPS: readonly PausedApp[] = [
  { source: 'instagram', name: 'Instagram', urls: ['instagram://'] },
  // TikTok documents two schemes; which one works depends on the region of the app.
  { source: 'tiktok', name: 'TikTok', urls: ['snssdk1233://', 'snssdk1180://'] },
];

export function pausedApp(source: TriggerSource) {
  return PAUSED_APPS.find((a) => a.source === source);
}

/** Opens the first link that works. False if none did. */
export async function openFirst(
  urls: readonly string[],
  open: (url: string) => Promise<unknown>,
): Promise<boolean> {
  for (const url of urls) {
    try {
      await open(url);
      return true;
    } catch {
      // Not installed under this link; try the next one.
    }
  }
  return false;
}
