import { useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import { HOME_SPOTS, PLAN_SOURCE } from '../../data/plan';
import { planStore } from '../../services/planStore';
import type { HomeSpotId, Plan } from '../../types/plan';

/** Pozițiile locurilor pe ilustrația casei (în unitățile viewBox-ului 0 0 320 240). */
const SPOT_POSITIONS: Record<HomeSpotId, { x: number; y: number }> = {
  gaz: { x: 238, y: 186 },
  electric: { x: 92, y: 118 },
  apa: { x: 186, y: 192 },
  stingator: { x: 272, y: 128 },
  iesiri: { x: 150, y: 196 },
  trusa: { x: 60, y: 192 },
};

/** Casa ilustrată: fiecare loc completat se „aprinde”. */
function HouseIllustration({ home, onSpot }: { home: Plan['home']; onSpot: (id: HomeSpotId) => void }) {
  const glowId = useId().replace(/:/g, '');
  const filled = HOME_SPOTS.filter((s) => home[s.id]?.trim()).length;
  const lit = filled === HOME_SPOTS.length;

  return (
    <div className="relative">
      <svg viewBox="0 0 320 240" className="w-full" role="img" aria-label={`Casa ta: ${filled} din ${HOME_SPOTS.length} locuri știute`}>
        <defs>
          <radialGradient id={glowId}>
            <stop offset="0" stopColor="#fde68a" stopOpacity="0.95" />
            <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* cerul și pământul */}
        <rect x="0" y="0" width="320" height="240" rx="24" fill={lit ? '#173c66' : '#0b223d'} className="motion-safe:transition-colors motion-safe:duration-700" />
        <circle cx="272" cy="40" r="16" fill="#fde68a" opacity="0.85" />
        <rect x="0" y="214" width="320" height="26" fill="#102f52" />
        {/* acoperișul */}
        <path d="M20 96 L160 24 L300 96 Z" fill="#c2410c" />
        <path d="M20 96 L160 24 L300 96" fill="none" stroke="#ea580c" strokeWidth="6" strokeLinejoin="round" />
        {/* zidurile, cu două etaje */}
        <rect x="36" y="92" width="248" height="122" fill={lit ? '#eef3f9' : '#d6e2f0'} className="motion-safe:transition-colors motion-safe:duration-700" />
        <line x1="36" y1="152" x2="284" y2="152" stroke="#aec4e0" strokeWidth="3" />
        {/* ferestre (se luminează când toată casa e „știută”) */}
        {[[60, 108], [204, 108], [118, 108]].map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="40" height="30" rx="4" fill={lit ? '#fde68a' : '#7c9fc9'} className="motion-safe:transition-colors motion-safe:duration-700" />
        ))}
        {/* ușa */}
        <rect x="134" y="166" width="36" height="48" rx="4" fill="#173c66" />
        <circle cx="162" cy="192" r="2.5" fill="#fb923c" />
        {/* locurile importante */}
        {HOME_SPOTS.map((spot) => {
          const { x, y } = SPOT_POSITIONS[spot.id];
          const on = Boolean(home[spot.id]?.trim());
          return (
            <g key={spot.id} aria-hidden="true" onClick={() => onSpot(spot.id)} className="cursor-pointer">
              {on && <circle cx={x} cy={y} r="24" fill={`url(#${glowId})`} className="origin-center motion-safe:animate-glow" style={{ transformBox: 'fill-box' }} />}
              <circle cx={x} cy={y} r="15" fill={on ? '#fff7ed' : '#ffffff'} stroke={on ? '#f97316' : '#aec4e0'} strokeWidth={on ? 3 : 2} strokeDasharray={on ? undefined : '4 3'} />
              <text x={x} y={y + 6} textAnchor="middle" fontSize="16" opacity={on ? 1 : 0.45}>{spot.icon}</text>
            </g>
          );
        })}
      </svg>
      <p className="mt-2 text-center text-sm font-semibold text-navy-800" aria-hidden="true">
        {lit ? '💡 Știi tot ce contează în casa ta!' : `${filled} din ${HOME_SPOTS.length} locuri știute`}
      </p>
    </div>
  );
}

/** „Casa mea”: unde sunt robinetele, tabloul electric, stingătorul, ieșirile și rucsacul. */
export function HomeEditor({ home }: { home: Plan['home'] }) {
  const inputs = useRef<Partial<Record<HomeSpotId, HTMLInputElement | null>>>({});
  const change = (id: HomeSpotId, value: string) => planStore.update((plan) => ({ ...plan, home: { ...plan.home, [id]: value.slice(0, 200) } }));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_1fr]">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <HouseIllustration home={home} onSpot={(id) => inputs.current[id]?.focus()} />
      </div>
      <div className="space-y-3">
        <p className="text-sm text-navy-700">
          Toți adulții și copiii mai mari din casă ar trebui să știe cum se opresc utilitățile și pe unde se iese din fiecare cameră
          (<a href={PLAN_SOURCE.url} target="_blank" rel="noreferrer" className="font-semibold text-accent-700 hover:underline">Fii Pregătit</a>).
          Notează unde sunt; fiecare loc completat se aprinde pe casă.
        </p>
        <ul className="space-y-2">
          {HOME_SPOTS.map((spot) => {
            const on = Boolean(home[spot.id]?.trim());
            return (
              <li key={spot.id} className={`flex items-center gap-3 rounded-2xl border p-3 transition-colors ${on ? 'border-amber-200 bg-amber-50/70' : 'border-navy-100 bg-white'}`}>
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-xl ${on ? 'bg-amber-100' : 'bg-navy-50 grayscale-[50%]'}`} aria-hidden="true">{spot.icon}</span>
                <label className="block min-w-0 flex-1 text-sm font-semibold text-navy-900">
                  {spot.title} <span className="font-normal text-navy-500">· {spot.question}</span>
                  <input ref={(el) => { inputs.current[spot.id] = el; }} value={home[spot.id] ?? ''} placeholder={spot.example} maxLength={200}
                    onChange={(e) => change(spot.id, e.target.value)}
                    className="mt-1 w-full rounded-xl border border-navy-200 bg-white px-3 py-2 font-normal outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-100" />
                </label>
              </li>
            );
          })}
        </ul>
        <p className="text-sm text-navy-700">
          Exersează: <Link to="/categorii/incendii-si-casa" className="font-semibold text-accent-700 hover:underline">🔥 Incendii și casă</Link>
          {' · '}
          <Link to="/categorii/cutremur" className="font-semibold text-accent-700 hover:underline">🏚️ Cutremur</Link>
        </p>
      </div>
    </div>
  );
}
