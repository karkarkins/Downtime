import { describe, expect, it } from '@jest/globals';

import { eligibleActivities, parseSource, pickSuggestion } from '../roll';
import type { Activity } from '../types';

const make = (id: string, details: Partial<Activity> = {}): Activity => ({
  id,
  name: id,
  emoji: '✨',
  location: 'anywhere',
  minutes: 30,
  energy: 'medium',
  firstStep: '',
  upNext: [],
  archived: false,
  createdAt: 0,
  ...details,
});

const drums = make('drums', { location: 'home' });
const walk = make('walk', { minutes: 10 });
const read = make('read');
const old = make('old', { archived: true });

describe('eligibleActivities', () => {
  const all = [drums, walk, read, old];

  it('excludes archived activities', () => {
    expect(eligibleActivities(all, { atHome: true })).toEqual([drums, walk, read]);
  });

  it('hides home-only activities when out', () => {
    expect(eligibleActivities(all, { atHome: false })).toEqual([walk, read]);
  });

  it('hides activities that take longer than you have', () => {
    expect(eligibleActivities(all, { atHome: true, minutes: 10 })).toEqual([walk]);
    expect(eligibleActivities(all, { atHome: true, minutes: 30 })).toEqual([drums, walk, read]);
  });
});

describe('pickSuggestion', () => {
  it('has nothing to suggest once everything has been seen', () => {
    expect(pickSuggestion([])).toBeUndefined();
    expect(pickSuggestion([drums], { seen: ['drums'] })).toBeUndefined();
  });

  it('never repeats within a roll', () => {
    for (const random of [0, 0.5, 0.99]) {
      expect(
        pickSuggestion([drums, walk, read], { seen: ['drums', 'read'] }, () => random)?.activity,
      ).toBe(walk);
    }
  });

  it("avoids last time's activity unless it is the only one left", () => {
    expect(pickSuggestion([drums, walk], { lastId: 'drums' }, () => 0)?.activity).toBe(walk);
    expect(pickSuggestion([drums], { lastId: 'drums' })?.activity).toBe(drums);
  });

  it('can land on every candidate', () => {
    expect(pickSuggestion([drums, walk, read], {}, () => 0)?.activity).toBe(drums);
    expect(pickSuggestion([drums, walk, read], {}, () => 0.99)?.activity).toBe(read);
  });

  it('names something from the up next list when there is one', () => {
    const anime = make('anime', { upNext: ['Frieren', 'Mushishi'] });
    expect(pickSuggestion([anime], {}, () => 0.99)).toEqual({ activity: anime, pick: 'Mushishi' });
    expect(pickSuggestion([walk])).toEqual({ activity: walk });
  });
});

describe('parseSource', () => {
  it('accepts known sources and falls back to manual', () => {
    expect(parseSource('tiktok')).toBe('tiktok');
    expect(parseSource('bogus')).toBe('manual');
    expect(parseSource(undefined)).toBe('manual');
  });
});
