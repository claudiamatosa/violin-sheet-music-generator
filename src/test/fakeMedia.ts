import { vi } from 'vitest';

/** jsdom cannot play <audio>. This sends the events a browser would. Undo with vi.restoreAllMocks(). */
export function fakeMedia() {
  const media = { fails: false };
  const paused = new WeakMap<HTMLMediaElement, boolean>();
  const broken = new WeakSet<HTMLMediaElement>();
  const prototype = HTMLMediaElement.prototype;
  vi.spyOn(prototype, 'paused', 'get').mockImplementation(function (this: HTMLMediaElement) {
    return paused.get(this) ?? true;
  });
  Object.defineProperty(prototype, 'error', {
    configurable: true,
    get(this: HTMLMediaElement) {
      return broken.has(this) ? { code: 4 } : null;
    },
  });
  const pause = (element: HTMLMediaElement) => {
    if (paused.get(element) ?? true) return;
    paused.set(element, true);
    element.dispatchEvent(new Event('pause'));
  };
  vi.spyOn(prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    pause(this);
  });
  vi.spyOn(prototype, 'load').mockImplementation(function (this: HTMLMediaElement) {
    broken.delete(this);
  });
  vi.spyOn(prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
    if (broken.has(this)) throw new Error('Needs loading again');
    paused.set(this, false);
    this.dispatchEvent(new Event('play'));
    if (!media.fails) return;
    // Chrome sends the error first, then pauses.
    broken.add(this);
    this.dispatchEvent(new Event('error'));
    pause(this);
    throw new Error('Not supported');
  });
  return media;
}
