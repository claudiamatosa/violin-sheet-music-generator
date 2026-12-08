import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { EditorTool } from './EditorTool';

test('names itself, and says whether it is on only when it can be', async () => {
  const onClick = vi.fn();
  const { rerender } = render(<EditorTool icon="undo" label="Undo" onClick={onClick} />);
  const tool = screen.getByRole('button', { name: 'Undo' });
  expect(tool).toHaveAttribute('title', 'Undo');
  expect(tool).not.toHaveAttribute('aria-pressed');
  await userEvent.click(tool);
  expect(onClick).toHaveBeenCalledOnce();
  rerender(<EditorTool icon="sharp" label="Sharp" selected onClick={onClick} />);
  expect(screen.getByRole('button', { name: 'Sharp', pressed: true })).toBeInTheDocument();
});

test('can show words instead of an icon', () => {
  render(<EditorTool text="D.C." label="Back to the beginning" onClick={() => {}} />);
  expect(screen.getByRole('button', { name: 'Back to the beginning' })).toHaveTextContent('D.C.');
});

test('does nothing while it is not available', async () => {
  const onClick = vi.fn();
  render(<EditorTool icon="undo" label="Undo" disabled outlined onClick={onClick} />);
  await userEvent.click(screen.getByRole('button'));
  expect(onClick).not.toHaveBeenCalled();
});
