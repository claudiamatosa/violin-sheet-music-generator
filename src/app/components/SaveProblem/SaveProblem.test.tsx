import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { SaveProblem } from './SaveProblem';

test('stays out of the way while saving works', () => {
  renderInApp(<SaveProblem />, { saving: 'saving' });
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('offers two ways out when the browser is full', async () => {
  const { user, store, path } = renderInApp(<SaveProblem />, { saving: 'no-space' });
  expect(screen.getByRole('alert')).toHaveTextContent('no space left');
  await user.click(screen.getByRole('button', { name: 'Save to computer' }));
  expect(store.saveFile).toHaveBeenCalledOnce();
  await user.click(screen.getByRole('link', { name: 'Choose songs to delete' }));
  expect(path()).toBe('/songs');
});

test('does not suggest deleting songs when that would not help', () => {
  renderInApp(<SaveProblem />, { saving: 'blocked' });
  expect(screen.getByRole('alert')).toHaveTextContent('isn’t letting Counterpart keep songs');
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});
