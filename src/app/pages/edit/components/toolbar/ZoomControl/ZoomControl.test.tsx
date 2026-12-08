import { screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { ZoomControl } from './ZoomControl';

test('zooms in steps', async () => {
  const onChange = vi.fn();
  const { user } = renderInApp(<ZoomControl zoom={1} onChange={onChange} />);
  expect(screen.getByRole('status')).toHaveTextContent('100%');
  await user.click(screen.getByRole('button', { name: 'Zoom in' }));
  await user.click(screen.getByRole('button', { name: 'Zoom out' }));
  expect(onChange.mock.calls).toEqual([[1.25], [0.75]]);
});

test.each([
  [0.75, 'Zoom out'],
  [1.75, 'Zoom in'],
])('stops at %s', (zoom, name) => {
  renderInApp(<ZoomControl zoom={zoom} onChange={() => {}} />);
  expect(screen.getByRole('button', { name })).toBeDisabled();
});
