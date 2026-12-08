import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { EditorStepper } from './EditorStepper';

test('shows a value and steps it either way, where it can', async () => {
  const less = vi.fn();
  const more = vi.fn();
  render(
    <EditorStepper
      label="Pitch"
      value="B4"
      less={{ icon: 'down', label: 'Lower', onClick: less }}
      more={{ icon: 'up', label: 'Higher', disabled: true, onClick: more }}
    />,
  );
  expect(screen.getByText('B4')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Lower' }));
  await userEvent.click(screen.getByRole('button', { name: 'Higher' }));
  expect(less).toHaveBeenCalledOnce();
  expect(more).not.toHaveBeenCalled();
});
