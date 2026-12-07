import { createEvent, fireEvent, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { DropZone } from './DropZone';

const song = new File(['x'], 'Song.MP3');
const notes = new File(['x'], 'notes.txt');
const setUp = () => {
  const onFile = vi.fn();
  return {
    ...renderInApp(<DropZone onFile={onFile} />),
    onFile,
    zone: screen.getByRole('group', { name: 'Add an MP3' }),
  };
};

// jsdom has no drag events, so it drops relatedTarget.
const dragTo = (zone: HTMLElement, relatedTarget: Element) =>
  fireEvent(zone, Object.defineProperty(createEvent.dragLeave(zone), 'relatedTarget', { value: relatedTarget }));

test('accepts a dropped MP3', () => {
  const { zone, onFile } = setUp();
  fireEvent.dragOver(zone);
  expect(zone).toHaveTextContent('Drop to add your MP3');
  fireEvent.drop(zone, { dataTransfer: { files: [song] } });
  expect(onFile).toHaveBeenCalledExactlyOnceWith(song);
  expect(zone).toHaveTextContent('Drag and drop an MP3');
});

test('turns down other files, then accepts a good one', async () => {
  const { user, onFile } = setUp();
  await user.upload(screen.getByLabelText('Choose MP3'), notes);
  expect(screen.getByRole('alert')).toHaveTextContent('That file isn’t an MP3');
  expect(onFile).not.toHaveBeenCalled();
  await user.upload(screen.getByLabelText('Choose MP3'), song);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(onFile).toHaveBeenCalledExactlyOnceWith(song);
});

test('only resets when the drag really leaves', () => {
  const { zone } = setUp();
  fireEvent.dragOver(zone);
  dragTo(zone, screen.getByRole('heading'));
  expect(zone).toHaveTextContent('Drop to add your MP3');
  dragTo(zone, document.body);
  expect(zone).toHaveTextContent('Drag and drop an MP3');
});

test('ignores a drop without a file', () => {
  const { zone, onFile } = setUp();
  fireEvent.drop(zone, { dataTransfer: { files: [] } });
  expect(onFile).not.toHaveBeenCalled();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
