import { reachPractice, recordText } from './helpers';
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
  await page.getByRole('link', { name: 'Back to review' }).click();
  await page.getByRole('radio', { name: 'Intermediate' }).check({ force: true });
  await page.getByRole('main').getByRole('link', { name: 'Practice score' }).click();
  await expect(page.getByTestId('difficulty')).toHaveText('Intermediate');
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
  await workflow.getByRole('link', { name: 'Edit score' }).click();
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
  await workflow.getByRole('link', { name: 'Practice score' }).click();
  await page.locator('.vf-note').first().waitFor();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  expectEven(await bands(8));
});
