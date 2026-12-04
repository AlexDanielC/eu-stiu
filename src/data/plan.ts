import type { HomeSpotId, MeetingPointType, Relation } from '../types/plan';

/**
 * Conținutul fix al Planului de urgență (etapa 5b).
 * Lista trusei urmează „Rucsacul de urgență” de pe Fii Pregătit (DSU), grupat ca acolo;
 * datele de expirare și cantitățile le completează utilizatorul.
 */

/** Ghidul oficial pentru planul familiei: puncte de întâlnire, contact din alt oraș, copie în portofel. */
export const PLAN_SOURCE = {
  title: 'Elaborează și exersează un plan de urgență',
  url: 'https://fiipregatit.ro/pregateste-te/elaboreaza-si-exerseaza-un-plan-de-urgenta-3',
  publisher: 'Fii Pregătit — Departamentul pentru Situații de Urgență',
};

export const KIT_SOURCE = {
  title: 'Rucsacul de urgență',
  url: 'https://fiipregatit.ro/pregateste-te/rucsacul-de-urgenta-2',
  publisher: 'Fii Pregătit — Departamentul pentru Situații de Urgență',
};

export interface KitCatalogItem {
  id: string;
  name: string;
  icon: string;
  group: string;
  /** Sfat scurt din ghidul oficial. */
  hint?: string;
  /** Produs cu termen de valabilitate → i se cere data de expirare. */
  perishable?: boolean;
}

export const KIT_CATALOG: KitCatalogItem[] = [
  { id: 'apa', name: 'Apă', icon: '💧', group: 'Apă și alimente', perishable: true,
    hint: 'De preferat 4 l de persoană pe zi, pentru cel puțin 3 zile. Se înlocuiește la fiecare 6 luni.' },
  { id: 'tablete-apa', name: 'Tablete de purificare a apei', icon: '💊', group: 'Apă și alimente', perishable: true },
  { id: 'conserve', name: 'Conserve', icon: '🥫', group: 'Apă și alimente', perishable: true,
    hint: 'Alimente care nu au nevoie de frigider sau de gătit.' },
  { id: 'batoane', name: 'Batoane energizante și biscuiți', icon: '🍫', group: 'Apă și alimente', perishable: true },
  { id: 'acte', name: 'Copii după acte (buletin, card de sănătate)', icon: '🪪', group: 'Acte și bani' },
  { id: 'bani', name: 'Bani de rezervă, în bancnote mici', icon: '💵', group: 'Acte și bani' },
  { id: 'telefoane', name: 'Numere de telefon importante, pe hârtie', icon: '📇', group: 'Acte și bani' },
  { id: 'chei', name: 'Set de rezervă de chei (casă, mașină)', icon: '🔑', group: 'Acte și bani' },
  { id: 'harta', name: 'Hartă fizică a zonei', icon: '🗺️', group: 'Acte și bani' },
  { id: 'copie-plan', name: 'Copie a planului de urgență', icon: '📋', group: 'Acte și bani',
    hint: 'Poți printa cardul de portofel sau tot planul, de pe această pagină.' },
  { id: 'prim-ajutor', name: 'Trusă de prim ajutor', icon: '🩹', group: 'Sănătate și igienă', perishable: true },
  { id: 'medicamente', name: 'Medicamente personale și rețete', icon: '💊', group: 'Sănătate și igienă', perishable: true,
    hint: 'Scrie pe un bilet și numele medicului de familie.' },
  { id: 'igiena', name: 'Șervețele umede, dezinfectant, hârtie igienică', icon: '🧻', group: 'Sănătate și igienă' },
  { id: 'saci', name: 'Saci de gunoi', icon: '🗑️', group: 'Sănătate și igienă' },
  { id: 'haine', name: 'Haine și încălțăminte de schimb', icon: '👕', group: 'Haine și căldură' },
  { id: 'pelerina', name: 'Pelerină de ploaie sau geacă impermeabilă', icon: '🧥', group: 'Haine și căldură' },
  { id: 'patura', name: 'Sac de dormit sau pătură termică', icon: '🛌', group: 'Haine și căldură' },
  { id: 'radio', name: 'Radio cu baterii, dinam sau solar', icon: '📻', group: 'Unelte', perishable: true,
    hint: 'Bateriile se înlocuiesc anual.' },
  { id: 'baterii', name: 'Baterii de rezervă', icon: '🔋', group: 'Unelte', perishable: true },
  { id: 'powerbank', name: 'Baterie externă și cablu de încărcare', icon: '🔌', group: 'Unelte' },
  { id: 'lanterna', name: 'Lanternă', icon: '🔦', group: 'Unelte' },
  { id: 'fluier', name: 'Fluier', icon: '📯', group: 'Unelte' },
  { id: 'briceag', name: 'Briceag sau unealtă multifuncțională', icon: '🛠️', group: 'Unelte' },
  { id: 'masti', name: 'Măști de praf', icon: '😷', group: 'Unelte' },
  { id: 'manusi', name: 'Mănuși de lucru', icon: '🧤', group: 'Unelte' },
];

