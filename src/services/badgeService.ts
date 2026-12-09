import type { Achievement, Category } from '../types';
import { MEETING_POINT_TYPES } from '../data/plan';
import { AchievementRepository } from '../repositories/AchievementRepository';
import { LessonRepository } from '../repositories/LessonRepository';
import { cache, GUEST_ID } from '../repositories/userData';
import { expiryAlerts } from './planService';
import { planStore } from './planStore';
import { byCategory, readiness, takeSnapshot, type ProgressSnapshot } from './readinessService';

/**
 * Insignele (etapa 6). Cele mai multe se calculează din date (progres, rezultate, runde, Plan);
 * două sunt „de moment” și se acordă direct, când se întâmplă: „Nu renunț” și „Evacuare reușită”.
 * Insignele de categorie vin din datele categoriei (câmpul `badge`, cu nume ales de mână, ex. „Stăpân pe foc”):
 * o categorie adăugată din editor are insignă doar dacă i se dă un nume în editor (etapa 7).
 * Se câștigă rezolvând toate scenariile și terminând toate lecțiile categoriei.
 * Odată câștigată, o insignă se salvează (cont: tabelul achievements; fără cont: browserul) și nu se mai pierde.
 */

export interface BadgeProgress {
  current: number;
  target: number;
}

export interface BadgeDefinition {
  id: string;
  icon: string;
  title: string;
  /** Cum se câștigă. */
  how: string;
  /** Progresul spre insignă; lipsește la insignele „de moment”. */
  progress?: (s: ProgressSnapshot) => BadgeProgress;
  /** Insignă-surpriză: cât e blocată, nu i se arată condiția. */
  secret?: boolean;
}

const yes = (done: boolean): BadgeProgress => ({ current: done ? 1 : 0, target: 1 });
const FAST_SEC = 5;
const PERFECT_ROUND_MIN = 3;
const READY_SCORE = 80;

/** Condiția insignei unei categorii (aceeași pentru toate categoriile, și pentru cele din editor). */
export const categoryBadgeHow = (categoryTitle: string) =>
  `Rezolvă toate scenariile și termină toate lecțiile din „${categoryTitle}”.`;

function categoryBadge(category: Category & { badge: NonNullable<Category['badge']> }): BadgeDefinition {
  return {
    id: category.badge.id,
    icon: category.badge.icon,
    title: category.badge.title,
    how: categoryBadgeHow(category.title),
    progress: (s) => {
      const item = byCategory(s).find((entry) => entry.category.id === category.id);
      if (!item) return { current: 0, target: 0 }; // fără conținut: nu se poate câștiga
      return { current: item.solved + item.lessonsDone, target: item.scenarios.length + item.lessons.length };
    },
  };
}

/** Insignele fixe; cele de categorie se adaugă după „Nu renunț” (vezi allBadges). */
const BADGES: BadgeDefinition[] = [
  {
    id: 'primul-pas', icon: '🎯', title: 'Primul pas', how: 'Rezolvă corect primul scenariu.',
    progress: (s) => yes([...s.results.values()].some((result) => result.bestCorrect)),
  },
  {
    id: 'cititor-atent', icon: '📘', title: 'Cititor atent', how: 'Termină prima lecție.',
    progress: (s) => yes([...s.progress.values()].some((item) => item.completed)),
  },
  {
    id: 'fara-greseala', icon: '✅', title: 'Fără greșeală', how: `Termină o rundă (de minimum ${PERFECT_ROUND_MIN} scenarii) cu toate răspunsurile corecte.`,
    progress: (s) => yes(s.rounds.some((round) => round.total >= PERFECT_ROUND_MIN && round.correct === round.total)),
  },
  {
    id: 'reactie-rapida', icon: '⚡', title: 'Reacție rapidă', how: `Răspunde corect la un scenariu în mai puțin de ${FAST_SEC} secunde.`,
    progress: (s) => yes([...s.results.values()].some((result) => result.bestCorrect && result.bestTimeSec !== null && result.bestTimeSec < FAST_SEC)),
  },
  { id: 'nu-renunt', icon: '🔁', title: 'Nu renunț', how: 'Reia un scenariu pe care l-ai greșit și rezolvă-l corect.' },
  {
    id: 'contacte-gata', icon: '📞', title: 'Contacte gata', how: 'Adaugă cel puțin 2 contacte în Planul de urgență.',
    progress: (s) => ({ current: Math.min(s.plan?.contacts.length ?? 0, 2), target: 2 }),
  },
  {
    id: 'stiu-unde-ne-intalnim', icon: '📍', title: 'Știu unde ne întâlnim', how: 'Stabilește toate punctele de întâlnire din Plan.',
    progress: (s) => ({
      current: MEETING_POINT_TYPES.filter((type) => s.plan?.meetingPoints.some((point) => point.type === type.id)).length,
      target: MEETING_POINT_TYPES.length,
    }),
  },
  {
    id: 'rucsac-pregatit', icon: '🎒', title: 'Rucsac pregătit', how: 'Bifează tot rucsacul de urgență, fără produse expirate.',
    progress: (s) => {
      const items = s.plan?.kitItems ?? [];
      const checked = items.filter((item) => item.checked).length;
      const ok = items.length > 0 && checked === items.length && expiryAlerts(s.plan).expired.length === 0;
      return ok ? { current: 1, target: 1 } : { current: Math.min(checked, Math.max(items.length - 1, 0)), target: Math.max(items.length, 1) };
    },
  },
  {
    id: 'pregatit', icon: '🏆', title: 'Pregătit', how: `Ajunge la un scor de pregătire de cel puțin ${READY_SCORE}%.`,
    progress: (s) => ({ current: Math.min(readiness(s).total, READY_SCORE), target: READY_SCORE }),
  },
  { id: 'evacuare-reusita', icon: '🛟', title: 'Evacuare reușită', how: 'Găsește ieșirea corectă de pe pagina „evacuată”.', secret: true },
];

