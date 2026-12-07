import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { openApp, reachPractice, reachReview } from './helpers';

async function download(page: Page, button: string) {
  const started = page.waitForEvent('download');
  await page.getByRole('button', { name: button }).click();
  const file = await started;
  return { name: file.suggestedFilename(), path: await file.path(), bytes: readFileSync(await file.path()) };
}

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

test('saves a practice file and reopens it with the same settings', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('radio', { name: 'Metronome only' }).check({ force: true });
  await page.getByRole('slider', { name: 'Position' }).fill('6');
  const saved = await download(page, 'Save practice file');
  expect(saved.name).toBe('northbound.counterpart');

  await openApp(page, 'unsupported');
  await page.getByLabel('Open practice file').setInputFiles({
    name: saved.name,
    mimeType: 'application/octet-stream',
    buffer: saved.bytes,
  });
  await expect(page.getByRole('heading', { level: 1, name: 'Practice northbound' })).toBeVisible();
  await expect(page.getByText('Opened from file')).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Metronome only' })).toBeChecked();
  await expect(page.getByTestId('playback-time')).toHaveText(/^0:06/);
});

test('asks before throwing away a score', async ({ page }) => {
  await reachReview(page);
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByRole('button', { name: 'New project' }).click();
  await expect(page.getByText('Ready to export')).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'New project' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'From audio to violin score' })).toBeVisible();
});
