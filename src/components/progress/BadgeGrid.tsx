import type { ReactNode } from 'react';
import type { BadgeState } from '../../services/badgeService';
import { formatDate } from '../../utils/format';

/** Cât mai ai până la insignă, pe înțelesul oricui. */
function remaining(state: BadgeState): string | null {
  const p = state.progress;
  if (!p || p.target <= 1) return null;
  const left = p.target - p.current;
  if (state.badge.id === 'pregatit') return `mai ai ${left} puncte de scor`;
  return left === 1 ? 'mai ai 1 pas' : `mai ai ${left} pași`;
}

/** O insignă câștigată, „strălucitoare” (folosită și de previzualizarea din editor). */
export function BadgeMedal({ icon, title, how, delayMs = 0, children }: {
  icon: string; title: string; how: string; delayMs?: number; children: ReactNode;
}) {
  return (
    <div className="relative flex w-full flex-col items-center overflow-hidden rounded-3xl border border-accent-100 bg-gradient-to-b from-accent-50 to-white p-4 text-center shadow-sm motion-safe:animate-bounce-in"
      style={{ animationDelay: `${delayMs}ms` }}>
      <span aria-hidden="true" className="pointer-events-none absolute -top-6 h-24 w-24 rounded-full bg-accent-400/30 blur-2xl motion-safe:animate-glow" />
      <span aria-hidden="true"
        className="relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-accent-400 to-accent-600 text-3xl shadow-md ring-4 ring-white">
        {icon}
      </span>
      <span className="relative mt-3 font-bold leading-tight text-navy-900">{title}</span>
      <span className="relative mt-1 text-xs text-navy-700">{how}</span>
      <span className="relative mt-2 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">{children}</span>
    </div>
  );
}

/** O insignă încă blocată (gri). */
export function LockedBadge({ icon, title, how, children }: { icon: string; title: string; how: string; children?: ReactNode }) {
  return (
    <div className="flex w-full flex-col items-center rounded-3xl border border-dashed border-navy-200 bg-white p-4 text-center">
      <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-50 text-3xl opacity-60 grayscale">{icon}</span>
      <span className="mt-3 font-bold leading-tight text-navy-700">{title}</span>
      <span className="mt-1 text-xs text-navy-700">{how}</span>
      {children}
    </div>
  );
}

/**
 * Insignele (etapa 6): cele câștigate „strălucesc” (cu data), cele blocate sunt gri, cu progresul spre ele.
 * Insignele-surpriză nu-și arată condiția cât sunt blocate.
 */
export function BadgeGrid({ states }: { states: BadgeState[] }) {
  const earned = states.filter((state) => state.earned).sort((a, b) => (b.earned?.earnedAt ?? '').localeCompare(a.earned?.earnedAt ?? ''));
  const locked = states.filter((state) => !state.earned);

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {earned.map((state, index) => (
        <li key={state.badge.id} data-testid="insigna-castigata" className="flex">
          <BadgeMedal icon={state.badge.icon} title={state.badge.title} how={state.badge.how} delayMs={Math.min(index, 10) * 70}>
            ✓ {state.earned ? formatDate(state.earned.earnedAt) : ''}
          </BadgeMedal>
        </li>
      ))}
      {locked.map((state) => {
        const p = state.progress;
        const left = remaining(state);
        const ratio = p && p.target > 0 ? Math.min(p.current / p.target, 1) : 0;
        return (
          <li key={state.badge.id} data-testid="insigna-blocata"
            className="flex flex-col items-center rounded-3xl border border-dashed border-navy-200 bg-white p-4 text-center">
            <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-50 text-3xl opacity-60 grayscale">
              {state.badge.secret ? '❔' : state.badge.icon}
            </span>
            <span className="mt-3 font-bold leading-tight text-navy-700">
              {state.badge.secret ? 'Insignă-surpriză' : state.badge.title}
              <span className="sr-only"> (blocată)</span>
            </span>
            <span className="mt-1 text-xs text-navy-700">{state.badge.secret ? 'O găsești doar dacă te rătăcești pe site…' : state.badge.how}</span>
            {p && p.target > 1 && (
              <span className="mt-3 w-full">
                <span className="block h-1.5 overflow-hidden rounded-full bg-navy-100" aria-hidden="true">
                  <span className="block h-full rounded-full bg-accent-500 transition-[width] duration-700" style={{ width: `${ratio * 100}%` }} />
                </span>
                {left && <span className="mt-1 block text-xs font-semibold text-accent-700">{left}</span>}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
