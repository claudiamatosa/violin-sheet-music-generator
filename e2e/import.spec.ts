import { expect, test } from '@playwright/test';
import { chooseFile, fixture, openApp } from './helpers';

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

test('opens the file window from the upload icon', async ({ page }) => {
  await openApp(page);
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('group', { name: 'Add an audio file' }).locator('img').click();
  await (await chooser).setFiles(fixture('northbound.mp3'));
  await expect(page.getByText('Ready to export')).toBeVisible();
});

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

test('explains when a saved file cannot be opened', async ({ page }) => {
  await openApp(page);
  await page.getByLabel('Open saved project').setInputFiles(fixture('broken.counterpart'));
  await expect(page.getByRole('alert')).toContainText('isn’t a Counterpart file');
});

test('makes a score without contacting any other site', async ({ page, baseURL }) => {
  const elsewhere: string[] = [];
  page.on('request', (request) => {
    if (/^(http|ws)/.test(request.url()) && !request.url().startsWith(baseURL!)) elsewhere.push(request.url());
  });
  await openApp(page);
  await chooseFile(page);
  await expect(page.getByText('Ready to export')).toBeVisible();
  expect(elsewhere).toEqual([]);
});
