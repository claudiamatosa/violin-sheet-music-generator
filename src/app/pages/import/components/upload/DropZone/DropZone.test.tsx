import { createEvent, fireEvent, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { DropZone } from './DropZone';

const song = new File(['x'], 'Song.FLAC');
const notes = new File(['x'], 'notes.txt');
const setUp = () => {
  const onFiles = vi.fn();
  return {
    ...renderInApp(<DropZone onFiles={onFiles} />),
    onFiles,
    zone: screen.getByRole('group', { name: 'Add a recording or sheet music' }),
  };
};

// jsdom has no drag events, so it drops relatedTarget.
const dragTo = (zone: HTMLElement, relatedTarget: Element) =>
  fireEvent(zone, Object.defineProperty(createEvent.dragLeave(zone), 'relatedTarget', { value: relatedTarget }));

test('accepts a dropped song', () => {
  const { zone, onFiles } = setUp();
  fireEvent.dragOver(zone);
  expect(zone).toHaveTextContent('Drop to add your music');
  fireEvent.drop(zone, { dataTransfer: { files: [song] } });
  expect(onFiles).toHaveBeenCalledExactlyOnceWith([song]);
  expect(zone).toHaveTextContent('Drag and drop a song or sheet music');
});

test('turns down other files, then accepts a good one', async () => {
  const { user, onFiles } = setUp();
  await user.upload(screen.getByLabelText('Choose a file'), notes);
  expect(screen.getByRole('alert')).toHaveTextContent('We can’t use that kind of file');
  expect(onFiles).not.toHaveBeenCalled();
  await user.upload(screen.getByLabelText('Choose a file'), song);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(onFiles).toHaveBeenCalledExactlyOnceWith([song]);
});

test('only resets when the drag really leaves', () => {
  const { zone } = setUp();
  fireEvent.dragOver(zone);
  dragTo(zone, screen.getByRole('heading'));
  expect(zone).toHaveTextContent('Drop to add your music');
  dragTo(zone, document.body);
  expect(zone).toHaveTextContent('Drag and drop a song or sheet music');
});

test('ignores a drop without a file', () => {
  const { zone, onFiles } = setUp();
  fireEvent.drop(zone, { dataTransfer: { files: [] } });
  expect(onFiles).not.toHaveBeenCalled();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('accepts sheet music as MusicXML, plain or compressed', async () => {
  const { user, onFiles } = setUp();
  for (const name of ['Ode.musicxml', 'Ode.MXL', 'Ode.xml']) {
    const file = new File(['x'], name);
    await user.upload(screen.getByLabelText('Choose a file'), file);
    expect(onFiles).toHaveBeenLastCalledWith([file]);
  }
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('lists recordings and sheet music on lines of their own', () => {
  const { zone } = setUp();
  const hint = within(zone).getByText(/^Recordings:/);
  expect(hint.textContent).toBe(
    'Recordings: MP3, WAV, M4A, AAC, FLAC or OGG.\nSheet music: MusicXML, PDF, PNG or JPG.',
  );
});

test('takes several pictures of pages at once', async () => {
  const { user, onFiles } = setUp();
  const pages = [new File(['x'], 'page-1.png'), new File(['x'], 'page-2.png')];
  await user.upload(screen.getByLabelText('Choose a file'), pages);
  expect(onFiles).toHaveBeenCalledExactlyOnceWith(pages);
});
