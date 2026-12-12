import { type RefObject, useLayoutEffect, useState } from 'react';

/** Space below the list: the button to see everything with the gap above it, and the end of the page. In pixels. */
const BUTTON = 56;
const PAGE_END = 36;

/** How many of `total` rows there is room for in the window without scrolling, but never fewer than `least`. */
export function rowsThatFit(room: number, row: number, gap: number, total: number, least: number) {
  if (!row || total <= least) return Math.min(total, least);
  const fitting = (space: number) => Math.floor((space + gap) / (row + gap));
  // With every song on show, there is no button to leave room for.
  if (fitting(room) >= total) return total;
  return Math.max(least, Math.min(total - 1, fitting(room - BUTTON)));
}

/** Counts again when the window, or what is above the list, changes size. */
export function useRowsThatFit(list: RefObject<HTMLElement | null>, total: number, least: number) {
  const [rows, setRows] = useState(least);
  useLayoutEffect(() => {
    const section = list.current;
    const items = section?.querySelector('ul');
    if (!section || !items?.firstElementChild) return;
    const measure = () => {
      const first = items.firstElementChild?.getBoundingClientRect();
      if (!first) return;
      const top = items.getBoundingClientRect().top + window.scrollY;
      const room = window.innerHeight - top - PAGE_END;
      setRows(rowsThatFit(room, first.height, Number.parseFloat(getComputedStyle(items).rowGap) || 0, total, least));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(section.parentElement!);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [list, total, least]);
  return Math.min(rows, total);
}
