import { strToU8, zipSync } from 'fflate';
import { MODELS } from '../src/core/engine/models';
import {
  chooseFile,
  download,
  keepsWav,
  keptRecordings,
  likeness,
  openApp,
  reachPractice,
  reachReview,
  SAVE_FILE,
  saved,
  shrunk,
  toReview,
  toSongs,
} from './helpers';
import { expect, type Page, test } from './test';

const importTitle = 'Make a violin score';

test('opens the same song after a refresh', async ({ page }) => {
  await reachReview(page);
  await page.getByRole('radio', { name: 'Expert' }).check({ force: true });
  await saved(page);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'northbound' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Expert' })).toBeChecked();
});

test('keeps every backing track, in the browser and in saved files', async ({ page, browserName }) => {
  const tracks = async (page: Page) => {
    const files = [];
    for (const name of ['Cleaned backing WAV', 'Backing + metronome WAV', 'Metronome only WAV'])
      files.push((await download(page, name)).bytes);
    return files;
  };
  const expectSame = (after: Buffer[]) => {
    for (const [i, bytes] of after.entries()) expect(likeness(bytes, before[i]), `track ${i}`).toBeGreaterThan(0.99);
  };
  await reachReview(page);
  const before = await tracks(page);
  await shrunk(page, browserName);
  await page.reload();
  expectSame(await tracks(page));
  await toSongs(page);
  await page.getByRole('link', { name: 'Open northbound' }).click();

  const file = await download(page, SAVE_FILE);
  const kept = (await keptRecordings(page)).reduce((sum, { bytes }) => sum + bytes, 0);
  expect(file.bytes.length).toBeLessThan(kept + 100_000);
  await openApp(page);
  // Only the file is left to open it from.
  await page.getByRole('button', { name: 'Delete northbound' }).click();
  await page.getByRole('button', { name: 'Delete song' }).click();
  await page
    .getByLabel('Open saved project')
    .setInputFiles({ name: file.name, mimeType: 'application/octet-stream', buffer: file.bytes });
  await toReview(page);
  expectSame(await tracks(page));
  await shrunk(page, browserName);
  await page.getByRole('radio', { name: 'Original mix' }).check({ force: true });
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.getByTestId('playback-time')).not.toHaveText(/^0:00/);
});

const BEEP_AT = 3 * 44_100;
/** A file from version 4: ten seconds of WAV, quiet except for a beep after three seconds. */
function olderFile() {
  const seconds = 10;
  const wav = Buffer.alloc(44 + seconds * 44_100 * 4);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(44_100, 24);
  wav.writeUInt32LE(44_100 * 4, 28);
  wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  for (let i = BEEP_AT; i < BEEP_AT + 8820; i++) {
    const value = Math.round(12_000 * Math.sin((2 * Math.PI * 880 * i) / 44_100));
    wav.writeInt16LE(value, 44 + i * 4);
    wav.writeInt16LE(value, 46 + i * 4);
  }
  const details = {
    version: 4,
    ticks: true,
    title: 'Beep',
    fileName: 'beep.mp3',
    duration: seconds,
    melody: Array.from({ length: 18 }, (_, i) => ({ start: i / 2, end: i / 2 + 0.45, midi: 69 })),
    grid: { beats: Array.from({ length: 20 }, (_, i) => i / 2), beatsPerBar: 4, bpm: 120 },
    settings: { difficulty: 'Beginner', accompaniment: 'backing', position: 0 },
  };
  const files = { 'project.json': strToU8(JSON.stringify(details)), 'original.wav': wav, 'backing.wav': wav };
  return Buffer.from(zipSync(files, { level: 1 }));
}

test('makes a song from before smaller when it is opened, with the sound at the same time', async ({
  page,
  browserName,
}) => {
  await openApp(page);
  // As the app was before: the song is kept as WAV.
  await page.evaluate(() => Reflect.deleteProperty(window, 'AudioEncoder'));
  await page
    .getByLabel('Open saved project')
    .setInputFiles({ name: 'beep.counterpoint', mimeType: 'application/octet-stream', buffer: olderFile() });
  await expect(page.getByRole('heading', { level: 1, name: 'Practice Beep' })).toBeVisible();
  await saved(page);
  const before = await keptRecordings(page);
  expect(before.map((r) => r.format)).toEqual(['wav', 'wav']);

  await page.reload();
  await shrunk(page, browserName);
  if (!keepsWav(browserName))
    for (const [i, { bytes }] of (await keptRecordings(page)).entries())
      expect(bytes).toBeLessThan(before[i].bytes / 5);
  await page.reload();
  await toReview(page);
  const { bytes } = await download(page, 'Cleaned backing WAV');
  let first = 44;
  while (Math.abs(bytes.readInt16LE(first)) < 3000) first += 4;
  // Within a thousandth of a second.
  expect(Math.abs((first - 44) / 4 - BEEP_AT)).toBeLessThan(44);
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
  await page.getByRole('link', { name: 'New score' }).click();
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
    await page.getByRole('link', { name: 'New score' }).click();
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
  await expect(page.getByText('Music tools use 83 MB')).toBeVisible();
  await page.getByRole('button', { name: 'Remove music tools' }).click();
  await expect(page.getByText(/Music tools use/)).toBeHidden();
  expect(await page.evaluate(() => caches.has('counterpart-models-v1'))).toBe(false);
});

test('shows two songs without mixing them up', async ({ page }) => {
  await reachReview(page);
  await page.getByRole('radio', { name: 'Expert' }).check({ force: true });
  await saved(page);
  const first = page.url();
  await page.getByRole('link', { name: 'New score' }).click();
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

    await page.getByRole('link', { name: 'New score' }).click();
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

test('shows as many songs as the window has room for, and the rest behind a button below them', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Phones keep their size');
  await openApp(page);
  for (let i = 0; i < 5; i++) {
    await chooseFile(page, 'ode-to-joy.musicxml');
    await expect(page.getByText('Ready to export')).toBeVisible();
    await saved(page);
    await page.getByRole('link', { name: 'New score' }).click();
  }
  const songs = page.getByRole('list', { name: 'Your songs' }).getByRole('listitem');
  const all = page.getByRole('link', { name: 'See all 5 songs' });
  await page.setViewportSize({ width: 1180, height: 600 });
  await expect(songs).toHaveCount(2);
  expect((await all.boundingBox())!.y).toBeGreaterThan((await songs.last().boundingBox())!.y);
  await page.setViewportSize({ width: 1180, height: 1070 });
  await expect.poll(() => songs.count()).toBeGreaterThan(2);
  await expect(all).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 1180, height: 1600 });
  await expect(songs).toHaveCount(5);
  await expect(all).toHaveCount(0);
  await expect(songs.last()).toBeInViewport({ ratio: 1 });
});
