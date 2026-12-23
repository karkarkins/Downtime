import type { Activity, ActivityMinutes, TriggerSource } from './types';

const SOURCES: readonly TriggerSource[] = [
  'manual',
  'leaving-work',
  'arrived-home',
  'instagram',
  'tiktok',
];

export function parseSource(value: unknown): TriggerSource {
  return SOURCES.includes(value as TriggerSource) ? (value as TriggerSource) : 'manual';
}

/** The first suggestion plus two rerolls. More would turn rolling into its own slot machine. */
export const MAX_ROLLS = 3;

export type Suggestion = { activity: Activity; pick?: string };

/** Activities you can do right now, where you are and in the time you have. */
export function eligibleActivities(
  activities: Activity[],
  { atHome, minutes }: { atHome: boolean; minutes?: ActivityMinutes },
) {
  return activities.filter(
    (a) =>
      !a.archived &&
      (atHome || a.location === 'anywhere') &&
      (minutes === undefined || a.minutes <= minutes),
  );
}

/**
 * Random suggestion that hasn't been seen in this roll. It also avoids the activity from last
 * time when there's another option.
 */
export function pickSuggestion(
  candidates: Activity[],
  { seen = [], lastId }: { seen?: string[]; lastId?: string } = {},
  random: () => number = Math.random,
): Suggestion | undefined {
  const unseen = candidates.filter((a) => !seen.includes(a.id));
  if (unseen.length === 0) return undefined;
  const fresh = unseen.filter((a) => a.id !== lastId);
  const pool = fresh.length > 0 ? fresh : unseen;
  const activity = pool[Math.floor(random() * pool.length)];
  const pick = activity.upNext[Math.floor(random() * activity.upNext.length)];
  return pick ? { activity, pick } : { activity };
}
