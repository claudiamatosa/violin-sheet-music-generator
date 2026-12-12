import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { chooseFile, download, fixture, openApp, reachReview, SAVE_FILE } from './helpers';
import { expect, type Page, test } from './test';

const openSaved = (page: Page, bytes: Uint8Array) =>
  page
    .getByLabel('Open saved project')
    .first()
    .setInputFiles({ name: 'a.counterpoint', mimeType: 'application/octet-stream', buffer: Buffer.from(bytes) });

test.describe('the security policy', () => {
  test.use({ expectedErrors: /Content Security Policy|Failed to fetch/ });

  test('stops code and connections that are not the app’s own', async ({ page }) => {
    await openApp(page);
    const result = await page.evaluate(async () => {
      const ran = window as unknown as { injected?: boolean };
      const script = document.createElement('script');
      script.textContent = 'window.injected = true';
      document.body.append(script);
      const holder = document.createElement('div');
      holder.innerHTML = '<img src="missing:" onerror="window.injected = true">';
      document.body.append(holder);
      const sent = await fetch('https://example.com/', { mode: 'no-cors' }).then(
        () => true,
        () => false,
      );
      await new Promise((resolve) => setTimeout(resolve, 200));
      return { injected: Boolean(ran.injected), sent };
    });
    expect(result).toEqual({ injected: false, sent: false });
  });
});

test('shows code in a song’s name as plain words', async ({ page }) => {
  const name = '<img src=x onerror=alert(1)>';
  await openApp(page);
  const { readFileSync } = await import('node:fs');
  await page
    .getByLabel('Choose a file')
    .setInputFiles({ name: `${name}.mp3`, mimeType: 'audio/mpeg', buffer: readFileSync(fixture('northbound.mp3')) });
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  const xml = (await download(page, 'Download MusicXML')).bytes.toString();
  expect(xml).not.toContain('<img');
  expect((await download(page, 'Download PDF')).name).toBe('img-src-x-onerror-alert-1-beginner.pdf');
});

test('refuses saved files that were tampered with, and keeps working', async ({ page }) => {
  await reachReview(page);
  const { bytes } = await download(page, SAVE_FILE);
  const files = unzipSync(new Uint8Array(bytes));
  const details = JSON.parse(strFromU8(files['project.json']));
  const withDetails = (change: object) =>
    zipSync({ ...files, 'project.json': strToU8(JSON.stringify({ ...details, ...change })) }, { level: 0 });

  for (const change of [
    { grid: { ...details.grid, beats: [0, 1e-9] } },
    { melody: [] },
    { settings: { ...details.settings, difficulty: 'constructor' } },
    {
      edits: {
        Beginner: { past: [], future: [], present: { changes: 1, notes: [{ start: 0.5, length: 1, midi: 60 }] } },
      },
    },
  ]) {
    await openApp(page);
    await openSaved(page, withDetails(change));
    await expect(page.getByRole('alert')).toContainText('isn’t a Counterpoint file');
  }
  await openSaved(page, withDetails({ version: 99 }));
  await expect(page.getByRole('alert')).toContainText('newer version of Counterpoint');
  await openSaved(page, withDetails({}));
  await expect(page.getByRole('heading', { level: 1, name: 'Practice northbound' })).toBeVisible();
});

test('never tells other sites where someone came from', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('meta[name=referrer]')).toHaveAttribute('content', 'no-referrer');
});

test('accepts a good song after a bad one', async ({ page }) => {
  await openApp(page);
  await openSaved(page, strToU8('not a zip'));
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Choose another file').setInputFiles(fixture('tone.wav'));
  await expect(page.getByText('Ready to export')).toBeVisible();
  await page.getByRole('link', { name: 'New score' }).click();
  await chooseFile(page);
  await expect(page.getByRole('heading', { level: 1, name: 'northbound' })).toBeVisible();
});
