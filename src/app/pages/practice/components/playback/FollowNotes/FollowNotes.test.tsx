import { screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { FollowNotes } from './FollowNotes';

test.each([
  [true, 'ON'],
  [false, 'OFF'],
])('switches from %s to the opposite', async (on, text) => {
  const onChange = vi.fn();
  const { user } = renderInApp(<FollowNotes on={on} onChange={onChange} />);
  const toggle = screen.getByRole('switch', { name: 'Follow notes', checked: on });
  expect(toggle).toHaveTextContent(text);
  await user.click(toggle);
  expect(onChange).toHaveBeenCalledExactlyOnceWith(!on);
});
