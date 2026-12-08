import type { Page } from './test';

export const panel = (page: Page) => page.getByRole('region', { name: /Selected|No note/ });
export const changes = (page: Page) => page.getByTestId('changes');
export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first();
export const score = (page: Page) => page.getByRole('application');

/** The middle of a notehead, which hangs at the top of notes with their stems down. */
export async function note(page: Page, index: number) {
  const box = (await page.locator('.vf-note').nth(index).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + 5 };
}
