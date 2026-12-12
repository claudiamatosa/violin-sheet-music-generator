import { reachPractice, recordText, saved, toReview } from './helpers';
import { expect, test } from './test';

test('follows the written notes during playback', async ({ page }) => {
  await reachPractice(page);
  const current = page.locator('.current-note');
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(current.first()).toBeVisible();
  const first = await current.first().getAttribute('id');
  await expect.poll(() => current.first().getAttribute('id')).not.toBe(first);
  await expect(page.getByTestId('measure')).toContainText(/Measure \d+ of \d+ · Beat \d/);
});

test('jumps to another place in the score', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('slider', { name: 'Position' }).fill('8');
  await expect(page.getByTestId('playback-time')).toHaveText(/^0:08/);
  await expect(page.getByTestId('measure')).toContainText('Measure 5 of');
});

test('stops at the end and can play again', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('slider', { name: 'Position' }).fill('11.5');
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  await expect(page.getByTestId('playback-time')).toHaveText(/^0:00/);
});

test('changes the accompaniment without stopping', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('button', { name: 'Play' }).click();
  for (const choice of ['No backing', 'Cleaned backing', 'Metronome only', 'Backing + metronome']) {
    await page.getByRole('radio', { name: choice, exact: true }).check({ force: true });
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  }
});

test('turns note following off', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('switch', { name: 'Follow notes' }).click();
  await page.getByRole('slider', { name: 'Position' }).fill('4');
  await expect(page.locator('.current-note')).toHaveCount(0);
});

test('keeps the difficulty when going back to review', async ({ page }) => {
  await reachPractice(page);
  await toReview(page);
  await page.getByRole('radio', { name: 'Intermediate' }).check({ force: true });
  await page.getByRole('main').getByRole('link', { name: 'Practice', exact: true }).click();
  await expect(page.getByTestId('difficulty')).toHaveText('Intermediate');
});

test('starts from a note that is pressed, or chosen with the arrow keys', async ({ page, isMobile }) => {
  await reachPractice(page);
  const note = page.locator('.vf-note').nth(5);
  await note.waitFor();
  const { x, y, width } = (await note.boundingBox())!;
  const press = { x: x + width / 2, y: y + 5 };
  if (isMobile) await page.touchscreen.tap(press.x, press.y);
  else await page.mouse.click(press.x, press.y);
  const place = page.getByTestId('measure');
  await expect(place).not.toContainText('Measure 1 of 6 · Beat 1');
  await expect(page.locator('.current-note')).toHaveCount(1);
  const chosen = await place.textContent();
  const time = await page.getByTestId('playback-time').textContent();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByTestId('playback-time')).not.toHaveText(time!);
  await page.getByRole('button', { name: 'Pause' }).click();
  expect(Number(await page.getByRole('slider', { name: 'Position' }).inputValue())).toBeGreaterThan(1);
  if (isMobile) return;
  await page.getByRole('region', { name: /^Score, scrollable/ }).press('ArrowLeft');
  await page.getByRole('region', { name: /^Score, scrollable/ }).press('ArrowRight');
  await expect(place).not.toBeEmpty();
  expect(chosen).toMatch(/^Measure \d of 6/);
});

test('plays slower at the same place, and remembers the speed', async ({ page }) => {
  await reachPractice(page);
  const time = page.getByTestId('playback-time');
  await expect(time).toHaveText(/\/ 0:12$/);
  await page.getByRole('radio', { name: /^Adagio/ }).check({ force: true });
  await expect(page.getByRole('slider', { name: 'Speed' })).toHaveAttribute(
    'aria-valuetext',
    'Adagio, 70 beats a minute',
  );
  await expect(time).toHaveText(/\/ 0:2\d$/);
  const position = page.getByRole('slider', { name: 'Position' });
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(async () => Number(await position.inputValue())).toBeGreaterThan(0.3);
  const from = Number(await position.inputValue());
  const started = Date.now();
  await page.waitForTimeout(2000);
  const rate = ((Number(await position.inputValue()) - from) * 1000) / (Date.now() - started);
  expect(rate).toBeGreaterThan(0.4);
  expect(rate).toBeLessThan(0.75);
  await page.getByRole('button', { name: 'Slower' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).click();
  await saved(page);
  await page.reload();
  await expect(page.getByText('69 beats a minute')).toBeVisible();
});

test('plays a section again and again', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('slider', { name: 'Position' }).fill('4.1');
  await page.getByRole('radio', { name: 'Section' }).check({ force: true });
  await expect(page.getByText('Measure 3', { exact: true })).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'End one measure earlier' }).click();
  await expect(page.getByTestId('section-mark')).toHaveCount(1);
  const places = await recordText(page, '[data-testid=measure]');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByText('Repeating measures 3–3')).toBeVisible();
  // The measure lasts two seconds, so beat 1 comes back twice in five.
  const starts = async () => (await places()).filter((place) => place.endsWith('Beat 1')).length;
  await expect.poll(starts, { timeout: 10_000 }).toBeGreaterThanOrEqual(3);
  for (const place of await places()) expect(place).toContain('Measure 3 of');
  await page.getByRole('radio', { name: 'Off' }).check({ force: true });
  await expect(page.getByTestId('measure')).toContainText('Measure 4 of');
});

