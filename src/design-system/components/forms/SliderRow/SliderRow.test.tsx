import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { SliderRow } from './SliderRow';

const show = (value: number, named?: boolean) => {
  const onChange = vi.fn();
  render(
    <SliderRow
      label="Volume"
      valueText={`${value}%`}
      named={named}
      less="Quieter"
      more="Louder"
      min={0}
      max={100}
      step={5}
      value={value}
      onChange={onChange}
    />,
  );
  return onChange;
};

test('changes by one step with the buttons, or to any step with the slider', async () => {
  const onChange = show(50);
  await userEvent.click(screen.getByRole('button', { name: 'Quieter' }));
  expect(onChange).toHaveBeenLastCalledWith(45);
  await userEvent.click(screen.getByRole('button', { name: 'Louder' }));
  expect(onChange).toHaveBeenLastCalledWith(55);
  fireEvent.change(screen.getByRole('slider', { name: 'Volume' }), { target: { value: '20' } });
  expect(onChange).toHaveBeenLastCalledWith(20);
});

test('stops at each end', () => {
  show(0);
  expect(screen.getByRole('button', { name: 'Quieter' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Louder' })).toBeEnabled();
});

test('never goes past the end with a step that does not fit', async () => {
  const onChange = show(98);
  await userEvent.click(screen.getByRole('button', { name: 'Louder' }));
  expect(onChange).toHaveBeenLastCalledWith(100);
});

test('shows the name and value only when asked', () => {
  show(50);
  expect(screen.queryByText('50%')).not.toBeInTheDocument();
  show(60, true);
  expect(screen.getByText('Volume')).toBeInTheDocument();
  expect(screen.getByText('60%')).toBeInTheDocument();
});
