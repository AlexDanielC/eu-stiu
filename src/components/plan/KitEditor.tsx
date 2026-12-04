import { useRef, useState, type FormEvent } from 'react';
import { KIT_CATALOG, KIT_SOURCE } from '../../data/plan';
import { buildCalendar, dateInMonths, daysUntil, describeDays, expiryState } from '../../services/planService';
import { planStore } from '../../services/planStore';
import type { KitItem } from '../../types/plan';
import { generateId } from '../../utils/crypto';
import { downloadFile, prefersReducedMotion } from '../../utils/download';
import { formatDate } from '../../utils/format';
import { Confetti } from '../Confetti';
import { Backpack } from './Backpack';

const OWN_GROUP = 'Produsele tale';
const catalogOf = (item: KitItem) => KIT_CATALOG.find((c) => c.id === item.catalogId);

export function downloadCalendar(items: KitItem[], name = 'rucsac-de-urgenta-expirari.ics'): void {
  downloadFile(name, buildCalendar(items), 'text/calendar;charset=utf-8');
}

/** Iconița produsului „zboară” din rând în rucsac (Web Animations); nimic la „mișcare redusă”. */
function flyToBackpack(from: HTMLElement, to: HTMLElement, icon: string): void {
  if (prefersReducedMotion() || typeof from.animate !== 'function') return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const flyer = document.createElement('span');
  flyer.textContent = icon;
  flyer.setAttribute('aria-hidden', 'true');
  Object.assign(flyer.style, {
    position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, fontSize: '28px', zIndex: '60', pointerEvents: 'none',
  });
  document.body.appendChild(flyer);
  const dx = b.left + b.width / 2 - a.left - 14;
  const dy = b.top + b.height * 0.35 - a.top - 14;
  flyer.animate([
    { transform: 'translate(0, 0) scale(1)', opacity: 1 },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 80}px) scale(1.4)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) scale(0.4)`, opacity: 0.2 },
  ], { duration: 650, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }).onfinish = () => flyer.remove();
}

export function ExpiryBadge({ item }: { item: KitItem }) {
  const state = expiryState(item);
  if (!state || !item.expiresAt) return null;
  const days = daysUntil(item.expiresAt);
  const styles = {
    expired: 'bg-rose-100 text-rose-800 motion-safe:animate-urgent',
    soon: 'bg-amber-100 text-amber-900',
    ok: 'bg-navy-50 text-navy-700',
  }[state];
  const label = state === 'expired' ? `Expirat ${describeDays(days)}` : state === 'soon' ? `Expiră ${describeDays(days)}` : `Expiră ${formatDate(item.expiresAt)}`;
  return <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${styles}`}>{state === 'expired' ? '⛔ ' : state === 'soon' ? '⏳ ' : ''}{label}</span>;
}

