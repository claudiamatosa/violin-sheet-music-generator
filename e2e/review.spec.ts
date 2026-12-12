import { chooseFile, download, openApp, reachPractice, reachReview, SAVE_FILE } from './helpers';
import { expect, test } from './test';

test('exports the score at the chosen difficulty', async ({ page }) => {
  await reachReview(page);
  const beginner = await download(page, 'Download MusicXML');
  expect(beginner.name).toBe('northbound-beginner.musicxml');
  await page.getByRole('radio', { name: 'Expert' }).check({ force: true });
  const expert = await download(page, 'Download MusicXML');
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

test('keeps the score preview centred on wide screens, and inside the panel when the window shrinks', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Phones keep their size');
  await reachReview(page);
  /** How far the staff is from being centred, and whether the preview is wider than the panel. */
  const layout = () =>
    page.evaluate(() => {
      const paper = document.querySelector('.paper')!.getBoundingClientRect();
      const staff = [...document.querySelectorAll('.score-view .vf-measure')].map((s) => s.getBoundingClientRect());
      const left = Math.min(...staff.map((s) => s.left)) - paper.left;
      const right = paper.right - Math.max(...staff.map((s) => s.right));
      const panel = document.querySelector('.output')!.getBoundingClientRect();
      const overflows = document.documentElement.scrollWidth > innerWidth;
      return {
        isCentred: staff.length > 0 && Math.abs(left - right) < 12,
        fits: paper.right <= panel.right && !overflows,
      };
    });
  for (const width of [2560, 3200, 1280, 1010]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(layout, { message: `${width} pixels wide` }).toEqual({ isCentred: true, fits: true });
  }
});

test('keeps room for the score, so the export buttons stay still when it is drawn', async ({ page }) => {
  // Slow enough to see the page before and after.
  await page.route('**/opensheetmusicdisplay*.js', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });
  await openApp(page);
  await chooseFile(page);
  const pdf = page.getByRole('button', { name: 'Download PDF' });
  await pdf.waitFor();
  const before = (await pdf.boundingBox())!.y;
  await expect(page.locator('.vf-note')).toHaveCount(0);
  await page.locator('.vf-note').first().waitFor();
  expect(Math.abs((await pdf.boundingBox())!.y - before)).toBeLessThan(40);
});

test('puts buttons and badges in line with the letters of a title', async ({ page }) => {
  /** Pixels between the middle of small letters in a title and the middle of what is beside it. */
  const offset = (title: string, beside: string) =>
    page.evaluate(
      ([title, beside]) => {
        const text = document.querySelector(title)!;
        const pen = document.createElement('canvas').getContext('2d')!;
        pen.font = getComputedStyle(text).font;
        const mark = Object.assign(document.createElement('span'), { style: 'display: inline-block' });
        text.append(mark);
        const middle = mark.getBoundingClientRect().bottom - pen.measureText('x').actualBoundingBoxAscent / 2;
        mark.remove();
        const box = document.querySelector(beside)!.getBoundingClientRect();
        return Math.abs(middle - (box.top + box.height / 2));
      },
      [title, beside],
    );
  await reachReview(page);
  expect(await offset('h1', '.heading__row > .button')).toBeLessThan(2.5);
  await page.getByRole('main').getByRole('link', { name: 'Practice', exact: true }).click();
  await page.getByTestId('difficulty').waitFor();
  expect(await offset('.reader h2', '.reader header .badge')).toBeLessThan(1.5);
});

test('shows both score downloads in a section below the score, at every width', async ({ page }) => {
  await reachReview(page);
  const section = page.getByRole('region', { name: 'Download the score' });
  for (const width of [360, 834, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await section.scrollIntoViewIfNeeded();
    for (const name of ['Download PDF', 'Download MusicXML'])
      await expect(section.getByRole('button', { name }), `${width} pixels wide`).toBeInViewport({ ratio: 1 });
    const paper = (await page.locator('.output .paper').boundingBox())!;
    expect((await section.boundingBox())!.y).toBeGreaterThanOrEqual(paper.y + paper.height);
  }
});

test('puts the two outputs side by side where there is space, and below each other otherwise', async ({ page }) => {
  await reachReview(page);
  const score = page.getByRole('region', { name: 'Violin sheet music' });
  const backing = page.getByRole('region', { name: 'Cleaned backing track' });
  const layout = async () => {
    const [a, b] = [(await score.boundingBox())!, (await backing.boundingBox())!];
    const overflows = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    if (overflows) return 'too wide';
    return b.x >= a.x + a.width ? 'side by side' : b.y >= a.y + a.height ? 'below' : 'overlapping';
  };
  for (const [width, expected] of [
    [1280, 'side by side'],
    [834, 'side by side'],
    [801, 'side by side'],
    [800, 'below'],
    [412, 'below'],
  ] as const) {
    await page.setViewportSize({ width, height: 1112 });
    await expect.poll(layout, { message: `${width} pixels wide` }).toBe(expected);
  }
});
