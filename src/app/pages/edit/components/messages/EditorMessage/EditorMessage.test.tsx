import { act, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { ScoreEditor } from '@/app/pages/edit/useScoreEditor';
import { renderWithEditor } from '@/test/renderWithEditor';
import { EditorMessage } from './EditorMessage';

/** The message, and the editor it belongs to. */
function setUp() {
  let editor: ScoreEditor;
  const view = renderWithEditor(
    (current) => {
      editor = current;
      return <EditorMessage editor={current} />;
    },
    { selected: 0 },
  );
  return { ...view, doing: (change: (editor: ScoreEditor) => void) => act(() => change(editor)) };
}
const buttons = () => screen.queryAllByRole('button').map((button) => button.textContent);

test('stays quiet until there is something to say', () => {
  setUp();
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

test('explains adding until it is done', async () => {
  const { doing, press } = setUp();
  doing((editor) => editor.startAdding('rest'));
  expect(screen.getByRole('status')).toHaveTextContent('select where the rest goes');
  await press('Done');
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

test('says what a change did, with a way back', async () => {
  const { doing, press, store } = setUp();
  doing((editor) => editor.remove());
  expect(screen.getByRole('status')).toHaveTextContent('The note is now a rest');
  expect(buttons()).toEqual(['Undo']);
  await press('Undo');
  expect(store.undo).toHaveBeenCalledOnce();
});

test('offers to adjust the backing track when the recording does not pause', async () => {
  const { doing, press, store } = setUp();
  doing((editor) => editor.toggleMark('hold'));
  expect(buttons()).toEqual(['Adjust backing track', 'Undo']);
  await press('Adjust backing track');
  expect(store.changeSettings).toHaveBeenCalledWith({ followScore: true });
  expect(screen.getByRole('status')).toHaveTextContent('now matches your score');
});
