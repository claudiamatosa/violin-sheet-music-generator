import { useEffect, useRef, useState } from 'react';
import { Player, type Track } from './player';

export interface Playback {
  playing: boolean;
  position: number;
  duration: number;
  toggle: () => void;
  playFrom: (seconds: number) => void;
  seek: (seconds: number) => void;
}

/** `tracks` must keep its identity between renders; a new object starts a new player. */
export function usePlayback(
  tracks: Record<string, Track>,
  levels: Record<string, number>,
  duration: number,
  startAt = 0,
): Playback {
  const player = useRef<Player>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(startAt);
  const place = useRef(startAt);

  useEffect(() => {
    const current = new Player(tracks, duration);
    current.seek(place.current);
    player.current = current;
    return () => {
      place.current = current.position;
      current.close();
      setPlaying(false);
    };
  }, [tracks, duration]);

  const levelKey = JSON.stringify(levels);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new player needs its levels too.
  useEffect(() => player.current?.setLevels(JSON.parse(levelKey)), [levelKey, tracks, duration]);

  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function tick() {
      const current = player.current!;
      if (current.position >= duration) {
        current.pause();
        current.seek(0);
        setPlaying(false);
      }
      setPosition(current.position);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, duration]);

  return {
    playing,
    position,
    duration,
    toggle: () => {
      const current = player.current!;
      if (playing) current.pause();
      else void current.play();
      setPlaying(!playing);
    },
    playFrom: (seconds) => {
      player.current!.seek(seconds);
      setPosition(seconds);
      if (!playing) void player.current!.play();
      setPlaying(true);
    },
    seek: (seconds) => {
      player.current!.seek(seconds);
      setPosition(seconds);
    },
  };
}
