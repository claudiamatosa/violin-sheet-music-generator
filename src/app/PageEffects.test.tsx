import { act } from '@testing-library/react';
import { type NavigateFunction, useNavigate } from 'react-router';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { PageEffects } from './PageEffects';

// Newer browsers return a promise here, which once crashed every page change.
const scrollTo = vi.fn(() => Promise.resolve());
beforeEach(() => void vi.stubGlobal('scrollTo', scrollTo));
afterEach(() => {
  vi.unstubAllGlobals();
  scrollTo.mockClear();
});

test('puts the song in the window title', () => {
  const { unmount } = renderInApp(<PageEffects />, { open: sampleOpen() });
  expect(document.title).toBe('Winter Song · Counterpart');
  unmount();
  renderInApp(<PageEffects />);
  expect(document.title).toBe('Counterpart');
});

test('starts each page at the top', async () => {
  let navigate!: NavigateFunction;
  const Page = () => {
    navigate = useNavigate();
    return <PageEffects />;
  };
  renderInApp(<Page />);
  scrollTo.mockClear();
  await act(async () => navigate('/review'));
  expect(scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);
});
