import { EXPIRY_SOON_DAYS, HOME_SPOTS, KIT_CATALOG, MEETING_POINT_TYPES, RELATIONS } from '../data/plan';
import type { HomeSpotId, KitItem, MeetingPoint, Plan, PlanContact, Relation } from '../types/plan';
import { generateId } from '../utils/crypto';

/** Logica Planului de urgență: forma datelor, progresul pe secțiuni, expirările. Fără acces la stocare. */

export function createEmptyPlan(): Plan {
  return {
    contacts: [],
    meetingPoints: [],
    kitItems: KIT_CATALOG.map((item) => ({ id: generateId(), name: item.name, icon: item.icon, quantity: '', checked: false, catalogId: item.id })),
    home: {},
    notes: '',
    wizardDone: false,
    updatedAt: new Date().toISOString(),
  };
}

// ——— Verificarea datelor salvate (pot veni dintr-o versiune mai veche sau pot fi incomplete) ———

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const text = (value: unknown, max = 200): string => (typeof value === 'string' ? value.slice(0, max) : '');
const coordinate = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const RELATION_IDS = new Set<string>(RELATIONS.map((r) => r.id));
const HOME_IDS = new Set<string>(HOME_SPOTS.map((s) => s.id));
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function readContact(raw: unknown): PlanContact | null {
  if (!isObject(raw) || !text(raw.phone)) return null;
  return {
    id: text(raw.id) || generateId(),
    name: text(raw.name, 80),
    relation: RELATION_IDS.has(text(raw.relation)) ? (raw.relation as Relation) : 'altul',
    phone: text(raw.phone, 30),
    isPrimary: raw.isPrimary === true,
  };
}

function readMeetingPoint(raw: unknown): MeetingPoint | null {
  if (!isObject(raw)) return null;
  const type = MEETING_POINT_TYPES.find((t) => t.id === raw.type)?.id;
  if (!type) return null;
  return {
    id: text(raw.id) || generateId(), type, label: text(raw.label, 120), county: text(raw.county, 60),
    locality: text(raw.locality, 80), address: text(raw.address, 200), lat: coordinate(raw.lat), lng: coordinate(raw.lng),
  };
}

function readKitItem(raw: unknown): KitItem | null {
  if (!isObject(raw) || !text(raw.name)) return null;
  const expiresAt = text(raw.expiresAt);
  return {
    id: text(raw.id) || generateId(), name: text(raw.name, 80), icon: text(raw.icon, 8) || '📦', quantity: text(raw.quantity, 40),
    checked: raw.checked === true, ...(DATE_RE.test(expiresAt) ? { expiresAt } : {}),
    ...(text(raw.catalogId) ? { catalogId: text(raw.catalogId) } : {}),
  };
}

const list = <T>(value: unknown, read: (raw: unknown) => T | null): T[] =>
  (Array.isArray(value) ? value.map(read).filter((item): item is T => item !== null) : []);

/** Un plan salvat → forma curentă; null dacă nu e un plan. */
export function normalizePlan(raw: unknown): Plan | null {
  if (!isObject(raw)) return null;
  const contacts = list(raw.contacts, readContact);
  // cel mult un contact principal
  let primarySeen = false;
  contacts.forEach((contact) => { if (contact.isPrimary) { if (primarySeen) contact.isPrimary = false; primarySeen = true; } });
  const home: Partial<Record<HomeSpotId, string>> = {};
  if (isObject(raw.home)) {
    Object.entries(raw.home).forEach(([key, value]) => { if (HOME_IDS.has(key) && text(value)) home[key as HomeSpotId] = text(value, 200); });
  }
  return {
    contacts,
    meetingPoints: list(raw.meetingPoints, readMeetingPoint),
    kitItems: list(raw.kitItems, readKitItem),
    home,
    notes: text(raw.notes, 2000),
    wizardDone: raw.wizardDone === true,
    updatedAt: text(raw.updatedAt) || new Date().toISOString(),
  };
}

/** Are planul ceva completat de utilizator? (un plan gol nu merită păstrat / mutat) */
export function hasContent(plan: Plan): boolean {
  return plan.contacts.length > 0 || plan.meetingPoints.length > 0 || plan.kitItems.some((item) => item.checked || item.expiresAt)
    || Object.keys(plan.home).length > 0 || plan.notes.trim() !== '';
}

