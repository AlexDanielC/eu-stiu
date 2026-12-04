import { HOME_SPOTS, MEETING_POINT_TYPES, RELATIONS } from '../../data/plan';
import { planProgress } from '../../services/planService';
import type { Plan } from '../../types/plan';
import { LogoMark } from '../Logo';
import { sortedContacts } from './ContactsEditor';

/**
 * „Cartea de plan”: rezumatul care se construiește pe ecran în timpul ghidului.
 * Fiecare informație nouă apare animat (cheia elementului se schimbă cu conținutul).
 */
export function PlanBook({ plan, highlight }: { plan: Plan; highlight?: 'contacts' | 'points' | 'kit' | 'home' }) {
  const progress = planProgress(plan);
  const contacts = sortedContacts(plan.contacts).slice(0, 4);
  const checked = plan.kitItems.filter((i) => i.checked).length;
  const ring = (part: typeof highlight) => (highlight === part ? 'ring-2 ring-accent-400 ring-offset-2 ring-offset-navy-900' : '');

  return (
    <article aria-label="Planul tău, pe scurt" className="relative overflow-hidden rounded-3xl bg-navy-900 p-5 text-white shadow-xl">
      <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-accent-500/20 blur-2xl" />
      <header className="flex items-center gap-3">
        <LogoMark className="h-10 w-10" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-accent-400">Planul de urgență</p>
          <p className="truncate font-bold">al familiei mele</p>
        </div>
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-sm font-bold" aria-label={`Completat ${progress.total}%`}>{progress.total}%</span>
      </header>

      <div className="mt-4 space-y-3 text-sm">
        <section className={`rounded-2xl bg-white/5 p-3 transition ${ring('contacts')}`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-navy-200">📞 Contacte</p>
          <ul className="mt-1 space-y-1">
            <li className="flex justify-between gap-2"><span className="font-semibold text-accent-400">Urgențe</span><span className="font-bold">112</span></li>
            {contacts.map((c) => (
              <li key={`${c.id}-${c.name}-${c.phone}`} className="flex justify-between gap-2 motion-safe:animate-bounce-in">
                <span className="truncate">{c.isPrimary ? '⭐ ' : ''}{c.name || RELATIONS.find((r) => r.id === c.relation)?.label}</span>
                <span className="shrink-0 tabular-nums">{c.phone}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className={`rounded-2xl bg-white/5 p-3 transition ${ring('points')}`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-navy-200">📍 Ne întâlnim la</p>
          <ul className="mt-1 space-y-1">
            {MEETING_POINT_TYPES.map((type) => {
              const point = plan.meetingPoints.find((p) => p.type === type.id);
              return (
                <li key={`${type.id}-${point?.label ?? ''}`} className={point ? 'motion-safe:animate-bounce-in' : 'text-navy-300'}>
                  {type.icon} {point ? <><strong>{point.label}</strong>{point.locality && <span className="text-navy-200"> · {point.locality}</span>}</> : `${type.title}: de ales`}
                </li>
              );
            })}
          </ul>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <section className={`rounded-2xl bg-white/5 p-3 transition ${ring('kit')}`}>
            <p className="text-xs font-semibold uppercase tracking-wide text-navy-200">🎒 Rucsac</p>
            <p key={checked} className="mt-1 font-bold motion-safe:animate-pop">{checked}/{plan.kitItems.length}</p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-accent-500 motion-safe:transition-[width] motion-safe:duration-700" style={{ width: `${progress.kit}%` }} />
            </div>
          </section>
          <section className={`rounded-2xl bg-white/5 p-3 transition ${ring('home')}`}>
            <p className="text-xs font-semibold uppercase tracking-wide text-navy-200">🏠 Casa mea</p>
            <p className="mt-1 text-lg leading-none" aria-label={`${HOME_SPOTS.filter((s) => plan.home[s.id]?.trim()).length} din ${HOME_SPOTS.length} locuri`}>
              {HOME_SPOTS.map((s) => (
                <span key={s.id} className={plan.home[s.id]?.trim() ? '' : 'opacity-25 grayscale'} aria-hidden="true">{s.icon}</span>
              ))}
            </p>
          </section>
        </div>
      </div>
    </article>
  );
}
