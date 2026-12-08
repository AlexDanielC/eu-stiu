import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '../../utils/motion';

const DURATION_MS = 1400;
const SIZE = 200;
const STROKE = 16;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Numără de la 0 la `value` (ușor încetinit spre final); la „mișcare redusă”, direct valoarea finală. */
function useCountUp(value: number): number {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));
  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(value);
      return undefined;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / DURATION_MS, 1);
      setShown(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

/** Culoarea inelului după scor: roșu-portocaliu → portocaliu → verde. */
function ringColor(value: number): [string, string] {
  if (value >= 80) return ['#34d399', '#059669'];
  if (value >= 40) return ['#fb923c', '#ea580c'];
  return ['#fda4af', '#f97316'];
}

/** Scorul de pregătire ca inel care se umple animat, cu cifra care crește până la valoare (etapa 6). */
export function ScoreRing({ value, label = 'pregătit' }: { value: number; label?: string }) {
  const shown = useCountUp(value);
  const [from, to] = ringColor(value);
  const offset = CIRCUMFERENCE * (1 - shown / 100);

  return (
    <div className="relative mx-auto h-48 w-48 shrink-0 sm:h-52 sm:w-52" role="img" aria-label={`Scor de pregătire: ${value}%`}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-full w-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id="inel-scor" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={from} />
            <stop offset="100%" stopColor={to} />
          </linearGradient>
        </defs>
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth={STROKE} />
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke="url(#inel-scor)" strokeWidth={STROKE} strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE} strokeDashoffset={offset} style={{ filter: `drop-shadow(0 0 10px ${to}88)` }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className="text-5xl font-extrabold tabular-nums tracking-tight sm:text-6xl" data-testid="scor">{shown}%</span>
        <span className="mt-1 text-sm font-semibold uppercase tracking-wide text-navy-200">{label}</span>
      </div>
    </div>
  );
}

/** Varianta mică (pentru „Contul meu”), fără animație de numărare. */
export function MiniRing({ value }: { value: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const [, to] = ringColor(value);
  return (
    <span className="relative inline-flex h-16 w-16 shrink-0" role="img" aria-label={`Scor de pregătire: ${value}%`}>
      <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#d6e2f0" strokeWidth="7" />
        <circle cx="32" cy="32" r={r} fill="none" stroke={to} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold text-navy-900" aria-hidden="true">{value}%</span>
    </span>
  );
}
