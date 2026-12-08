import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { TextField } from './TextField';

test('is named by its label and passes on what is typed', async () => {
  const onChange = vi.fn();
  render(<TextField label="Song name" defaultValue="A" onChange={onChange} />);
  await userEvent.type(screen.getByRole('textbox', { name: 'Song name' }), 'b');
  expect(onChange).toHaveBeenCalledOnce();
  expect(screen.getByRole('textbox')).toHaveValue('Ab');
});
