import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  createActivity,
  STARTER_ACTIVITIES,
  upgradeLibrary,
  type ActivityInput,
} from '@/lib/library';
import { addPause } from '@/lib/pauses';
import type { Suggestion } from '@/lib/roll';
import type {
  Activity,
  LogEntry,
  PausedSource,
  PauseEntry,
  PauseOutcome,
  TriggerSource,
} from '@/lib/types';

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

type DowntimeState = {
  activities: Activity[];
  log: LogEntry[];
  pauses: PauseEntry[];
  lastPickId?: string;

  addActivity: (input: ActivityInput) => void;
  updateActivity: (id: string, patch: Partial<ActivityInput>) => void;
  setArchived: (id: string, archived: boolean) => void;
  /** Take something off an activity's "up next" list. */
  removeUpNext: (id: string, item: string) => void;

  /** Commit to a rolled activity. Any activity still in progress counts as skipped. */
  startActivity: (suggestion: Suggestion, source: TriggerSource) => void;
  finishEntry: (entryId: string, status: 'done' | 'skipped') => void;

  /** Log that a pause was shown. Returns its id, for setPauseOutcome. */
  recordPause: (source: PausedSource) => string;
  setPauseOutcome: (pauseId: string, outcome: PauseOutcome) => void;
};

export const useDowntime = create<DowntimeState>()(
  persist(
    (set) => ({
      activities: STARTER_ACTIVITIES.map((a) => createActivity(a, newId())),
      log: [],
      pauses: [],

      addActivity: (input) =>
        set((s) => ({
          activities: [...s.activities, createActivity(input, newId())],
        })),
      updateActivity: (id, patch) =>
        set((s) => ({
          activities: s.activities.map((a) => (a.id === id ? { ...a, ...patch } : a)),
        })),
      setArchived: (id, archived) =>
        set((s) => ({
          activities: s.activities.map((a) => (a.id === id ? { ...a, archived } : a)),
        })),

      removeUpNext: (id, item) =>
        set((s) => ({
          activities: s.activities.map((a) =>
            a.id === id ? { ...a, upNext: a.upNext.filter((i) => i !== item) } : a,
          ),
        })),

      startActivity: ({ activity, pick }, source) =>
        set((s) => {
          const activityId = activity.id;
          const now = Date.now();
          const closed = s.log.map((e) =>
            e.status === 'started' ? { ...e, status: 'skipped' as const, completedAt: now } : e,
          );
          return {
            lastPickId: activityId,
            log: [
              { id: newId(), activityId, pick, source, rolledAt: now, status: 'started' },
              ...closed,
            ],
          };
        }),
      finishEntry: (entryId, status) =>
        set((s) => ({
          log: s.log.map((e) => (e.id === entryId ? { ...e, status, completedAt: Date.now() } : e)),
        })),

      recordPause: (source) => {
        const id = newId();
        set((s) => ({
          pauses: addPause(s.pauses, { id, source, at: Date.now(), outcome: 'ignored' }),
        }));
        return id;
      },
      setPauseOutcome: (pauseId, outcome) =>
        set((s) => ({
          pauses: s.pauses.map((p) => (p.id === pauseId ? { ...p, outcome } : p)),
        })),
    }),
    {
      name: 'downtime-store',
      version: 2,
      migrate: (saved, version) => {
        const state = saved as DowntimeState;
        if (version >= 2) return state;
        return { ...state, pauses: [], activities: upgradeLibrary(state.activities, newId) };
      },
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        activities: s.activities,
        log: s.log,
        pauses: s.pauses,
        lastPickId: s.lastPickId,
      }),
    },
  ),
);

/** True once saved data has loaded from storage. */
export function useHydrated() {
  return useSyncExternalStore(
    (onChange) => useDowntime.persist.onFinishHydration(onChange),
    () => useDowntime.persist.hasHydrated(),
    () => false,
  );
}

export function useActivityMap() {
  const activities = useDowntime((s) => s.activities);
  return new Map(activities.map((a) => [a.id, a]));
}
