import { describe, expect, it } from '@jest/globals';

import { upgradeLibrary } from '../library';

describe('upgradeLibrary', () => {
  const old = (id: string, name: string, archived = false) => ({
    id,
    name,
    emoji: '✨',
    location: 'home' as const,
    archived,
    createdAt: 1,
  });
  let n = 0;
  const upgraded = upgradeLibrary(
    [old('1', 'Play drums'), old('2', 'Read a book', true), old('3', 'Bake bread')],
    () => `new-${n++}`,
  );

  it('keeps what was there and fills in the new details', () => {
    expect(upgraded.slice(0, 3)).toMatchObject([
      { id: '1', emoji: '✨', createdAt: 1, minutes: 30, energy: 'high', upNext: [] },
      { id: '2', archived: true, location: 'home', minutes: 10, firstStep: 'Read one page' },
      { id: '3', name: 'Bake bread', minutes: 30, energy: 'medium', firstStep: '' },
    ]);
  });

  it('adds only the starter activities that were missing', () => {
    const names = upgraded.map((a) => a.name);
    expect(names).toContain('Work on DownTime');
    expect(names).toContain('Watch anime');
    expect(names.filter((name) => name === 'Play drums')).toHaveLength(1);
    expect(names.filter((name) => name === 'Read a book')).toHaveLength(1);
    expect(new Set(upgraded.map((a) => a.id)).size).toBe(upgraded.length);
  });
});
