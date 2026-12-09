import { fireEvent, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderWithEditor } from '@/test/renderWithEditor';
import { EditableScore } from './EditableScore';

// Drawing and dragging need positions, which the page's own test and the browser tests provide.
vi.mock('@/app/components/score/ScoreView/useDrawnScore', () => {
  const nothing = { host: { current: null }, drawn: { items: [], measures: [] } };
  return { useDrawnScore: () => nothing };
});
const setUp = () => {
  const view = renderWithEditor((editor) => <EditableScore editor={editor} zoom={1} />);
  return {
    ...view,
    key: (key: string, more = {}) => fireEvent.keyDown(screen.getByRole('application'), { key, ...more }),
  };
};

test('says which note the arrow keys have reached', () => {
  const { key, container } = setUp();
  const spoken = container.querySelector('[aria-live]')!;
  expect(spoken).toBeEmptyDOMElement();
  key('ArrowRight');
  expect(spoken).toHaveTextContent(/G4.*Measure 1 · Beat 1/);
  key('Escape');
  expect(spoken).toBeEmptyDOMElement();
});

test('changes the selected note from the keyboard', () => {
  const { key, changed } = setUp();
  key('ArrowRight');
  key('ArrowUp');
  expect(changed()!.notes[0].midi).toBe(69);
  key('Delete');
  expect(changed()!.rests).toEqual([{ start: 0, length: 960 }]);
});

test('leaves the browser’s own shortcuts alone', () => {
  const { key, changed } = setUp();
  key('ArrowRight');
  key('ArrowUp', { metaKey: true });
  expect(changed()).toBeUndefined();
});
