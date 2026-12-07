import { expect, test } from '@playwright/test';
import { chooseFile, fixture, mockSongs, openApp, search } from './helpers';

test('turns an MP3 into a score and backing track', async ({ page }) => {
  await openApp(page);
  await chooseFile(page);
  await expect(page.getByText('Ready to export')).toBeVisible();
  await expect(
    page
      .getByRole('img', { name: /Score preview/ })
      .locator('svg')
      .first(),
  ).toBeVisible();
  await expect(page.getByText('northbound.mp3')).toBeVisible();
});

for (const format of ['wav', 'm4a', 'aac', 'flac', 'ogg', 'opus']) {
  test(`turns a ${format} file into a score`, async ({ page }) => {
    await openApp(page);
    await chooseFile(page, `tone.${format}`);
    await expect(page.getByText('Ready to export')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'tone' })).toBeVisible();
    await expect(page.getByText(`tone.${format}`)).toBeVisible();
  });
}

test('accepts a song dropped onto the page', async ({ page }) => {
  await openApp(page);
  const transfer = await page.evaluateHandle(
    async (bytes) => {
      const data = new DataTransfer();
      data.items.add(new File([new Uint8Array(bytes)], 'dropped.mp3', { type: 'audio/mpeg' }));
      return data;
    },
    [...(await import('node:fs')).readFileSync(fixture('northbound.mp3'))],
  );
  const zone = page.getByRole('group', { name: 'Add an audio file' });
  await zone.dispatchEvent('dragover', { dataTransfer: transfer });
  await expect(zone).toContainText('Drop to add your song');
  await zone.dispatchEvent('drop', { dataTransfer: transfer });
  await expect(page.getByRole('heading', { level: 1, name: 'dropped' })).toBeVisible();
});

test('explains when the file is not audio, then accepts a good one', async ({ page }) => {
  await openApp(page);
  await chooseFile(page, 'notes.txt');
  await expect(page.getByRole('alert')).toContainText('We can’t use that kind of file');
  await chooseFile(page);
  await expect(page.getByText('Ready to export')).toBeVisible();
});

test('explains when a song cannot be read', async ({ page }) => {
  await openApp(page);
  await chooseFile(page, 'broken.mp3');
  await expect(page.getByRole('alert')).toContainText('We couldn’t read that file');
});

test('explains when a practice file cannot be opened', async ({ page }) => {
  await openApp(page);
  await page.getByLabel('Open practice file').setInputFiles(fixture('broken.counterpart'));
  await expect(page.getByRole('alert')).toContainText('not a practice file');
});

test.describe('finding a song', () => {
  test('imports a suggested song and credits the artist', async ({ page }) => {
    await mockSongs(page);
    await openApp(page);
    const song = page.getByRole('listitem').filter({ hasText: 'I Have To Tell You' });
    await expect(song).toContainText('CC BY-SA');
    await expect(song.getByRole('link', { name: /View source/ })).toHaveAttribute(
      'href',
      'https://www.jamendo.com/track/1169061',
    );
    await song.getByRole('button', { name: /Import/ }).click();
    await expect(page.getByText('Ready to export')).toBeVisible();
    await expect(page.getByText(/Teresa/)).toBeVisible();
  });

  test('searches, shows only usable songs and loads more', async ({ page }) => {
    const songs = await mockSongs(page);
    await openApp(page);
    await search(page, 'winter');
    await expect(page.getByText('Winter Song', { exact: true })).toBeVisible();
    await expect(page.getByText('No Arrangements')).toHaveCount(0);
    expect(songs.searches[0].searchParams.get('license')).not.toContain('nd');
    await page.getByRole('button', { name: 'Show more results' }).click();
    await expect(page.getByText('Second Page Song', { exact: true })).toBeVisible();
    await expect(page.getByText('Winter Song', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Show more results' })).toHaveCount(0);
  });

  test('filters suggestions by mood', async ({ page }) => {
    const songs = await mockSongs(page);
    await openApp(page);
    await page.getByRole('radio', { name: 'Ballads' }).check({ force: true });
    await expect(page.getByText('Winter Song', { exact: true })).toBeVisible();
    expect(songs.searches[0].searchParams.get('q')).toContain('ballad');
  });

  test('offers suggestions when nothing matches', async ({ page }) => {
    await mockSongs(page);
    await openApp(page);
    await search(page, 'zzz');
    await expect(page.getByText('No songs found')).toBeVisible();
    await expect(page.getByText('I Have To Tell You', { exact: true })).toBeVisible();
  });

  test('recovers when the song library was unavailable', async ({ page }) => {
    const songs = await mockSongs(page);
    songs.searchFails = true;
    await openApp(page);
    await search(page, 'winter');
    await expect(page.getByRole('alert')).toContainText('Couldn’t reach the song library');
    songs.searchFails = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByText('Winter Song', { exact: true })).toBeVisible();
  });

  test('explains when a song cannot be downloaded', async ({ page }) => {
    const songs = await mockSongs(page);
    songs.audioFails = true;
    await openApp(page);
    await page.getByRole('button', { name: 'Import hunter' }).click();
    await expect(page.getByRole('alert')).toContainText('We couldn’t download that song');
  });
});
