import { expect, type Page, test } from '@playwright/test';
import { mockSongs, openApp, search } from './helpers';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const row = (page: Page, title: string) => page.getByRole('listitem').filter({ hasText: title });
const player = (page: Page, title: string) => row(page, title).locator('audio');
const time = (page: Page, title: string) =>
  player(page, title).evaluate((audio: HTMLAudioElement) => audio.currentTime);

test('plays a song, pauses it and carries on from the same place', async ({ page }) => {
  await mockSongs(page);
  await openApp(page);
  await button(page, 'Play hunter').click();
  await expect.poll(() => time(page, 'hunter')).toBeGreaterThan(0.3);
  await button(page, 'Pause hunter').click();
  await expect(button(page, 'Play hunter')).toBeVisible();
  const paused = await time(page, 'hunter');
  await button(page, 'Play hunter').click();
  await expect(button(page, 'Pause hunter')).toBeVisible();
  expect(await time(page, 'hunter')).toBeGreaterThanOrEqual(paused);
});

test('plays one song at a time', async ({ page }) => {
  await mockSongs(page);
  await openApp(page);
  await button(page, 'Play hunter').click();
  await button(page, 'Play Beautiful Girl').click();
  await expect(button(page, 'Pause Beautiful Girl')).toBeVisible();
  await expect(button(page, 'Play hunter')).toBeVisible();
  await expect(player(page, 'hunter')).toHaveJSProperty('paused', true);
});

test('offers to play again when the song ends', async ({ page }) => {
  await mockSongs(page);
  await openApp(page);
  await button(page, 'Play hunter').click();
  await expect.poll(() => time(page, 'hunter')).toBeGreaterThan(0);
  await player(page, 'hunter').evaluate((audio: HTMLAudioElement) => {
    audio.playbackRate = 16;
  });
  await expect(button(page, 'Play hunter')).toBeVisible();
});

for (const [action, leave] of [
  ['a new search', (page: Page) => search(page, 'winter')],
  ['importing', (page: Page) => button(page, 'Import hunter').click()],
] as const) {
  test(`stops when ${action} takes the song off the page`, async ({ page }) => {
    await mockSongs(page);
    await openApp(page, 'slow');
    await button(page, 'Play hunter').click();
    await expect.poll(() => time(page, 'hunter')).toBeGreaterThan(0);
    const audio = await player(page, 'hunter').elementHandle();
    await leave(page);
    await expect(player(page, 'hunter')).toHaveCount(0);
    await expect.poll(() => audio!.evaluate((node) => (node as HTMLAudioElement).paused)).toBe(true);
  });
}

test('says when a song cannot be played, then plays it on a second try', async ({ page }) => {
  const songs = await mockSongs(page);
  songs.audioFails = true;
  await openApp(page);
  await button(page, 'Play hunter').click();
  await expect(row(page, 'hunter').getByRole('alert')).toHaveText('Couldn’t play this song. Try again.');
  songs.audioFails = false;
  await button(page, 'Play hunter').click();
  await expect.poll(() => time(page, 'hunter')).toBeGreaterThan(0);
  await expect(row(page, 'hunter').getByRole('alert')).toHaveCount(0);
});

test('does not download songs until they are played', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('storage.jamendo.com')) requests.push(request.url());
  });
  await mockSongs(page);
  await openApp(page);
  await expect(button(page, 'Play hunter')).toBeVisible();
  expect(requests).toEqual([]);
  await button(page, 'Play hunter').click();
  await expect.poll(() => requests.length).toBeGreaterThan(0);
  expect(requests.every((url) => url.includes('trackid=410340'))).toBe(true);
});