export const RELATIONS: { id: Relation; label: string; color: string }[] = [
  { id: 'familie', label: 'Familie', color: 'bg-accent-600' },
  { id: 'prieten', label: 'Prieten', color: 'bg-sky-700' },
  { id: 'vecin', label: 'Vecin', color: 'bg-emerald-700' },
  { id: 'medic', label: 'Medic', color: 'bg-rose-700' },
  { id: 'altul', label: 'Altcineva', color: 'bg-navy-600' },
];

/** Cele două locuri de întâlnire recomandate de Fii Pregătit (PLAN_SOURCE). */
export const MEETING_POINT_TYPES: { id: MeetingPointType; title: string; icon: string; hint: string; example: string }[] = [
  { id: 'langa-casa', title: 'În cartier', icon: '🏠',
    hint: 'Un loc aproape de casă, cunoscut de toată familia, unde vă reuniți după o urgență (ex. un incendiu). Stabiliți și cât așteptați acolo.',
    example: 'ex. Parcul din fața blocului, școala din cartier' },
  { id: 'in-afara-cartierului', title: 'Între casă, serviciu și școală', icon: '🧭',
    hint: 'Pentru când nu vă puteți întoarce acasă: un loc mai aproape de serviciu și de școală, la care poate ajunge fiecare.',
    example: 'ex. Biblioteca din centru, o intersecție importantă' },
];

export const HOME_SPOTS: { id: HomeSpotId; title: string; icon: string; question: string; example: string }[] = [
  { id: 'gaz', title: 'Robinetul de gaz', icon: '🔥', question: 'Unde se oprește gazul?', example: 'ex. Lângă contor, pe hol' },
  { id: 'electric', title: 'Tabloul electric', icon: '⚡', question: 'Unde e tabloul cu siguranțe?', example: 'ex. Lângă ușa de la intrare' },
  { id: 'apa', title: 'Robinetul de apă', icon: '🚰', question: 'Unde se oprește apa?', example: 'ex. Sub chiuveta din baie' },
  { id: 'stingator', title: 'Stingătorul', icon: '🧯', question: 'Unde e stingătorul?', example: 'ex. În bucătărie, lângă ușă' },
  { id: 'iesiri', title: 'Ieșirile', icon: '🚪', question: 'Pe unde ieșiți dacă ușa e blocată?', example: 'ex. Ușa principală; scara de incendiu' },
  { id: 'trusa', title: 'Rucsacul de urgență', icon: '🎒', question: 'Unde ține familia rucsacul?', example: 'ex. În dulapul de pe hol' },
];

/** „Expiră curând” = în cel mult atâtea zile (stabilit cu autorul). */
export const EXPIRY_SOON_DAYS = 30;
