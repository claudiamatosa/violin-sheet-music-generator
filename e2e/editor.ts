import { expect, type Page } from './test';

export const panel = (page: Page) => page.getByRole('region', { name: /Selected|No note/ });
export const changes = (page: Page) => page.getByTestId('changes');
export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first();
export const score = (page: Page) => page.getByRole('application');

/**
 * The middle of a notehead, which hangs at the top of notes with their stems down. The score can be drawn again while
 * the page settles, which takes its notes away for a moment, so this waits until the note is there to measure.
 */
export async function note(page: Page, index: number) {
  const found = page.locator('.vf-note').nth(index);
  let box: Awaited<ReturnType<typeof found.boundingBox>> = null;
  await expect.poll(async () => (box = await found.boundingBox())).not.toBeNull();
  const { x, y, width } = box!;
  return { x: x + width / 2, y: y + 5 };
}
