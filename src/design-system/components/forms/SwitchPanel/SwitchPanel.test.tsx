import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { SwitchPanel } from './SwitchPanel';

test.each([
  [true, 'ON'],
  [false, 'OFF'],
])('is a switch named by its title (on: %s)', async (on, state) => {
  const onChange = vi.fn();
  render(<SwitchPanel title="Follow notes" hint="Scrolls" on={on} state={state} onChange={onChange} />);
  const toggle = screen.getByRole('switch', { name: 'Follow notes', checked: on });
  expect(toggle).toHaveTextContent(state);
  await userEvent.click(toggle);
  expect(onChange).toHaveBeenCalledExactlyOnceWith(!on);
});
