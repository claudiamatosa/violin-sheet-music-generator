import { screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { Repeat } from '@/app/hooks/useScorePlayback';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { RepeatPanel } from './RepeatPanel';

const setUp = (over: Partial<Repeat> = {}) => {
  const repeat: Repeat = {
    kind: 'off',
    section: { first: 2, last: 5 },
    choose: vi.fn(),
    changeSection: vi.fn(),
    ...over,
  };
  return { repeat, ...renderInApp(<RepeatPanel repeat={repeat} />, { open: sampleOpen() }) };
};
const button = (name: string) => screen.getByRole('button', { name });

test('repeats nothing, everything or a section', async () => {
  const { user, repeat } = setUp();
  expect(screen.getByRole('radio', { name: 'Off' })).toBeChecked();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  await user.click(screen.getByRole('radio', { name: 'Whole piece' }));
  expect(repeat.choose).toHaveBeenLastCalledWith('whole');
  await user.click(screen.getByRole('radio', { name: 'Section' }));
  expect(repeat.choose).toHaveBeenLastCalledWith('section');
});

test('chooses the first and last measure', async () => {
  const { user, repeat } = setUp({ kind: 'section' });
  expect(screen.getByText('Measure 3')).toBeInTheDocument();
  expect(screen.getByText('Measure 6')).toBeInTheDocument();
  await user.click(button('Start one measure earlier'));
  expect(repeat.changeSection).toHaveBeenLastCalledWith({ first: 1, last: 5 });
  await user.click(button('End one measure later'));
  expect(repeat.changeSection).toHaveBeenLastCalledWith({ first: 2, last: 6 });
});

test('keeps at least one measure, inside the score', () => {
  const { unmount } = setUp({ kind: 'section', section: { first: 0, last: 0 } });
  for (const name of ['Start one measure earlier', 'Start one measure later', 'End one measure earlier'])
    expect(button(name)).toBeDisabled();
  unmount();
  setUp({ kind: 'section', section: { first: 7, last: 7 } });
  expect(button('End one measure later')).toBeDisabled();
});
