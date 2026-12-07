import type { GraphicalNote, OpenSheetMusicDisplay } from 'opensheetmusicdisplay';
import { useEffect, useRef, useState } from 'react';
import './ScoreView.css';

interface ScoreViewProps {
  musicXml: string;
  label: string;
  /** Show only these bars, counted from 1. */
  firstBar?: number;
  lastBar?: number;
  /** Written position in sixteenths; the note sounding there is highlighted and kept in view. */
  position?: number;
}

interface Drawn {
  start: number;
  end: number;
  element: Element;
}

export function ScoreView({ musicXml, label, firstBar, lastBar, position }: ScoreViewProps) {
  const host = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState<Drawn[]>([]);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(host.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!width) return;
    let stale = false;
    void (async () => {
      const { OpenSheetMusicDisplay } = await import('opensheetmusicdisplay');
      const sheet = document.createElement('div');
      sheet.style.width = `${width}px`;
      const ink = getComputedStyle(document.documentElement).getPropertyValue('--score-ink').trim();
      const osmd = new OpenSheetMusicDisplay(sheet, {
        autoResize: false,
        backend: 'svg',
        drawTitle: false,
        drawPartNames: false,
        defaultColorMusic: ink || undefined,
        autoBeam: true,
        ...(firstBar && { drawFromMeasureNumber: firstBar }),
        ...(lastBar && { drawUpToMeasureNumber: lastBar }),
      });
      await osmd.load(musicXml);
      if (stale) return;
      // The library measures text while drawing, so the sheet must be on the page.
      host.current!.replaceChildren(sheet);
      osmd.zoom = width < 420 ? 0.7 : 0.9;
      osmd.render();
      setDrawn(drawnNotes(osmd));
    })();
    return () => {
      stale = true;
    };
  }, [musicXml, firstBar, lastBar, width]);

  const sounding = position === undefined ? undefined : drawn.find((n) => n.start <= position && position < n.end);
  useEffect(() => {
    if (!sounding) return;
    const { element } = sounding;
    element.classList.add('current-note');
    const box = (element as SVGGElement).getBBox();
    const glow = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    const shape = {
      x: box.x - 5,
      y: box.y - 6,
      width: box.width + 10,
      height: box.height + 12,
      rx: 4,
      class: 'note-glow',
    };
    for (const [name, value] of Object.entries(shape)) glow.setAttribute(name, String(value));
    element.before(glow);
    keepInView(element);
    return () => {
      element.classList.remove('current-note');
      glow.remove();
    };
  }, [sounding]);

  return <div ref={host} className="score-view" role="img" aria-label={label} />;
}

function drawnNotes(osmd: OpenSheetMusicDisplay): Drawn[] {
  const notes: Drawn[] = [];
  for (const [measure] of osmd.GraphicSheet.MeasureList) {
    for (const entry of measure?.staffEntries ?? []) {
      for (const voice of entry.graphicalVoiceEntries) {
        for (const note of voice.notes as (GraphicalNote & { getSVGGElement?(): SVGGElement | null })[]) {
          if (note.sourceNote.isRest()) continue;
          const element = note.getSVGGElement?.();
          if (!element) continue;
          const start = Math.round(note.sourceNote.getAbsoluteTimestamp().RealValue * 16);
          notes.push({ start, end: start + Math.round(note.sourceNote.Length.RealValue * 16), element });
        }
      }
    }
  }
  return notes;
}

/** Scrolls only the score's own viewport, never the page. */
function keepInView(element: Element) {
  const viewport = element.closest('.score-viewport');
  if (!viewport) return;
  const note = element.getBoundingClientRect();
  const frame = viewport.getBoundingClientRect();
  if (note.top > frame.top + 40 && note.bottom < frame.bottom - 80) return;
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  viewport.scrollBy({ top: note.top - frame.top - frame.height / 3, behavior: smooth ? 'smooth' : 'auto' });
}
