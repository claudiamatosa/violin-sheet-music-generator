import { strToU8, zipSync } from 'fflate';
import { keptRecordings, openApp, shrunk, toSongs } from './helpers';
import { expect, type Page, test } from './test';

const SECONDS = 120;

/** A song long enough to notice if copies of it were left behind. */
function longSong(seconds = SECONDS) {
  const wav = new Uint8Array(44 + seconds * 44100 * 4);
  const details = {
    version: 1,
    title: 'Long song',
    fileName: 'long.mp3',
    duration: seconds,
    melody: Array.from({ length: 230 }, (_, i) => ({ start: i / 2, end: i / 2 + 0.45, midi: 64 + ((i * 5) % 12) })),
    grid: { beats: Array.from({ length: 250 }, (_, i) => i / 2), beatsPerBar: 4, bpm: 120 },
    settings: { difficulty: 'Beginner', accompaniment: 'backing', position: 0 },
  };
  const files = { 'project.json': strToU8(JSON.stringify(details)), 'original.wav': wav, 'backing.wav': wav };
  return Buffer.from(zipSync(files, { level: 1 }));
}

/** Megabytes of audio and other buffers the page still holds, and how many elements. */
async function measure(page: Page) {
  const session = await page.context().newCDPSession(page);
  await session.send('HeapProfiler.collectGarbage');
  await page.waitForTimeout(300);
  await session.send('HeapProfiler.collectGarbage');
  const { backingStorageSize } = (await session.send('Runtime.getHeapUsage')) as unknown as Record<string, number>;
  const { nodes } = await session.send('Memory.getDOMCounters');
  await session.detach();
  return { megabytes: backingStorageSize / 1e6, nodes };
}

test('does not collect copies of a song while it is used, and lets go of it at the end', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The same code runs on phones');
  test.setTimeout(90_000);
  await openApp(page);
  await page
    .getByLabel('Open saved project')
    .setInputFiles({ name: 'long.counterpoint', mimeType: 'application/octet-stream', buffer: longSong() });
  const drawn = page.locator('.vf-note').nth(50);
  const workflow = page.getByRole('navigation', { name: 'Workflow' });
  await drawn.waitFor();
  await expect(page.getByText('Saved in this browser')).toBeVisible();
  // Copies made to compress the song are gone as well.
  await shrunk(page, 'chromium');
  const before = await measure(page);
  // The original and the backing, two sides each, as decimal numbers.
  expect(before.megabytes).toBeLessThan(1.2 * ((SECONDS * 44100 * 4 * 4) / 1e6));

  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Play' }).click();
    await page.waitForTimeout(400);
    await workflow.getByRole('link', { name: 'Edit', exact: true }).click();
    await drawn.waitFor();
    const score = page.getByRole('application');
    await score.press('ArrowRight');
    for (let n = 0; n < 8; n++) await score.press(n % 2 ? 'ArrowUp' : 'ArrowDown');
    await workflow.getByRole('link', { name: 'Review & export' }).click();
    await page.locator('.vf-note').first().waitFor();
    await workflow.getByRole('link', { name: 'Practice', exact: true }).click();
    await drawn.waitFor();
  }
  const after = await measure(page);
  expect(after.megabytes).toBeLessThan(before.megabytes + 10);
  expect(after.nodes).toBeLessThan(before.nodes * 1.5);

  await toSongs(page);
  await page.getByRole('button', { name: 'Delete Long song' }).click();
  await page.getByRole('button', { name: 'Delete song' }).click();
  await expect(page.getByText('No songs yet')).toBeVisible();
  expect((await measure(page)).megabytes).toBeLessThan(10);
});

test('keeps a song whose recordings are too large for one value in Chrome', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The same code runs on phones');
  test.setTimeout(120_000);
  await openApp(page);
  // Kept as WAV, as before it is compressed.
  await page.evaluate(() => Reflect.deleteProperty(window, 'AudioEncoder'));
  const seconds = 8 * 60;
  await page
    .getByLabel('Open saved project')
    .setInputFiles({ name: 'long.counterpoint', mimeType: 'application/octet-stream', buffer: longSong(seconds) });
  await expect(page.getByText('Saved in this browser')).toBeVisible({ timeout: 30_000 });
  const bytes = 44 + seconds * 44_100 * 4;
  expect(await keptRecordings(page)).toEqual([
    { kind: 'original', format: 'wav', bytes },
    { kind: 'backing', format: 'wav', bytes },
  ]);
  await page.reload();
  // Two recordings of eight minutes take about 25 seconds on GitHub's machines.
  await shrunk(page, 'chromium', 70_000);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Practice Long song' })).toBeVisible();
});
