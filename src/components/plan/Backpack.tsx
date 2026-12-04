import { forwardRef, useId } from 'react';

/**
 * Rucsacul ilustrat (SVG): se umple pe măsură ce bifezi produse; la 100% clapa se închide.
 * `bump` se schimbă la fiecare produs adăugat → rucsacul „se umflă” scurt (animația squish).
 */
export const Backpack = forwardRef<HTMLDivElement, { percent: number; bump: number; size?: string }>(
  function Backpack({ percent, bump, size = 'w-44 sm:w-56' }, ref) {
    const uid = useId().replace(/:/g, '');
    const full = percent >= 100;
    // partea vizibilă a interiorului (deasupra buzunarului): de la y=128 (gol) până la y=60 (plin)
    const level = 128 - (68 * Math.max(0, Math.min(100, percent))) / 100;

    return (
      <div ref={ref} className={`relative mx-auto ${size}`}>
        <div key={bump} className="origin-bottom motion-safe:animate-squish">
          <svg viewBox="0 0 160 190" className="w-full drop-shadow-lg" role="img"
            aria-label={full ? 'Rucsacul e plin și închis' : `Rucsacul e plin în proporție de ${percent}%`}>
            <defs>
              <clipPath id={`${uid}-interior`}>
                <rect x="30" y="58" width="100" height="96" rx="18" />
              </clipPath>
              <linearGradient id={`${uid}-continut`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#fdba74" />
                <stop offset="1" stopColor="#f97316" />
              </linearGradient>
            </defs>
            {/* bretele */}
            <path d="M48 52 C40 20 120 20 112 52" fill="none" stroke="#102f52" strokeWidth="9" strokeLinecap="round" />
            {/* corpul */}
            <rect x="22" y="48" width="116" height="134" rx="28" fill="#173c66" />
            {/* interiorul care se umple */}
            <rect x="30" y="58" width="100" height="96" rx="18" fill="#0b223d" />
            <g clipPath={`url(#${uid}-interior)`}>
              <rect x="30" y={level} width="100" height={160 - level} fill={`url(#${uid}-continut)`}
                className="motion-safe:transition-[y,height] motion-safe:duration-700 motion-safe:ease-out" />
              {percent > 0 && percent < 100 && (
                <path d={`M30 ${level} q12 -5 25 0 t25 0 t25 0 t25 0`} fill="none" stroke="#fed7aa" strokeWidth="2" opacity="0.8" />
              )}
            </g>
            {/* buzunarul din față */}
            <rect x="44" y="132" width="72" height="40" rx="12" fill="#102f52" />
            <rect x="72" y="128" width="16" height="10" rx="3" fill="#fb923c" />
            {/* clapa: ridicată cât e deschis, coborâtă cu cataramă când e plin */}
            {full ? (
              <g className="motion-safe:animate-bounce-in">
                <path d="M22 76 C22 52 42 46 80 46 C118 46 138 52 138 76 L138 92 C110 104 50 104 22 92 Z" fill="#2f5d93" />
                <rect x="70" y="92" width="20" height="18" rx="4" fill="#fb923c" />
                <path d="M74 101 l4 4 8 -9" fill="none" stroke="#0b223d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            ) : (
              <path d="M26 50 C30 22 130 22 134 50 L130 58 C110 40 50 40 30 58 Z" fill="#2f5d93" />
            )}
          </svg>
        </div>
        <p className="mt-2 text-center text-3xl font-extrabold text-navy-900" aria-hidden="true">
          {percent}<span className="text-lg">%</span>
        </p>
      </div>
    );
  },
);
