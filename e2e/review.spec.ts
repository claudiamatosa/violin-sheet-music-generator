import { download, openApp, reachPractice, reachReview, SAVE_FILE } from './helpers';
import { expect, test } from './test';

test('exports the score at the chosen difficulty', async ({ page }) => {
  await reachReview(page);
  const beginner = await download(page, 'MusicXML');
  expect(beginner.name).toBe('northbound-beginner.musicxml');
  await page.getByRole('radio', { name: 'Expert' }).check({ force: true });
  const expert = await download(page, 'MusicXML');
  expect(expert.name).toBe('northbound-expert.musicxml');
  const count = (file: { bytes: Buffer }) => file.bytes.toString().split('<note>').length;
  expect(count(expert)).toBeGreaterThan(count(beginner));
});

test('exports a PDF', async ({ page }) => {
  await reachReview(page);
  const pdf = await download(page, 'Download PDF');
  expect(pdf.name).toBe('northbound-beginner.pdf');
  expect(pdf.bytes.subarray(0, 5).toString()).toBe('%PDF-');
  expect(pdf.bytes.length).toBeGreaterThan(5000);
});

test('exports three different audio tracks', async ({ page }) => {
  await reachReview(page);
  const files = [
    await download(page, 'Cleaned backing WAV'),
    await download(page, 'Backing + metronome WAV'),
    await download(page, 'Metronome only WAV'),
  ];
  expect(files.map((f) => f.name)).toEqual([
    'northbound-backing.wav',
    'northbound-backing-metronome.wav',
    'northbound-metronome.wav',
  ]);
  for (const { bytes } of files) expect(bytes.subarray(0, 4).toString()).toBe('RIFF');
  expect(files[0].bytes.equals(files[1].bytes)).toBe(false);
  expect(files[1].bytes.equals(files[2].bytes)).toBe(false);
});

test('plays and compares the original with the backing', async ({ page }) => {
  await reachReview(page);
  await page.getByRole('button', { name: 'Play' }).click();
  const time = page.getByTestId('playback-time');
  await expect(time).not.toHaveText(/^0:00/);
  await page.getByRole('radio', { name: 'Original mix' }).check({ force: true });
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).click();
  const stopped = await time.textContent();
  await page.waitForTimeout(1200);
  await expect(time).toHaveText(stopped!);
});

test('opens files saved before the app was renamed', async ({ page }) => {
  await reachReview(page);
  const { bytes } = await download(page, SAVE_FILE);
  await openApp(page);
  const button = page.getByLabel('Open saved project');
  await expect(button).toHaveAttribute('accept', /\.counterpart$/);
  await button.setInputFiles({ name: 'old.counterpart', mimeType: 'application/octet-stream', buffer: bytes });
  await expect(page.getByRole('heading', { level: 1, name: 'Practice northbound' })).toBeVisible();
});

test('saves a song to the computer and reopens it with the same settings', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('radio', { name: 'Metronome only' }).check({ force: true });
  await page.getByRole('slider', { name: 'Position' }).fill('6');
  const saved = await download(page, SAVE_FILE);
  expect(saved.name).toBe('northbound.counterpoint');

  await openApp(page, 'unsupported');
  await page.getByLabel('Open saved project').setInputFiles({
    name: saved.name,
    mimeType: 'application/octet-stream',
    buffer: saved.bytes,
  });
  await expect(page.getByRole('heading', { level: 1, name: 'Practice northbound' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Metronome only' })).toBeChecked();
  await expect(page.getByTestId('playback-time')).toHaveText(/^0:06/);
});
