import { expect, type Page, test } from '@playwright/test';
import { chooseFile, download, openApp, reachPractice, reachReview, SAVE_FILE, saved } from './helpers';

const importTitle = 'From audio to violin score';

test('opens the same song after a refresh', async ({ page }) => {
  await reachReview(page);
  await page.getByRole('radio', { name: 'Expert' }).check({ force: true });
  await saved(page);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'northbound' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Expert' })).toBeChecked();
});

test('keeps every backing track, in the browser and in saved files', async ({ page }) => {
  const tracks = async (page: Page) => {
    const files = [];
    for (const name of ['Cleaned backing WAV', 'Backing + metronome WAV', 'Metronome only WAV'])
      files.push((await download(page, name)).bytes);
    return files;
  };
  /** The largest difference between two 16-bit recordings. Mixing again after saving may round the last digit. */
  const difference = (a: Buffer, b: Buffer) => {
    if (a.length !== b.length) return Infinity;
    let most = 0;
    for (let i = 44; i < a.length; i += 2) most = Math.max(most, Math.abs(a.readInt16LE(i) - b.readInt16LE(i)));
    return most;
  };
  const expectSame = (after: Buffer[]) => {
    for (const [i, bytes] of after.entries()) expect(difference(bytes, before[i]), `track ${i}`).toBeLessThanOrEqual(1);
  };
  await reachReview(page);
  await saved(page);
  const before = await tracks(page);
  await page.reload();
  expectSame(await tracks(page));

  const file = await download(page, SAVE_FILE);
  await openApp(page);
  // Only the file is left to open it from.
  await page.getByRole('button', { name: 'Delete northbound' }).click();
  await page.getByRole('button', { name: 'Delete song' }).click();
  await page
    .getByLabel('Open saved project')
    .setInputFiles({ name: file.name, mimeType: 'application/octet-stream', buffer: file.bytes });
  await page.getByRole('link', { name: 'Back to review' }).click();
  expectSame(await tracks(page));
  await page.getByRole('radio', { name: 'Original mix' }).check({ force: true });
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.getByTestId('playback-time')).not.toHaveText(/^0:00/);
});

test('renames a song from its review page', async ({ page }) => {
  await reachReview(page);
  await page.getByRole('button', { name: 'Rename northbound' }).click();
  await page.getByLabel('Song name').fill('Slow version');
  await page.getByRole('button', { name: 'Save name' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Slow version' })).toBeVisible();
  await saved(page);
  expect((await download(page, SAVE_FILE)).name).toBe('slow-version.counterpart');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Slow version' })).toBeVisible();
});

test('remembers the place in a practice', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('slider', { name: 'Position' }).fill('6');
  await saved(page);
  await page.reload();
  await expect(page.getByTestId('playback-time')).toHaveText(/^0:06/);
});

test('opens, renames and deletes earlier songs', async ({ page }) => {
  await reachReview(page);
  await page.getByRole('link', { name: 'New song' }).click();
  await chooseFile(page, 'tone.wav');
  await expect(page.getByText('Ready to export')).toBeVisible();
  await page.getByRole('link', { name: 'Your songs' }).click();
  const songs = page.getByRole('list', { name: 'Your songs' }).getByRole('listitem');
  await expect(songs).toHaveCount(2);
  await expect(songs.first()).toContainText('tone');

  await page.getByRole('button', { name: 'Rename northbound' }).click();
  await page.getByLabel('Song name').fill('Slow version');
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: 'Open Slow version' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Slow version' })).toBeVisible();

  await page.getByRole('link', { name: 'Your songs' }).click();
  await page.getByRole('button', { name: 'Delete Slow version' }).click();
  await page.getByRole('button', { name: 'Keep song' }).click();
  await expect(songs).toHaveCount(2);
  await page.getByRole('button', { name: 'Delete Slow version' }).click();
  await page.getByRole('button', { name: 'Delete song' }).click();
  await expect(songs).toHaveCount(1);
  await page.reload();
  await expect(songs).toHaveCount(1);
  await page.getByRole('button', { name: 'Delete tone' }).click();
  await page.getByRole('button', { name: 'Delete song' }).click();
  await expect(page.getByText('No songs yet')).toBeVisible();
});

test('continues a recent song from the first page', async ({ page }) => {
  await reachReview(page);
  await saved(page);
  await openApp(page);
  await page.getByRole('link', { name: 'Open northbound' }).click();
  await expect(page.getByText('Ready to export')).toBeVisible();
});

test('explains when a linked song is not in this browser', async ({ page }) => {
  await page.goto('/?engine=ok#/songs/missing/practice');
  await expect(page.getByRole('alert')).toContainText('That song isn’t in this browser');
  await expect(page).toHaveURL(/#\/songs$/);
});

test('says when there is no room, and saves once there is', async ({ page }) => {
  await reachReview(page);
  await saved(page);
  await page.getByRole('link', { name: 'New song' }).click();
  await page.evaluate(() => {
    const { put } = IDBObjectStore.prototype;
    Object.assign(window, { makeRoom: () => Object.assign(IDBObjectStore.prototype, { put }) });
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('Full', 'QuotaExceededError');
    };
  });
  await chooseFile(page, 'tone.wav');
  await expect(page.getByRole('alert')).toContainText('no space left');
  await expect(page.getByText('Not saved')).toBeVisible();
  await page.getByRole('link', { name: 'Choose songs to delete' }).click();
  await page.evaluate(() => (window as unknown as { makeRoom: () => void }).makeRoom());
  await page.getByRole('button', { name: 'Delete northbound' }).click();
  await page.getByRole('button', { name: 'Delete song' }).click();
  await expect(page.getByRole('heading', { name: 'tone' })).toBeVisible();
});

test('still works when the browser keeps nothing', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('Blocked', 'SecurityError');
    };
  });
  await openApp(page);
  await expect(page.getByRole('heading', { level: 1, name: importTitle })).toBeVisible();
  await chooseFile(page);
  await expect(page.getByText('Ready to export')).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('isn’t letting Counterpart keep songs');
});
