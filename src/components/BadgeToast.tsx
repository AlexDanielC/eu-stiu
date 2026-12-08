import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLearner } from '../hooks/useLearner';
import { usePlan } from '../hooks/usePlan';
import { badgeService, type BadgeDefinition } from '../services/badgeService';
import { Confetti } from './Confetti';

const VISIBLE_MS = 6000;

/**
 * Anunțul „Insignă nouă!” (etapa 6), oriunde pe site: apare sus, sub meniu, cu confetti, și dispare singur.
 * (Nu jos: acolo ar acoperi variantele de răspuns din simulator.)
 * Tot aici se verifică insignele legate de Plan și de scor, la fiecare schimbare de pagină, de cont sau de Plan.
 */
export function BadgeToast() {
  const { learnerId } = useLearner();
  const { plan, unavailable } = usePlan();
  const { pathname } = useLocation();
  const [shown, setShown] = useState<{ badges: BadgeDefinition[]; key: number } | null>(null);

  useEffect(() => badgeService.subscribe((badges) => setShown({ badges, key: Date.now() })), []);

  useEffect(() => {
    if (!unavailable) badgeService.check(learnerId);
  }, [learnerId, plan, unavailable, pathname]);

  useEffect(() => {
    if (!shown) return undefined;
    const timer = window.setTimeout(() => setShown(null), VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [shown]);

  if (!shown) return null;
  const [first] = shown.badges;
  const many = shown.badges.length > 1;

  return (
    <>
      <Confetti key={shown.key} />
      <div role="status" aria-live="polite"
        className="fixed inset-x-3 top-20 z-50 mx-auto max-w-md rounded-3xl bg-navy-900 p-4 text-white shadow-2xl ring-2 ring-accent-500 motion-safe:animate-bounce-in sm:inset-x-auto sm:right-6">
        <div className="flex items-center gap-4">
          <span aria-hidden="true" className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent-400 to-accent-600 text-3xl shadow-lg motion-safe:animate-pulse-ring">
            {first?.icon}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wide text-accent-400">{many ? `${shown.badges.length} insigne noi!` : 'Insignă nouă!'}</p>
            <p className="font-bold leading-snug">{many ? shown.badges.map((badge) => badge.title).join(' · ') : first?.title}</p>
            <Link to="/progres#insigne" onClick={() => setShown(null)} className="mt-1 inline-block text-sm font-semibold text-accent-400 underline-offset-2 hover:underline">
              Vezi insignele →
            </Link>
          </div>
          <button type="button" onClick={() => setShown(null)} aria-label="Închide anunțul"
            className="self-start rounded-lg p-1 text-navy-200 hover:bg-navy-800 hover:text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
