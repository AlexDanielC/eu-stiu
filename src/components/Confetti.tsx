import { useEffect, useMemo, useState, type CSSProperties } from 'react';

const COLORS = ['#f97316', '#fb923c', '#10b981', '#2f5d93', '#facc15', '#f43f5e'];
const PIECES = 90;
const DURATION_MS = 3200;

/**
 * Confetti scurt, peste toată pagina, la terminarea unei lecții.
 * Nu apare deloc dacă utilizatorul a cerut „mișcare redusă”. Nu blochează click-urile.
 */
export function Confetti() {
  const [active, setActive] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    if (!active) return undefined;
    const timer = window.setTimeout(() => setActive(false), DURATION_MS + 600);
    return () => window.clearTimeout(timer);
  }, [active]);

  const pieces = useMemo(
    () => Array.from({ length: PIECES }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 600,
      duration: DURATION_MS * (0.6 + Math.random() * 0.4),
      color: COLORS[i % COLORS.length],
      drift: `${(Math.random() - 0.5) * 30}vw`,
      spin: `${(Math.random() - 0.5) * 1080}deg`,
      round: Math.random() > 0.6,
    })),
    [],
  );

  if (!active) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true" data-testid="confetti">
      {pieces.map((piece, index) => (
        <span
          key={index}
          className={`absolute top-0 block h-3 w-2 ${piece.round ? 'rounded-full' : 'rounded-sm'}`}
          style={{
            left: `${piece.left}%`,
            backgroundColor: piece.color,
            animation: `confetti-fall ${piece.duration}ms cubic-bezier(0.25, 0.6, 0.4, 1) ${piece.delay}ms both`,
            '--drift': piece.drift,
            '--spin': piece.spin,
          } as CSSProperties}
        />
      ))}
    </div>
  );
}
