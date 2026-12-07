import { createEvent, fireEvent, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { DropZone } from './DropZone';

const song = new File(['x'], 'Song.FLAC');
const notes = new File(['x'], 'notes.txt');
const setUp = () => {
  const onFile = vi.fn();
  return {
    ...renderInApp(<DropZone onFile={onFile} />),
    onFile,
    zone: screen.getByRole('group', { name: 'Add an audio file' }),
  };
};

// jsdom has no drag events, so it drops relatedTarget.
const dragTo = (zone: HTMLElement, relatedTarget: Element) =>
  fireEvent(zone, Object.defineProperty(createEvent.dragLeave(zone), 'relatedTarget', { value: relatedTarget }));

test('accepts a dropped song', () => {
  const { zone, onFile } = setUp();
  fireEvent.dragOver(zone);
  expect(zone).toHaveTextContent('Drop to add your song');
  fireEvent.drop(zone, { dataTransfer: { files: [song] } });
  expect(onFile).toHaveBeenCalledExactlyOnceWith(song);
  expect(zone).toHaveTextContent('Drag and drop a song');
});

test('turns down other files, then accepts a good one', async () => {
  const { user, onFile } = setUp();
  await user.upload(screen.getByLabelText('Choose audio file'), notes);
  expect(screen.getByRole('alert')).toHaveTextContent('We can’t use that kind of file');
  expect(onFile).not.toHaveBeenCalled();
  await user.upload(screen.getByLabelText('Choose audio file'), song);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(onFile).toHaveBeenCalledExactlyOnceWith(song);
});

test('only resets when the drag really leaves', () => {
  const { zone } = setUp();
  fireEvent.dragOver(zone);
  dragTo(zone, screen.getByRole('heading'));
  expect(zone).toHaveTextContent('Drop to add your song');
  dragTo(zone, document.body);
  expect(zone).toHaveTextContent('Drag and drop a song');
});

test('ignores a drop without a file', () => {
  const { zone, onFile } = setUp();
  fireEvent.drop(zone, { dataTransfer: { files: [] } });
  expect(onFile).not.toHaveBeenCalled();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
