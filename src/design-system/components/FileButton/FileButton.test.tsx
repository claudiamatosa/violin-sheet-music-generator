import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { FileButton } from './FileButton';

test('hands over the chosen file, and the same one again', async () => {
  const onFile = vi.fn();
  render(
    <FileButton accept=".mp3" icon="upload" onFile={onFile}>
      Choose file
    </FileButton>,
  );
  const input = screen.getByLabelText<HTMLInputElement>('Choose file');
  expect(input).toHaveAttribute('accept', '.mp3');
  const file = new File(['x'], 'song.mp3');
  await userEvent.upload(input, file);
  expect(input.value).toBe('');
  await userEvent.upload(input, file);
  expect(onFile.mock.calls).toEqual([[file], [file]]);
});
