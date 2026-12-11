import { chooseFile, fixture, openApp, openWithoutGpu } from './helpers';
import { expect, test } from './test';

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
  await page.getByRole('group', { name: 'Add a recording or sheet music' }).locator('img').click();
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
  const zone = page.getByRole('group', { name: 'Add a recording or sheet music' });
  await zone.dispatchEvent('dragover', { dataTransfer: transfer });
  await expect(zone).toContainText('Drop to add your music');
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

test('explains when a song cannot be read', { tag: '@chrome' }, async ({ page }) => {
  await openApp(page);
  await chooseFile(page, 'broken.mp3');
  await expect(page.getByRole('alert')).toContainText('We couldn’t read that file');
});

test('explains when a saved file cannot be opened', async ({ page }) => {
  await openApp(page);
  await page.getByLabel('Open saved project').setInputFiles(fixture('broken.counterpoint'));
  await expect(page.getByRole('alert')).toContainText('isn’t a Counterpoint file');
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

test('goes back to waiting when a dragged song leaves, and refuses other files', async ({ page }) => {
  await openApp(page);
  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    data.items.add(new File(['hello'], 'notes.txt', { type: 'text/plain' }));
    return data;
  });
  const zone = page.getByRole('group', { name: 'Add a recording or sheet music' });
  await zone.dispatchEvent('dragover', { dataTransfer: transfer });
  await expect(zone).toContainText('Drop to add your music');
  await zone.dispatchEvent('dragleave', { dataTransfer: transfer });
  await expect(zone).toContainText('Drag and drop a song');
  await zone.dispatchEvent('drop', { dataTransfer: transfer });
  await expect(page.getByRole('alert')).toContainText('We can’t use that kind of file');
});

test('refuses a recording longer than ten minutes', { tag: '@chrome' }, async ({ page }) => {
  await openApp(page);
  // Eleven minutes of silence, at the lowest quality browsers read.
  const seconds = 660;
  const rate = 8000;
  const wav = Buffer.alloc(44 + seconds * rate, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  await page.getByLabel('Choose a file').setInputFiles({ name: 'long.wav', mimeType: 'audio/wav', buffer: wav });
  await expect(page.getByRole('alert')).toContainText('That recording is too long');
});

test('makes a score slowly after the warning', async ({ page }) => {
  await openWithoutGpu(page, 'slow');
  await chooseFile(page);
  await expect(page.getByRole('alert')).toContainText('Making the score here will be slow');
  await page.getByRole('button', { name: 'Make it anyway' }).click();
  await expect(page.getByText('This may take a long time')).toBeVisible();
  await expect(page.getByText('Ready to export')).toBeVisible();
});
