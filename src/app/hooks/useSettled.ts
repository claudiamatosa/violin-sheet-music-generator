import { useEffect, useState } from 'react';

/** The latest value once it has stayed the same for a moment, for work too slow to repeat while a slider moves. */
export function useSettled<T>(value: T, milliseconds: number) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), milliseconds);
    return () => clearTimeout(timer);
  }, [value, milliseconds]);
  return settled;
}
