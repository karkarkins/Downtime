import type { PauseEntry } from './types';

const WEEK = 7 * 24 * 3_600_000;

/** Pauses in the last seven days, and how many ended in something other than scrolling. */
export function weeklyPauses(pauses: PauseEntry[], now = Date.now()) {
  const recent = pauses.filter((p) => now - p.at < WEEK);
  return {
    total: recent.length,
    away: recent.filter((p) => p.outcome === 'started' || p.outcome === 'left').length,
  };
}

const REPEAT_WINDOW = 60_000;

/**
 * Adds a pause. Bouncing straight back to the app shows the pause again, so that counts as the
 * same one until it's answered.
 */
export function addPause(pauses: PauseEntry[], entry: PauseEntry): PauseEntry[] {
  const [last, ...rest] = pauses;
  const repeat =
    last?.outcome === 'ignored' &&
    last.source === entry.source &&
    entry.at - last.at < REPEAT_WINDOW;
  return [entry, ...(repeat ? rest : pauses)];
}
