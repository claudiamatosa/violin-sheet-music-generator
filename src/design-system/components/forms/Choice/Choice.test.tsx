import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Choice } from './Choice';

const options = [
  { value: 'a', label: 'First' },
  { value: 'b', label: 'Second' },
];

test('shows the current choice and reports a new one', async () => {
  const onChange = vi.fn();
  render(<Choice label="Order" options={options} value="a" onChange={onChange} />);
  expect(screen.getByRole('group', { name: 'Order' })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'First' })).toBeChecked();
  await userEvent.click(screen.getByRole('radio', { name: 'Second' }));
  expect(onChange).toHaveBeenCalledExactlyOnceWith('b');
});

test('keeps two choices on one page apart', () => {
  render(
    <>
      <Choice label="One" options={options} value="a" onChange={() => {}} />
      <Choice label="Two" options={options} value="b" onChange={() => {}} />
    </>,
  );
  expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(2);
});
