import AxeBuilder from '@axe-core/playwright';
import {
  chooseFile,
  openApp,
  openForSheet,
  openWithoutGpu,
  reachEditor,
  reachPractice,
  reachReview,
  reachSheetReview,
  toSongs,
} from './helpers';
import { expect, type Page, test } from './test';

/** Off by default in axe, even when asked for WCAG's highest level. */
const STRICTEST = { 'color-contrast-enhanced': { enabled: true }, 'identical-links-same-purpose': { enabled: true } };

const chooseFirstNote = async (page: Page) => {
  await reachEditor(page);
  await page.getByRole('application').press('ArrowRight');
  await page.getByRole('tab', { name: 'Symbols' }).click();
};

const screens: Record<string, (page: Page) => Promise<unknown>> = {
  import: async (page) => {
    await openApp(page);
    await page.getByRole('heading', { level: 1 }).waitFor();
  },
  processing: async (page) => {
    await openApp(page, 'slow');
    await chooseFile(page);
    await page.getByRole('progressbar').waitFor();
  },
  'slow browser': async (page) => {
    await openWithoutGpu(page);
    await chooseFile(page);
    await page.getByRole('button', { name: 'Make it anyway' }).waitFor();
  },
  'reading sheet music': async (page) => {
    await openForSheet(page, 'slow');
    await chooseFile(page, 'two-pages.pdf');
    await page.getByRole('progressbar').waitFor();
  },
  'hard to read': async (page) => {
    await openForSheet(page, 'hard');
    await chooseFile(page, 'two-pages.pdf');
    await page.getByRole('button', { name: 'Read it anyway' }).waitFor();
  },
  'no music found': async (page) => {
    await openForSheet(page, 'no-music');
    await chooseFile(page, 'two-pages.pdf');
    await page.getByRole('alert').waitFor();
  },
  error: async (page) => {
    await openApp(page, 'no-melody');
    await chooseFile(page);
    await page.getByRole('alert').waitFor();
  },
  review: reachReview,
  'sheet music review': (page) => reachSheetReview(page),
  'no piano part': (page) => reachSheetReview(page, 'violin-only.musicxml'),
  'metronome practice': async (page) => {
    await reachSheetReview(page);
    await page.getByRole('main').getByRole('link', { name: 'Practice', exact: true }).click();
    await page.getByRole('heading', { level: 1, name: 'Practice Ode to Joy' }).waitFor();
  },
  'no music': async (page) => {
    await openApp(page);
    await chooseFile(page, 'no-notes.musicxml');
    await page.getByRole('alert').waitFor();
  },
  practice: reachPractice,
  'repeating a section': async (page) => {
    await reachPractice(page);
    await page.getByRole('radio', { name: 'Section' }).check({ force: true });
    await page.getByRole('button', { name: 'End one measure later' }).waitFor();
  },
  songs: async (page) => {
    await reachReview(page);
    await toSongs(page);
    await page.getByRole('button', { name: 'Rename northbound' }).first().waitFor();
  },
  'deleting a song': async (page) => {
    await screens.songs(page);
    await page.getByRole('button', { name: 'Delete northbound' }).first().click();
  },
  'renaming a song': async (page) => {
    await screens.songs(page);
    await page.getByRole('button', { name: 'Rename northbound' }).first().click();
  },
  'no songs': async (page) => {
    await page.goto('/?engine=ok#/songs');
    await page.getByText('No songs yet').waitFor();
  },
  'missing song': async (page) => {
    await page.goto('/?engine=ok#/songs/missing/review');
    await page.getByRole('alert').waitFor();
  },
  'renaming in the editor': async (page) => {
    await screens.editor(page);
    if (test.info().project.name === 'phone') return;
    await page.getByRole('button', { name: 'Rename northbound' }).click();
    await page.getByLabel('Song name').waitFor();
  },
  repeats: async (page) => {
    await screens.editor(page);
    if (test.info().project.name === 'phone') return;
    await page.getByRole('tab', { name: 'Repeats' }).click();
    await page.getByRole('button', { name: 'End repeat' }).click();
    await page.getByRole('button', { name: 'Adjust backing track' }).waitFor();
  },
  'adding a note': async (page) => {
    await screens.editor(page);
    if (test.info().project.name === 'phone') return;
    await page.getByRole('button', { name: 'Add note' }).first().click();
    await page.getByRole('button', { name: 'Done' }).waitFor();
  },
  'resetting the score': async (page) => {
    await screens.editor(page);
    if (test.info().project.name === 'phone') return;
    await page.getByRole('application').press('Delete');
    await page.getByRole('button', { name: 'Reset score' }).click();
    await page.getByRole('dialog').waitFor();
  },
  'note in a triplet': async (page) => {
    await openApp(page);
    await chooseFile(page, 'exact-rhythm.musicxml');
    await page.getByRole('heading', { level: 1, name: 'Triplet Waltz' }).waitFor();
    if (test.info().project.name === 'phone') return;
    await page.getByRole('navigation', { name: 'Workflow' }).getByRole('link', { name: 'Edit', exact: true }).click();
    await page.locator('.vf-note').first().waitFor();
    await page.getByRole('application').press('ArrowRight');
    await page.getByRole('button', { name: 'Remove triplet' }).waitFor();
  },
  editor: async (page) => {
    if (test.info().project.name !== 'phone') return chooseFirstNote(page);
    await reachReview(page);
    await page.getByRole('link', { name: 'Edit', exact: true }).click();
    await page.getByText('Editing needs a bigger screen').waitFor();
  },
};

