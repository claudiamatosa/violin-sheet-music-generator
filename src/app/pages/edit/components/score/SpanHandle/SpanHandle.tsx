import { type PointerEvent, useRef, useState } from 'react';
import type { Point } from '@/app/components/score/ScoreView/geometry';
import './SpanHandle.css';

interface SpanHandleProps {
  x: number;
  y: number;
  /** How far the handle was dragged, in pixels. */
  onDrop: (by: Point) => void;
}

/** Drags the end of a slur or hairpin to another note. The panel has buttons that do the same. */
export function SpanHandle({ x, y, onDrop }: SpanHandleProps) {
  const from = useRef<Point>(undefined);
  const [by, setBy] = useState<Point>({ x: 0, y: 0 });
  const distance = (event: PointerEvent) => ({
    x: event.clientX - from.current!.x,
    y: event.clientY - from.current!.y,
  });
  const stop = () => {
    from.current = undefined;
    setBy({ x: 0, y: 0 });
  };
  return (
    <span
      className="span-handle"
      data-testid="span-handle"
      style={{ left: x + by.x, top: y + by.y }}
      onPointerDown={(event) => {
        // The score underneath would take this as choosing a note.
        event.stopPropagation();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        from.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerMove={(event) => {
        if (!from.current) return;
        event.stopPropagation();
        setBy(distance(event));
      }}
      onPointerUp={(event) => {
        if (!from.current) return;
        event.stopPropagation();
        onDrop(distance(event));
        stop();
      }}
      onPointerCancel={stop}
    />
  );
}
