import { MODELS } from '../src/core/engine/models';
import { chooseFile, download, openApp, reachPractice, reachReview, SAVE_FILE, saved, toSongs } from './helpers';
import { expect, type Page, test } from './test';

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
  expect((await download(page, SAVE_FILE)).name).toBe('slow-version.counterpoint');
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
  await toSongs(page);
  const songs = page.getByRole('list', { name: 'Your songs' }).getByRole('listitem');
  await expect(songs).toHaveCount(2);
  await expect(songs.first()).toContainText('tone');

  await page.getByRole('button', { name: 'Rename northbound' }).click();
  await page.getByLabel('Song name').fill('Slow version');
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: 'Open Slow version' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Slow version' })).toBeVisible();

  await toSongs(page);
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

test.describe('with a full disk', { tag: '@chrome' }, () => {
  test.use({ expectedErrors: /^QuotaExceededError: Full/ });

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
});

test.describe('with storage turned off', { tag: '@chrome' }, () => {
  test.use({ expectedErrors: /^SecurityError: Blocked/ });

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
    await expect(page.getByRole('alert')).toContainText('Songs can’t be kept in this browser');
  });
});

test('keeps the name when renaming is cancelled or left empty', async ({ page }) => {
  await reachReview(page);
  const rename = page.getByRole('button', { name: 'Rename northbound' });
  const name = page.getByLabel('Song name');
  for (const cancel of [
    () => page.keyboard.press('Escape'),
    () => page.getByRole('button', { name: 'Cancel' }).click(),
  ]) {
    await rename.click();
    await expect(name).toBeFocused();
    await name.fill('Another');
    await cancel();
    await expect(rename).toBeFocused();
  }
  await rename.click();
  await name.fill('   ');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'northbound' })).toBeVisible();

  await toSongs(page);
  await rename.click();
  await page.keyboard.press('Escape');
  await expect(rename).toBeFocused();
});

test('says when each song was last changed', async ({ page }) => {
  await reachReview(page);
  await saved(page);
  const DAY = 86_400_000;
  for (const [days, words] of [
    [0, /Today, /],
    [1, /Yesterday, /],
    [40, /· \w+ \d+ ·/],
  ] as const) {
    await page.clock.setFixedTime(Date.now() + days * DAY);
    await page.goto('/?engine=ok#/songs');
    await page.reload();
    await expect(page.getByRole('listitem').filter({ hasText: 'northbound' })).toContainText(words);
  }
});

test('removes the downloaded audio tools', async ({ page }) => {
  await openApp(page);
  await page.evaluate(async (url) => {
    const cache = await caches.open('counterpart-models-v1');
    await cache.put(url, new Response('model'));
  }, MODELS.beats.url);
  await toSongs(page);
  await expect(page.getByText('Audio tools use 83 MB')).toBeVisible();
  await page.getByRole('button', { name: 'Remove audio tools' }).click();
  await expect(page.getByText(/Audio tools use/)).toBeHidden();
  expect(await page.evaluate(() => caches.has('counterpart-models-v1'))).toBe(false);
});

test('shows two songs without mixing them up', async ({ page }) => {
  await reachReview(page);
  await page.getByRole('radio', { name: 'Expert' }).check({ force: true });
  await saved(page);
  const first = page.url();
  await page.getByRole('link', { name: 'New song' }).click();
  await chooseFile(page, 'tone.wav');
  await expect(page.getByRole('heading', { level: 1, name: 'tone' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Beginner' })).toBeChecked();
  await saved(page);
  await page.goto(first);
  await expect(page.getByRole('heading', { level: 1, name: 'northbound' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Expert' })).toBeChecked();
});

test.describe('with a song that could not be saved', { tag: '@chrome' }, () => {
  test.use({ expectedErrors: /^SecurityError: Blocked/ });

  test('asks before replacing it, and can save it to the computer', async ({ page }) => {
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => {
        throw new DOMException('Blocked', 'SecurityError');
      };
    });
    await openApp(page);
    await chooseFile(page);
    const alert = page.getByRole('alert');
    await expect(alert).toContainText('Songs can’t be kept in this browser');
    const started = page.waitForEvent('download');
    await alert.getByRole('button', { name: 'Save to computer' }).click();
    expect((await started).suggestedFilename()).toBe('northbound.counterpoint');

    await page.getByRole('link', { name: 'New song' }).click();
    const questions: string[] = [];
    page.once('dialog', (dialog) => {
      questions.push(dialog.message());
      void dialog.dismiss();
    });
    await chooseFile(page, 'tone.wav');
    await expect.poll(() => questions).toHaveLength(1);
    await expect(page.getByRole('heading', { level: 1, name: importTitle })).toBeVisible();
    page.once('dialog', (dialog) => void dialog.accept());
    await chooseFile(page, 'tone.wav');
    await expect(page.getByRole('heading', { level: 1, name: 'tone' })).toBeVisible();
  });
});
