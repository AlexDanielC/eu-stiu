import { useCallback, useEffect, useRef, useState } from 'react';

const TICK_MS = 100;

interface Countdown {
  remainingMs: number;
  /** true cât timp tab-ul / aplicația nu e vizibilă (cronometrul stă pe loc). */
  paused: boolean;
  /** Timpul scurs efectiv (fără pauze), în milisecunde. */
  elapsedMs: () => number;
}

/**
 * Cronometru descrescător care numără doar timpul în care pagina e vizibilă:
 * dacă utilizatorul iese din tab sau din aplicație, se oprește și repornește la întoarcere.
 * `onExpire` se apelează o singură dată, când timpul ajunge la zero.
 */
export function useCountdown(limitMs: number, running: boolean, onExpire: () => void): Countdown {
  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const expiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  const [remainingMs, setRemainingMs] = useState(limitMs);
  const [paused, setPaused] = useState(() => typeof document !== 'undefined' && document.hidden);

  const advance = useCallback(() => {
    const now = performance.now();
    if (lastTickRef.current !== null) elapsedRef.current += now - lastTickRef.current;
    lastTickRef.current = document.hidden ? null : now;
  }, []);

  useEffect(() => {
    if (!running) {
      lastTickRef.current = null;
      return undefined;
    }
    lastTickRef.current = document.hidden ? null : performance.now();

    const tick = () => {
      advance();
      const left = Math.max(0, limitMs - elapsedRef.current);
      setRemainingMs(left);
      if (left === 0 && !expiredRef.current) {
        expiredRef.current = true;
        onExpireRef.current();
      }
    };
    const onVisibility = () => {
      advance();
      setPaused(document.hidden);
    };

    const interval = window.setInterval(tick, TICK_MS);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      advance();
      lastTickRef.current = null;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [running, limitMs, advance]);

  const elapsedMs = useCallback(() => {
    if (running) advance();
    return Math.min(elapsedRef.current, limitMs);
  }, [running, advance, limitMs]);

  return { remainingMs, paused, elapsedMs };
}
