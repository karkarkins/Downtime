import type { Activity } from './types';

export type ActivityInput = Pick<
  Activity,
  'name' | 'emoji' | 'location' | 'minutes' | 'energy' | 'firstStep' | 'upNext'
>;

const DEFAULTS = {
  minutes: 30,
  energy: 'medium',
  firstStep: '',
  upNext: [] as string[],
} as const;

const starter = (input: Omit<ActivityInput, 'upNext'>): ActivityInput => ({ ...input, upNext: [] });

export const STARTER_ACTIVITIES: ActivityInput[] = [
  starter({
    name: 'Play drums',
    emoji: '🥁',
    location: 'home',
    minutes: 30,
    energy: 'high',
    firstStep: 'Sit down and play along to one song',
  }),
  starter({
    name: 'Play video games',
    emoji: '🎮',
    location: 'home',
    minutes: 60,
    energy: 'medium',
    firstStep: 'Load your current save',
  }),
  starter({
    name: 'Watch anime',
    emoji: '🍥',
    location: 'home',
    minutes: 30,
    energy: 'low',
    firstStep: 'Press play on one episode',
  }),
  starter({
    name: 'Watch a movie',
    emoji: '🎬',
    location: 'home',
    minutes: 60,
    energy: 'low',
    firstStep: 'Press play on the first pick',
  }),
  starter({
    name: 'Read a book',
    emoji: '📖',
    location: 'anywhere',
    minutes: 10,
    energy: 'low',
    firstStep: 'Read one page',
  }),
  starter({
    name: 'Call a friend',
    emoji: '📞',
    location: 'anywhere',
    minutes: 10,
    energy: 'medium',
    firstStep: 'Pick one name and call',
  }),
  starter({
    name: 'Journal',
    emoji: '✏️',
    location: 'anywhere',
    minutes: 10,
    energy: 'low',
    firstStep: 'Write one sentence about today',
  }),
  starter({
    name: 'Go for a walk',
    emoji: '🚶',
    location: 'anywhere',
    minutes: 10,
    energy: 'medium',
    firstStep: 'Put your shoes on',
  }),
];

// Only for libraries from before version 2: the plan's activities that aren't for everyone.
const ADDED_IN_V2: ActivityInput[] = [
  ...STARTER_ACTIVITIES,
  starter({
    name: 'Work on DownTime',
    emoji: '⏸️',
    location: 'anywhere',
    minutes: 30,
    energy: 'medium',
    firstStep: 'Write down one idea or next step',
  }),
];

export function createActivity(input: ActivityInput, id: string, now = Date.now()): Activity {
  return { ...input, id, archived: false, createdAt: now };
}

type ActivityV1 = Pick<Activity, 'id' | 'name' | 'emoji' | 'location' | 'archived' | 'createdAt'>;

/** Adds the new details to a version 1 library, plus the starter activities it doesn't have. */
export function upgradeLibrary(old: ActivityV1[], newId: () => string): Activity[] {
  const key = (name: string) => name.trim().toLowerCase();
  const known = new Map(ADDED_IN_V2.map((a) => [key(a.name), a]));
  const upgraded = old.map((a) => {
    const { minutes, energy, firstStep } = known.get(key(a.name)) ?? DEFAULTS;
    return { ...a, minutes, energy, firstStep, upNext: [] };
  });
  const have = new Set(old.map((a) => key(a.name)));
  const missing = ADDED_IN_V2.filter((a) => !have.has(key(a.name)));
  return [...upgraded, ...missing.map((a) => createActivity(a, newId()))];
}
