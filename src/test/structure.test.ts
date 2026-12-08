import { expect, test } from 'vitest';

const files = Object.keys(import.meta.glob('/src/**/*.tsx')).filter((path) => path.includes('/components/'));

test('puts every component in its own folder, inside a category', () => {
  const misplaced = files.filter((path) => !/\/components\/[a-z-]+\/([A-Z]\w+)\/\w+(\.\w+)?\.tsx$/.test(path));
  expect(misplaced).toEqual([]);
});

test('keeps a page’s components inside its components folder', () => {
  const loose = Object.keys(import.meta.glob('/src/app/pages/*/*/**/*.tsx')).filter(
    (path) => !/\/pages\/[^/]+\/components\//.test(path),
  );
  expect(loose).toEqual([]);
});
