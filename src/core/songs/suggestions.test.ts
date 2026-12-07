import { expect, test } from 'vitest';
import { MAX_SECONDS } from './openverse';
import { SUGGESTED_SONGS } from './suggestions';

test('only suggests songs that can be processed, arranged and credited', () => {
  expect(new Set(SUGGESTED_SONGS.map((s) => s.id)).size).toBe(SUGGESTED_SONGS.length);
  for (const song of SUGGESTED_SONGS) {
    expect(song.seconds).toBeLessThanOrEqual(MAX_SECONDS);
    expect(song.licence).not.toContain('ND');
    expect(song.artist).not.toBe('');
    for (const url of [song.audioUrl, song.sourceUrl, song.licenceUrl]) expect(url).toMatch(/^https:/);
  }
});
