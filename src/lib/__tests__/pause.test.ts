import { describe, expect, it, jest } from '@jest/globals';

import { openFirst, pausedApp } from '../paused-apps';
import { parseSource } from '../roll';
import type { Activity } from '../types';
import { widgetTimeline } from '../widget-ideas';

describe('pausedApp', () => {
  it('finds apps that can be paused and nothing else', () => {
    expect(pausedApp(parseSource('instagram'))?.name).toBe('Instagram');
    expect(pausedApp(parseSource('tiktok'))?.name).toBe('TikTok');
    expect(pausedApp('manual')).toBeUndefined();
  });
});

describe('openFirst', () => {
  it('falls through to the next link and stops once one opens', async () => {
    const open = jest.fn(async (url: string) => {
      if (url === 'a://') throw new Error('not installed');
    });
    expect(await openFirst(['a://', 'b://', 'c://'], open)).toBe(true);
    expect(open.mock.calls.map(([url]) => url)).toEqual(['a://', 'b://']);
  });

  it('reports when nothing opens', async () => {
    const open = async () => {
      throw new Error('not installed');
    };
    expect(await openFirst(['a://'], open)).toBe(false);
  });
});

describe('widgetTimeline', () => {
  const make = (id: string, archived = false): Activity => ({
    id,
    name: id,
    emoji: '✨',
    location: 'home',
    archived,
    createdAt: 0,
  });

  it('starts now, moves on every three hours, and skips archived activities', () => {
    const now = Date.UTC(2026, 0, 1);
    const entries = widgetTimeline([make('a'), make('old', true), make('b')], now);
    expect(entries.map((e) => e.props.name).sort()).toEqual(['a', 'b']);
    expect(entries.map((e) => e.date.getTime() - now)).toEqual([0, 3 * 3_600_000]);
  });

  it('is empty for an empty library', () => {
    expect(widgetTimeline([], 0)).toEqual([]);
  });
});
