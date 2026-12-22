import type { Activity } from './types';

export type WidgetIdea = { emoji: string; name: string };

const HOURS_PER_IDEA = 3;
const MAX_IDEAS = 8;

/**
 * Activities for the widget to rotate through, so it changes during the day without the app
 * being opened.
 */
export function widgetTimeline(
  activities: Activity[],
  now: number,
  random: () => number = Math.random,
): { date: Date; props: WidgetIdea }[] {
  const pool = activities.filter((a) => !a.archived);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, MAX_IDEAS).map((a, i) => ({
    date: new Date(now + i * HOURS_PER_IDEA * 3_600_000),
    props: { emoji: a.emoji, name: a.name },
  }));
}
