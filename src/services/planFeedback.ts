import { HOME_SPOTS, KIT_CATALOG, MEETING_POINT_TYPES } from '../data/plan';
import type { Plan } from '../types/plan';
import { expiryAlerts, planProgress } from './planService';

/**
 * „Citește” planul și alege mesajul și sfaturile potrivite (finalul ghidului și antetul panoului):
 * nu laudă un plan gol, spune ce lipsește și ce contează cel mai mult, în ordinea importanței.
 */

export type PlanSection = 'contacts' | 'points' | 'kit' | 'home';
export type FeedbackLevel = 'empty' | 'started' | 'half' | 'almost' | 'complete';

export interface PlanTip {
  section: PlanSection;
  icon: string;
  text: string;
}

export interface PlanFeedback {
  level: FeedbackLevel;
  emoji: string;
  title: string;
  text: string;
  /** Cel mult 3 sfaturi, cele mai importante primele. */
  tips: PlanTip[];
  /** Confetti doar când chiar merită. */
  celebrate: boolean;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : n % 100 >= 1 && n % 100 <= 19 ? many : `de ${many}`}`;

function tipsFor(plan: Plan): PlanTip[] {
  const tips: PlanTip[] = [];
  const { expired } = expiryAlerts(plan);
  const checked = plan.kitItems.filter((i) => i.checked);
  const missingKit = plan.kitItems.length - checked.length;
  const homeMissing = HOME_SPOTS.filter((s) => !plan.home[s.id]?.trim());
  const hasPoint = (type: string) => plan.meetingPoints.some((p) => p.type === type);
  const [nearby, further] = MEETING_POINT_TYPES;
  const undated = checked.filter((i) => !i.expiresAt && KIT_CATALOG.find((c) => c.id === i.catalogId)?.perishable);

  if (expired.length) {
    tips.push({ section: 'kit', icon: '⛔', text: `Ai ${plural(expired.length, 'produs expirat', 'produse expirate')} în rucsac. Înlocuiește-le, apoi actualizează data.` });
  }
  if (plan.contacts.length === 0) {
    tips.push({ section: 'contacts', icon: '📞', text: 'Adaugă măcar o persoană pe care o suni prima dată. E cel mai rapid pas: durează un minut.' });
  } else if (plan.contacts.length === 1) {
    tips.push({ section: 'contacts', icon: '📞', text: 'Adaugă și o persoană care locuiește în alt oraș: după o urgență, toată familia o poate suna ca să afle unde sunteți.' });
  }
  if (nearby && !hasPoint(nearby.id)) {
    tips.push({ section: 'points', icon: '📍', text: 'Alegeți un loc de întâlnire în cartier: dacă vă despărțiți, știți unde să vă căutați.' });
  } else if (further && !hasPoint(further.id)) {
    tips.push({ section: 'points', icon: '🧭', text: 'Alegeți și al doilea loc, între casă, serviciu și școală, pentru când nu vă puteți întoarce acasă.' });
  }
  if (homeMissing.length === HOME_SPOTS.length) {
    tips.push({ section: 'home', icon: '🏠', text: 'Află unde se opresc gazul, apa și curentul. La un incendiu sau după un cutremur contează fiecare secundă.' });
  }
  if (checked.length === 0) {
    tips.push({ section: 'kit', icon: '🎒', text: 'Bifează din lista rucsacului ce ai deja prin casă: probabil mai mult decât crezi (lanternă, baterii, acte).' });
  } else if (missingKit > 0) {
    tips.push({ section: 'kit', icon: '🎒', text: `Mai ai ${plural(missingKit, 'produs', 'produse')} de pus în rucsac. Începe cu apa, lanterna și copiile după acte.` });
  }
  if (homeMissing.length > 0 && homeMissing.length < HOME_SPOTS.length) {
    tips.push({ section: 'home', icon: '🏠', text: `Mai ai de aflat: ${homeMissing.map((s) => s.title.toLowerCase()).join(', ')}.` });
  }
  if (undated.length) {
    tips.push({ section: 'kit', icon: '📅', text: `Pune data de expirare la ${plural(undated.length, 'produs', 'produse')} din rucsac, ca să-ți amintim din timp.` });
  }
  return tips.slice(0, 3);
}

export function planFeedback(plan: Plan): PlanFeedback {
  const { total } = planProgress(plan);
  const tips = tipsFor(plan);
  const hasExpired = expiryAlerts(plan).expired.length > 0;

  if (total === 0) {
    return { level: 'empty', emoji: '📝', celebrate: false, tips,
      title: 'Planul tău e încă gol',
      text: 'Nicio grijă: ai făcut deja primul pas, ai deschis planul. Începe cu ceva simplu, iar restul vine de la sine.' };
  }
  if (total < 35) {
    return { level: 'started', emoji: '🌱', celebrate: false, tips,
      title: `Ai început: planul e gata în proporție de ${total}%`,
      text: 'Un plan început e mai bun decât niciunul. Uite ce contează cel mai mult acum:' };
  }
  if (total < 70) {
    return { level: 'half', emoji: '💪', celebrate: false, tips,
      title: `Ești la jumătatea drumului: ${total}%`,
      text: 'Ai pus bazele. Încă puțin și familia ta știe exact ce are de făcut:' };
  }
  if (total < 100) {
    return { level: 'almost', emoji: '🚀', celebrate: !hasExpired, tips,
      title: `Aproape gata: ${total}%`,
      text: 'Planul tău e deja util într-o urgență. Mai ai doar câteva detalii:' };
  }
  return { level: 'complete', emoji: '🎉', celebrate: !hasExpired, tips,
    title: hasExpired ? 'Planul e complet, dar rucsacul are nevoie de atenție' : 'Bravo! Planul tău e complet',
    text: hasExpired
      ? 'Ai tot ce trebuie, doar că unele produse au expirat:'
      : 'Ține cardul de portofel la îndemână, verifică rucsacul o dată pe an și exersați planul împreună de două ori pe an.' };
}
