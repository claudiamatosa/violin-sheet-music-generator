import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { PlayButton } from './PlayButton';

test('swaps its picture when playing', () => {
  const { container, rerender } = render(<PlayButton surface="song" playing={false} aria-label="Play" />);
  const play = container.querySelector('svg')!.innerHTML;
  rerender(<PlayButton surface="song" playing aria-label="Pause" />);
  expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  expect(container.querySelector('svg')!.innerHTML).not.toBe(play);
});

test.each(['score', 'backing', 'song'] as const)('can be pressed on the %s surface', async (surface) => {
  const onClick = vi.fn();
  render(<PlayButton surface={surface} playing={false} aria-label="Play" onClick={onClick} />);
  expect(screen.getByRole('button')).toHaveClass(`play-button--${surface}`);
  await userEvent.click(screen.getByRole('button'));
  expect(onClick).toHaveBeenCalledOnce();
});