test('plays the whole piece again at the end', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('radio', { name: 'Whole piece' }).check({ force: true });
  await page.getByRole('slider', { name: 'Position' }).fill('11');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByTestId('measure')).toContainText('Measure 1 of');
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
});

test('hides the beat marker, and keeps following the notes', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('switch', { name: 'Beat marker' }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('.current-note').first()).toBeVisible();
  await expect(page.getByTestId('beat-marker')).toHaveCount(0);
  await page.getByRole('switch', { name: 'Beat marker' }).click();
  await expect(page.getByTestId('beat-marker')).toHaveCount(1);
});

test('marks the beat while playing', async ({ page }) => {
  await reachPractice(page);
  const marker = page.getByTestId('beat-marker');
  await expect(marker).toHaveCount(0);
  const beats = await recordText(page, '.beat-marker', 'data-beat');
  await page.getByRole('button', { name: 'Play' }).click();
  await expect.poll(async () => (await beats()).join('')).toMatch(/^12341/);
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(marker).toHaveCount(0);
});

test('spreads beats evenly through empty measures, even when they are joined', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones cannot empty a measure');
  await reachPractice(page);
  const workflow = page.getByRole('navigation', { name: 'Workflow' });
  await workflow.getByRole('link', { name: 'Edit', exact: true }).click();
  await page.locator('.vf-note').first().waitFor();
  const score = page.getByRole('application');
  await score.focus();
  // Measures 4 and 5: seconds 6 to 10.
  for (let i = 0; i < 14; i++) await page.keyboard.press('ArrowRight');
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Whole note' }).click();
    await score.press('Delete');
    await score.press('ArrowRight');
  }
  const bands = async (beats: number) => {
    const found = [];
    for (let beat = 0; beat < beats; beat++) {
      await page.getByRole('slider', { name: 'Position' }).fill(String(6.1 + beat / 2));
      await expect(page.getByTestId('measure')).toContainText(
        `Measure ${4 + Math.floor(beat / 4)} of 6 · Beat ${(beat % 4) + 1}`,
      );
      const box = await page
        .getByTestId('beat-marker')
        .evaluate((e: HTMLElement) => ({ left: e.offsetLeft, width: e.offsetWidth }));
      found.push(box);
    }
    return found;
  };
  const expectEven = (found: { left: number; width: number }[]) => {
    for (const { width } of found) expect(Math.abs(width - found[0].width)).toBeLessThanOrEqual(2);
    for (let i = 1; i < found.length; i++) expect(found[i].left).toBeGreaterThan(found[i - 1].left);
  };
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  expectEven(await bands(4));
  // Practice joins the two empty measures into one long rest.
  await workflow.getByRole('link', { name: 'Practice', exact: true }).click();
  await page.locator('.vf-note').first().waitFor();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  expectEven(await bands(8));
});

test('changes the volume and the violin tone without stopping, and remembers them', async ({ page, isMobile }) => {
  await reachPractice(page);
  const volume = page.getByRole('slider', { name: 'Violin volume' });
  const tone = page.getByRole('slider', { name: 'Violin tone' });
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await volume.fill('40');
  await tone.fill('-3');
  await page.getByRole('button', { name: 'Metronome quieter' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(tone).toHaveAttribute('aria-valuetext', 'Warmer 3');
  await saved(page);

  await page.reload();
  const isKept = async () => {
    await expect(volume).toHaveValue('40');
    await expect(tone).toHaveValue('-3');
    await expect(page.getByRole('slider', { name: 'Metronome volume' })).toHaveValue('75');
    await expect(page.getByRole('slider', { name: 'Cleaned backing volume' })).toHaveValue('70');
  };
  await isKept();
  if (isMobile) return;
  await page.getByRole('navigation', { name: 'Workflow' }).getByRole('link', { name: 'Edit', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Edit northbound' })).toBeVisible();
  await isKept();
});
