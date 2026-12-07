import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { searchSongs } from './openverse';
import { SUGGESTED_SONGS } from './suggestions';
import { useSongSearch } from './useSongSearch';

vi.mock('./openverse', async (original) => ({
  ...(await original<typeof import('./openverse')>()),
  searchSongs: vi.fn(),
}));
const search = vi.mocked(searchSongs);
const [first, second, third] = SUGGESTED_SONGS;
/** Answers only when told to, and gives up when cancelled, as fetch does. */
const unanswered = (_query: string, _page?: number, signal?: AbortSignal) =>
  new Promise<never>((_, reject) => signal?.addEventListener('abort', () => reject(signal.reason)));

beforeEach(() => search.mockReset());

test('searches, then shows what it found', async () => {
  search.mockResolvedValue({ songs: [first], hasMore: true });
  const { result } = renderHook(() => useSongSearch());
  let searching: Promise<void>;
  act(() => {
    searching = result.current.find('winter');
  });
  expect(result.current.results).toMatchObject({ status: 'searching', songs: [] });
  await act(() => searching);
  expect(result.current.results).toEqual({ query: 'winter', page: 1, songs: [first], hasMore: true, status: 'ready' });
});

test('adds more results without repeating any', async () => {
  const { result } = renderHook(() => useSongSearch());
  search.mockResolvedValueOnce({ songs: [first, second], hasMore: true });
  await act(() => result.current.find('winter'));
  search.mockResolvedValueOnce({ songs: [second, third], hasMore: false });
  await act(() => result.current.find('winter', 2));
  expect(result.current.results).toMatchObject({ songs: [first, second, third], hasMore: false });
});

test('keeps earlier results when loading more fails', async () => {
  const { result } = renderHook(() => useSongSearch());
  search.mockResolvedValueOnce({ songs: [first], hasMore: true });
  await act(() => result.current.find('winter'));
  search.mockRejectedValueOnce(new Error('503'));
  await act(() => result.current.find('winter', 2));
  expect(result.current.results).toMatchObject({ status: 'unavailable', songs: [first], page: 2 });
});

test('ignores a search that was replaced', async () => {
  const { result } = renderHook(() => useSongSearch());
  search.mockImplementationOnce(unanswered);
  search.mockResolvedValueOnce({ songs: [second], hasMore: false });
  await act(() => Promise.all([result.current.find('old'), result.current.find('new')]));
  expect(result.current.results).toMatchObject({ query: 'new', status: 'ready', songs: [second] });
});

test('goes back to nothing when cleared during a search', async () => {
  const { result } = renderHook(() => useSongSearch());
  search.mockImplementationOnce(unanswered);
  await act(async () => {
    const searching = result.current.find('winter');
    result.current.clear();
    await searching;
  });
  expect(result.current.results).toBeUndefined();
});
