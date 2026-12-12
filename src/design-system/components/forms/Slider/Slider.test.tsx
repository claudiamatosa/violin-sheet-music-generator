import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { Slider } from './Slider';

test('reports the value it is moved to, and fills the line up to it', () => {
  const onChange = vi.fn();
  render(<Slider label="Volume" valueText="Half" min={50} max={150} step={1} value={100} onChange={onChange} />);
  const slider = screen.getByRole('slider', { name: 'Volume' });
  expect(slider).toHaveAttribute('aria-valuetext', 'Half');
  expect(slider.style.getPropertyValue('--filled')).toBe('50%');
  fireEvent.change(slider, { target: { value: '120' } });
  expect(onChange).toHaveBeenCalledExactlyOnceWith(120);
});

test('can have nowhere to go', () => {
  render(<Slider label="Volume" valueText="None" min={0} max={0} step={1} value={0} onChange={() => {}} />);
  expect(screen.getByRole('slider').style.getPropertyValue('--filled')).toBe('0%');
});