/**
 * Toate insignele: cele fixe + insignele categoriilor care au insignă denumită ȘI conținut (sau pe care utilizatorul
 * a câștigat-o deja). Se citesc din conținutul curent, deci o categorie adăugată din editor intră singură în calcul.
 */
function allBadges(s: ProgressSnapshot | null, owned: Set<string> = new Set()): BadgeDefinition[] {
  const withContent = s ? new Set(byCategory(s).map((item) => item.category.id)) : null;
  const categories = LessonRepository.getCategories()
    .filter((category): category is Category & { badge: NonNullable<Category['badge']> } => Boolean(category.badge?.id && category.badge.title))
    .filter((category) => !withContent || withContent.has(category.id) || owned.has(category.badge.id))
    .map(categoryBadge);
  const split = BADGES.findIndex((badge) => badge.id === 'nu-renunt') + 1;
  return [...BADGES.slice(0, split), ...categories, ...BADGES.slice(split)];
}

/** Id-urile insignelor fixe: o insignă de categorie (din editor) nu le poate folosi. */
export const STATIC_BADGE_IDS: readonly string[] = BADGES.map((badge) => badge.id);

export const badgeById = (id: string) => allBadges(null).find((badge) => badge.id === id);

// ——— Anunțul insignelor noi (BadgeToast, în Layout) ———

const listeners = new Set<(badges: BadgeDefinition[]) => void>();

function announce(ids: string[]): void {
  const badges = ids.flatMap((id) => badgeById(id) ?? []);
  if (badges.length) listeners.forEach((listener) => listener(badges));
}

function store(userId: string, ids: string[]): string[] {
  const owned = new Set(AchievementRepository.getByUser(userId).map((item) => item.badgeId));
  const fresh = ids.filter((id) => !owned.has(id) && badgeById(id));
  const now = new Date().toISOString();
  fresh.forEach((badgeId) => AchievementRepository.add({ userId, badgeId, earnedAt: now }));
  return fresh;
}

export interface BadgeState {
  badge: BadgeDefinition;
  earned: Achievement | undefined;
  progress: BadgeProgress | undefined;
}

export const badgeService = {
  subscribe(listener: (badges: BadgeDefinition[]) => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  /** Acordă o insignă „de moment” (ex. „Nu renunț”), dacă nu e deja câștigată. */
  award(userId: string, badgeId: string): void {
    if (userId !== GUEST_ID && (cache.loadFailed || cache.userId !== userId)) return;
    announce(store(userId, [badgeId]));
  },

  /** Verifică insignele calculate și le salvează pe cele câștigate acum. Întoarce câte s-au câștigat. */
  check(userId: string): number {
    // Datele contului nu s-au încărcat: nu acordăm (și nu anunțăm din nou) insigne pe baza unor date lipsă.
    if (userId !== GUEST_ID && (cache.loadFailed || cache.userId !== userId)) return 0;
    const snapshot = takeSnapshot(userId, planStore.get().plan);
    const earned = allBadges(snapshot).filter((badge) => {
      const p = badge.progress?.(snapshot);
      return p !== undefined && p.target > 0 && p.current >= p.target;
    }).map((badge) => badge.id);
    const fresh = store(userId, earned);
    announce(fresh);
    return fresh.length;
  },

  /** Toate insignele, cu starea fiecăreia; cele câștigate primele, cele mai noi sus. */
  list(userId: string, snapshot: ProgressSnapshot): BadgeState[] {
    const owned = new Map(AchievementRepository.getByUser(userId).map((item) => [item.badgeId, item]));
    return allBadges(snapshot, new Set(owned.keys()))
      .map((badge) => ({ badge, earned: owned.get(badge.id), progress: badge.progress?.(snapshot) }));
  },

  earned(userId: string): Achievement[] {
    return AchievementRepository.getByUser(userId)
      .filter((item) => badgeById(item.badgeId))
      .sort((a, b) => b.earnedAt.localeCompare(a.earnedAt));
  },
};
