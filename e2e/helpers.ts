import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';

export const fixture = (name: string) => `e2e/fixtures/${name}`;

/** How the stand-in for the audio models should behave. See src/core/engine/e2eEngine.ts. */
export type Scenario = 'ok' | 'slow' | 'unsupported' | 'download' | 'no-melody' | 'no-beat' | 'failed';

export const openApp = (page: Page, scenario: Scenario = 'ok') => page.goto(`/?engine=${scenario}`);

export const chooseFile = (page: Page, name = 'northbound.mp3') =>
  page.getByLabel('Choose audio file').setInputFiles(fixture(name));

export async function reachReview(page: Page) {
  await openApp(page);
  await chooseFile(page);
  await expect(page.getByRole('heading', { level: 1, name: 'northbound' })).toBeVisible();
  await expect(page.getByText('Ready to export')).toBeVisible();
}

export async function reachPractice(page: Page) {
  await reachReview(page);
  await page.getByRole('link', { name: 'Open full score' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Practice northbound' })).toBeVisible();
}

const track = (id: number, title: string, artist: string, over: object = {}) => ({
  id: `track-${id}`,
  title,
  creator: artist,
  duration: 200_000,
  license: 'by',
  license_version: '3.0',
  license_url: 'https://creativecommons.org/licenses/by/3.0/',
  url: `https://audio.test/${id}.mp3`,
  foreign_landing_url: `https://www.jamendo.com/track/${id}`,
  tags: [{ name: 'vocal' }],
  ...over,
});

/** Replaces Openverse and the song host, so tests never depend on the network. */
export async function mockSongs(page: Page) {
  const state = { searches: [] as URL[], searchFails: false, audioFails: false };
  await page.route('https://api.openverse.org/**', async (route) => {
    const url = new URL(route.request().url());
    state.searches.push(url);
    if (state.searchFails) return route.fulfill({ status: 503, body: '' });
    const query = url.searchParams.get('q') ?? '';
    const second = url.searchParams.get('page') === '2';
    const results = query.startsWith('zzz')
      ? []
      : second
        ? [track(3, 'Second Page Song', 'Ada')]
        : [track(1, 'Winter Song', 'Vitne'), track(2, 'No Arrangements', 'Bo', { license: 'by-nd' })];
    return route.fulfill({
      json: { results, page_count: results.length ? 2 : 0 },
      headers: { 'access-control-allow-origin': '*' },
    });
  });
  await page.route(/audio\.test|storage\.jamendo\.com/, (route) =>
    state.audioFails
      ? route.abort()
      : route.fulfill({
          body: readFileSync(fixture('northbound.mp3')),
          headers: { 'access-control-allow-origin': '*', 'content-type': 'audio/mpeg' },
        }),
  );
  return state;
}

export async function search(page: Page, text: string) {
  await page.getByLabel('Search by song or artist').fill(text);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
}
