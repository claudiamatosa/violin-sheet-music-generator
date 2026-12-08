import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { FileActions } from './FileActions';

test('saves the open song to the computer', async () => {
  const { user, store } = renderInApp(<FileActions song />);
  expect(screen.getByText('Saved in this browser')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Save to computer' }));
  expect(store.saveFile).toHaveBeenCalledOnce();
});

test('uses a shorter label on phones', () => {
  renderInApp(<FileActions song narrow />);
  expect(screen.getByRole('button', { name: 'Save file' })).toBeInTheDocument();
});

test('can always open a file, even without a song', async () => {
  const { user, store } = renderInApp(<FileActions />);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  const file = new File([], 'song.counterpoint');
  await user.upload(screen.getByLabelText('Open saved project'), file);
  expect(store.openFile).toHaveBeenCalledWith(file);
});