function ItemDetails({ item }: { item: KitItem }) {
  const change = (patch: Partial<KitItem>) => planStore.update((plan) => ({
    ...plan, kitItems: plan.kitItems.map((i) => (i.id === item.id ? { ...i, ...patch } : i)),
  }));
  const remove = () => planStore.update((plan) => ({ ...plan, kitItems: plan.kitItems.filter((i) => i.id !== item.id) }));
  const hint = catalogOf(item)?.hint;
  const quick = [{ label: '+6 luni', months: 6 }, { label: '+1 an', months: 12 }, { label: '+2 ani', months: 24 }];

  return (
    <div className="mt-3 space-y-3 rounded-xl bg-surface p-3 motion-safe:animate-rise">
      {hint && <p className="text-sm text-navy-700">💡 {hint}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-navy-900">
          Cantitate <span className="font-normal text-navy-500">(opțional)</span>
          <input value={item.quantity} maxLength={40} placeholder="ex. 6 sticle × 2 l"
            onChange={(e) => change({ quantity: e.target.value })}
            className="mt-1 w-full rounded-xl border border-navy-200 bg-white px-3 py-2 font-normal outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-100" />
        </label>
        <label className="block text-sm font-semibold text-navy-900">
          Expiră la
          <input type="date" value={item.expiresAt ?? ''} onChange={(e) => change({ expiresAt: e.target.value || undefined })}
            className="mt-1 w-full rounded-xl border border-navy-200 bg-white px-3 py-2 font-normal outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-100" />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-navy-600">Rapid, de azi:</span>
        {quick.map((q) => (
          <button key={q.label} type="button" onClick={() => change({ expiresAt: dateInMonths(q.months) })}
            className="rounded-full border border-navy-200 bg-white px-3 py-1 text-xs font-semibold text-navy-800 hover:bg-navy-50">
            {q.label}
          </button>
        ))}
        {item.expiresAt && (
          <button type="button" onClick={() => change({ expiresAt: undefined })} className="rounded-full px-2 py-1 text-xs font-semibold text-navy-500 hover:underline">
            Fără dată
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {item.expiresAt && (
          <button type="button" onClick={() => downloadCalendar([item], `expira-${item.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.ics`)}
            className="rounded-xl border border-navy-200 bg-white px-3 py-1.5 text-sm font-semibold text-navy-800 hover:bg-navy-50">
            📅 Adaugă în calendar
          </button>
        )}
        <button type="button" onClick={remove} className="rounded-xl px-3 py-1.5 text-sm font-semibold text-rose-700 hover:bg-rose-50">
          🗑️ Scoate din listă
        </button>
      </div>
    </div>
  );
}

function ItemRow({ item, onChecked }: { item: KitItem; onChecked: (item: KitItem, iconEl: HTMLElement) => void }) {
  const [open, setOpen] = useState(false);
  const iconRef = useRef<HTMLSpanElement>(null);
  const toggle = () => {
    planStore.update((plan) => ({ ...plan, kitItems: plan.kitItems.map((i) => (i.id === item.id ? { ...i, checked: !i.checked } : i)) }));
    if (!item.checked && iconRef.current) onChecked(item, iconRef.current);
  };
  const needsDate = catalogOf(item)?.perishable && !item.expiresAt && item.checked;

  return (
    <li className={`rounded-2xl border p-2.5 transition-colors ${item.checked ? 'border-emerald-200 bg-emerald-50/60' : 'border-navy-100 bg-white'}`}>
      <div className="flex items-center gap-3">
        <button type="button" onClick={toggle} aria-pressed={item.checked}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 text-left focus-visible:outline-2 focus-visible:outline-accent-500">
          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 text-sm font-bold transition ${item.checked ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-navy-200 bg-white text-transparent'}`} aria-hidden="true">✓</span>
          <span ref={iconRef} className={`text-2xl transition ${item.checked ? '' : 'grayscale-[60%]'}`} aria-hidden="true">{item.icon}</span>
          <span className="min-w-0">
            <span className={`block font-semibold ${item.checked ? 'text-navy-900' : 'text-navy-800'}`}>{item.name}</span>
            <span className="flex flex-wrap items-center gap-1.5">
              {item.quantity && <span className="text-xs text-navy-600">{item.quantity}</span>}
              <ExpiryBadge item={item} />
              {needsDate && <span className="text-xs font-medium text-accent-700">Adaugă data de expirare</span>}
            </span>
          </span>
        </button>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={`Detalii: ${item.name}`}
          className="shrink-0 rounded-xl px-2.5 py-1.5 text-sm font-semibold text-navy-700 hover:bg-navy-50">
          {open ? 'Gata' : 'Detalii'}
        </button>
      </div>
      {open && <ItemDetails item={item} />}
    </li>
  );
}

function AddItemForm() {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('📦');
  const icons = ['📦', '🧸', '🍼', '🐾', '👓', '🧴', '📱', '🕯️'];

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    planStore.update((plan) => ({ ...plan, kitItems: [...plan.kitItems, { id: generateId(), name: name.trim().slice(0, 80), icon, quantity: '', checked: true }] }));
    setName('');
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-dashed border-navy-200 bg-white p-3">
      <p className="text-sm font-semibold text-navy-900">Adaugă un produs al tău</p>
      <p className="text-xs text-navy-600">ex. jucăria preferată a copilului, hrană pentru animal, ochelari de rezervă</p>
      <div className="mt-2 flex flex-wrap gap-1" role="radiogroup" aria-label="Iconița produsului">
        {icons.map((option) => (
          <button key={option} type="button" role="radio" aria-checked={icon === option} onClick={() => setIcon(option)}
            className={`grid h-9 w-9 place-items-center rounded-lg text-lg ${icon === option ? 'bg-navy-900' : 'bg-navy-50 hover:bg-navy-100'}`}>
            {option}
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Numele produsului" aria-label="Numele produsului"
          className="min-w-0 flex-1 rounded-xl border border-navy-200 px-3 py-2 outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-100" />
        <button type="submit" disabled={!name.trim()} className="rounded-xl bg-accent-700 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-600 disabled:opacity-50">
          Adaugă
        </button>
      </div>
    </form>
  );
}

/** Trusa = rucsacul care se umple (decizia etapei 5b). */
export function KitEditor({ items }: { items: KitItem[] }) {
  const backpackRef = useRef<HTMLDivElement>(null);
  const [bump, setBump] = useState(0);
  const [celebrate, setCelebrate] = useState(0);
  const checked = items.filter((item) => item.checked).length;
  const percent = items.length === 0 ? 0 : Math.round((checked / items.length) * 100);

  const groups = [...new Set([...KIT_CATALOG.map((c) => c.group), OWN_GROUP])]
    .map((group) => ({ group, items: items.filter((item) => (catalogOf(item)?.group ?? OWN_GROUP) === group) }))
    .filter((g) => g.items.length > 0);

  function handleChecked(item: KitItem, iconEl: HTMLElement) {
    if (backpackRef.current) flyToBackpack(iconEl, backpackRef.current, item.icon);
    window.setTimeout(() => setBump((n) => n + 1), prefersReducedMotion() ? 0 : 600);
    if (checked + 1 === items.length) window.setTimeout(() => setCelebrate((n) => n + 1), 650);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <Backpack ref={backpackRef} percent={percent} bump={bump} />
        <p className="mt-1 text-center text-sm text-navy-700" aria-live="polite">
          {percent >= 100 ? '🎉 Rucsacul e gata!' : `${checked} din ${items.length} produse în rucsac`}
        </p>
        {celebrate > 0 && <Confetti key={celebrate} />}
      </div>
      <div className="space-y-5">
        <p className="text-sm text-navy-700">
          Bifează ce ai deja în rucsac. La produsele care expiră, apasă „Detalii” și pune data: îți amintim din timp.
          Lista urmează ghidul oficial <a href={KIT_SOURCE.url} target="_blank" rel="noreferrer" className="font-semibold text-accent-700 hover:underline">{KIT_SOURCE.title}</a> (Fii Pregătit).
        </p>
        {groups.map(({ group, items: groupItems }) => (
          <section key={group} aria-label={group}>
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-navy-600">
              {group} <span className="font-medium normal-case text-navy-500">· {groupItems.filter((i) => i.checked).length}/{groupItems.length}</span>
            </h3>
            <ul className="grid items-start gap-2 xl:grid-cols-2">
              {groupItems.map((item) => <ItemRow key={item.id} item={item} onChecked={handleChecked} />)}
            </ul>
          </section>
        ))}
        <AddItemForm />
      </div>
    </div>
  );
}
