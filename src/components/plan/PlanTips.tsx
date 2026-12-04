import type { PlanSection, PlanTip } from '../../services/planFeedback';

/** Sfaturile potrivite planului, fiecare cu un buton care duce direct la secțiunea respectivă. */
export function PlanTips({ tips, onGo, tone = 'light' }: { tips: PlanTip[]; onGo: (section: PlanSection) => void; tone?: 'light' | 'dark' }) {
  if (tips.length === 0) return null;
  const dark = tone === 'dark';
  return (
    <ul className="space-y-2 text-left" aria-label="Ce poți face acum">
      {tips.map((tip, index) => (
        <li key={tip.text} style={{ animationDelay: `${index * 120}ms` }}
          className={`flex items-center gap-3 rounded-2xl p-3 motion-safe:animate-rise ${dark ? 'bg-white/10' : 'border border-navy-100 bg-white shadow-sm'}`}>
          <span className="text-2xl" aria-hidden="true">{tip.icon}</span>
          <span className={`min-w-0 flex-1 text-sm ${dark ? 'text-navy-50' : 'text-navy-800'}`}>{tip.text}</span>
          <button type="button" onClick={() => onGo(tip.section)}
            className={`shrink-0 rounded-xl px-3 py-1.5 text-sm font-semibold ${dark ? 'bg-accent-500 text-navy-950 hover:bg-accent-400' : 'bg-accent-700 text-white hover:bg-accent-600'}`}>
            Completează →
          </button>
        </li>
      ))}
    </ul>
  );
}
