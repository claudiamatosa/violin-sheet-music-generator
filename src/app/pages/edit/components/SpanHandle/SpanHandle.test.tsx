import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { SpanHandle } from './SpanHandle';

const at = (clientX: number, clientY: number) => ({ clientX, clientY, pointerId: 1 });

test('follows the pointer, then says how far it went', () => {
  const onDrop = vi.fn();
  render(<SpanHandle x={10} y={20} onDrop={onDrop} />);
  const handle = screen.getByTestId('span-handle');
  fireEvent.pointerMove(handle, at(50, 50));
  expect(handle.style.left).toBe('10px');
  fireEvent.pointerDown(handle, at(100, 100));
  fireEvent.pointerMove(handle, at(130, 95));
  expect(handle.style).toMatchObject({ left: '40px', top: '15px' });
  fireEvent.pointerUp(handle, at(130, 95));
  expect(onDrop).toHaveBeenCalledExactlyOnceWith({ x: 30, y: -5 });
  expect(handle.style.left).toBe('10px');
});

test('goes back when the browser interrupts', () => {
  const onDrop = vi.fn();
  render(<SpanHandle x={10} y={20} onDrop={onDrop} />);
  const handle = screen.getByTestId('span-handle');
  fireEvent.pointerDown(handle, at(0, 0));
  fireEvent.pointerMove(handle, at(30, 0));
  fireEvent.pointerCancel(handle);
  fireEvent.pointerUp(handle, at(30, 0));
  expect(onDrop).not.toHaveBeenCalled();
  expect(handle.style.left).toBe('10px');
});