for (const [name, open] of Object.entries(screens)) {
  test(`${name} screen is accessible and fits the window`, async ({ page }) => {
    await open(page);
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag2aaa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .options({ rules: STRICTEST })
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('header fits at every width', async ({ page }) => {
  await reachPractice(page);
  for (const width of [360, 412, 701, 768, 834, 1000, 1001, 1100, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const isCut = () =>
      page.evaluate(() => {
        const header = document.querySelector('.workspace__header')!;
        const crumb = header.querySelector('nav')!.getBoundingClientRect();
        const actions = header.querySelector('.workspace__actions')!.getBoundingClientRect();
        const name = header.querySelector('strong')!.getBoundingClientRect();
        const overlaps = crumb.right > actions.left && crumb.bottom > actions.top && crumb.top < actions.bottom;
        return document.documentElement.scrollWidth > innerWidth || overlaps || name.width < 40;
      });
    await expect.poll(isCut, { message: `${width} pixels wide` }).toBe(false);
  }
});

test('can be used with the keyboard alone', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have no keyboard');
  await reachPractice(page);
  await page.getByRole('button', { name: 'Play' }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Pause' })).toBeFocused();
});

test('everything a finger presses is big enough', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'Needs a touch screen');
  for (const name of ['import', 'review', 'editor', 'practice', 'repeating a section', 'songs']) {
    await screens[name](page);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('a, button, label.button, .choice__option span')]
        .map((element) => ({ element, box: element.getBoundingClientRect() }))
        .filter(
          ({ element, box }) => box.width > 0 && !element.matches('.skip-link') && (box.width < 44 || box.height < 44),
        )
        .map(({ element, box }) => `${element.ariaLabel ?? element.textContent} ${box.width}x${box.height}`),
    );
    expect(small, name).toEqual([]);
  }
});

test('moves focus to each new page, and never behind the playback bar', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have no keyboard');
  await reachEditor(page);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(page).toHaveTitle('Edit northbound · Counterpoint');
  await page.setViewportSize({ width: 1280, height: 600 });
  for (let i = 0; i < 45; i++) {
    await page.keyboard.press('Tab');
    const hidden = await page.evaluate(() => {
      const bar = document.querySelector('.transport')!;
      const focused = document.activeElement!;
      const box = focused.getBoundingClientRect();
      const isTall = box.height > innerHeight / 2;
      return !bar.contains(focused) && !isTall && box.height > 0 && box.bottom > bar.getBoundingClientRect().top + 1
        ? focused.outerHTML.slice(0, 120)
        : '';
    });
    expect(hidden).toBe('');
  }
});

test('text is 2 pixels larger from 1200 pixels wide, and still fits', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones are never that wide');
  const sizes = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('h1, .eyebrow, .button, .workflow__label, .badge, .transport p span')].map((e) =>
        Number.parseFloat(getComputedStyle(e).fontSize),
      ),
    );
  for (const open of [reachReview, reachEditor, reachPractice]) {
    await page.setViewportSize({ width: 1199, height: 960 });
    await open(page);
    const before = await sizes();
    for (const width of [1200, 1440, 2560]) {
      await page.setViewportSize({ width, height: 960 });
      await expect.poll(sizes, { message: `${width} pixels wide` }).toEqual(before.map((size) => size + 2));
      // Nothing that a person can press or read is cut off.
      const cut = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('.button, .choice__option span, .editor__options, .workflow__label')]
          .filter((e) => e.offsetWidth > 0 && e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.outerHTML.slice(0, 100)),
      );
      expect(cut, `${width} pixels wide`).toEqual([]);
    }
  }
});