/** Același conținut (fără data modificării)? Ex. o mutare în cont întreruptă după ce serverul a salvat-o deja. */
export function samePlan(a: Plan, b: Plan): boolean {
  const strip = ({ updatedAt: _ignored, ...rest }: Plan) => rest;
  return JSON.stringify(strip(a)) === JSON.stringify(strip(b));
}

// ——— Progres ———

export interface PlanProgress {
  contacts: number;
  meetingPoints: number;
  kit: number;
  home: number;
  /** Media celor patru secțiuni, 0–100. */
  total: number;
}

/** Ținte: 2 contacte, ambele tipuri de punct de întâlnire, toată trusa bifată, toate locurile din „Casa mea”. */
export function planProgress(plan: Plan): PlanProgress {
  const percent = (done: number, all: number) => (all === 0 ? 0 : Math.round((Math.min(done, all) / all) * 100));
  const contacts = percent(plan.contacts.length, 2);
  const meetingPoints = percent(MEETING_POINT_TYPES.filter((t) => plan.meetingPoints.some((p) => p.type === t.id)).length, MEETING_POINT_TYPES.length);
  const kit = percent(plan.kitItems.filter((item) => item.checked).length, plan.kitItems.length);
  const home = percent(HOME_SPOTS.filter((spot) => plan.home[spot.id]?.trim()).length, HOME_SPOTS.length);
  return { contacts, meetingPoints, kit, home, total: Math.round((contacts + meetingPoints + kit + home) / 4) };
}

// ——— Expirări ———

export type ExpiryState = 'expired' | 'soon' | 'ok';

/** Zile până la expirare (negativ = a expirat), după data de azi, local. */
export function daysUntil(date: string, today = new Date()): number {
  const [y = 1970, m = 1, d = 1] = date.split('-').map(Number);
  const target = Date.UTC(y, m - 1, d);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target - now) / 86_400_000);
}

export function expiryState(item: KitItem, today = new Date()): ExpiryState | null {
  if (!item.expiresAt) return null;
  const days = daysUntil(item.expiresAt, today);
  if (days < 0) return 'expired';
  return days <= EXPIRY_SOON_DAYS ? 'soon' : 'ok';
}

export function expiryAlerts(plan: Plan | null, today = new Date()): { expired: KitItem[]; soon: KitItem[] } {
  const items = plan?.kitItems ?? [];
  const byDate = (a: KitItem, b: KitItem) => (a.expiresAt ?? '').localeCompare(b.expiresAt ?? '');
  return {
    expired: items.filter((item) => expiryState(item, today) === 'expired').sort(byDate),
    soon: items.filter((item) => expiryState(item, today) === 'soon').sort(byDate),
  };
}

/** „azi”, „mâine”, „în 12 zile”, „acum 3 zile”. */
export function describeDays(days: number): string {
  if (days === 0) return 'azi';
  if (days === 1) return 'mâine';
  if (days === -1) return 'ieri';
  const n = Math.abs(days);
  const unit = n === 1 ? 'zi' : n % 100 >= 1 && n % 100 <= 19 ? 'zile' : 'de zile';
  return days > 0 ? `în ${n} ${unit}` : `acum ${n} ${unit}`;
}

/** Data „AAAA-LL-ZZ” peste un număr de luni de azi (pentru butoanele rapide +6 luni / +1 an / +2 ani). */
export function dateInMonths(months: number, today = new Date()): string {
  const date = new Date(today.getFullYear(), today.getMonth() + months, today.getDate());
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// ——— Calendar (.ics) ———

/** Fișier de calendar: câte un eveniment pe ziua expirării, cu alertă cu 7 zile înainte (Google / Apple Calendar). */
export function buildCalendar(items: KitItem[], now = new Date()): string {
  const escape = (value: string) => value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const events = items.filter((item) => item.expiresAt).map((item) => {
    const day = (item.expiresAt as string).replace(/-/g, '');
    return [
      'BEGIN:VEVENT',
      `UID:${item.id}-${day}@eu-stiu`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day}`,
      `SUMMARY:${escape(`Expiră: ${item.name} (rucsacul de urgență)`)}`,
      `DESCRIPTION:${escape('Înlocuiește produsul din rucsacul de urgență și actualizează data în „Planul meu” pe Eu Știu!: https://alexdanielc.github.io/eu-stiu/plan')}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escape(`Peste o săptămână expiră: ${item.name}`)}`, 'TRIGGER:-P7D', 'END:VALARM',
      'END:VEVENT',
    ].join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Eu Stiu//Plan de urgenta//RO', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR', ''].join('\r\n');
}
