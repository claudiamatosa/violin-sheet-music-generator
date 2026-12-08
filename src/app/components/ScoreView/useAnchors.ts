import { type RefObject, useLayoutEffect, useState } from 'react';
import type { Anchor } from './geometry';
import { bodyOf } from './highlight';
import type { DrawnScore } from './useDrawnScore';

export interface DrawnAnchor extends Anchor {
  top: number;
  bottom: number;
}

/** Where each note and rest was drawn, in pixels from the top left of `canvas`. */
export function useAnchors({ items }: DrawnScore, canvas: RefObject<HTMLElement | null>) {
  const [anchors, setAnchors] = useState<DrawnAnchor[]>([]);
  useLayoutEffect(() => {
    const origin = canvas.current!.getBoundingClientRect();
    setAnchors(
      items.map(({ start, isRest, element }) => {
        const box = bodyOf(element).getBoundingClientRect();
        return {
          start,
          isRest,
          x: box.left + box.width / 2 - origin.left,
          top: box.top - origin.top,
          bottom: box.bottom - origin.top,
        };
      }),
    );
  }, [items, canvas]);
  return anchors;
}
