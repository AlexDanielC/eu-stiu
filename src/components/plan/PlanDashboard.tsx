import { useState } from 'react';
import { HOME_SPOTS, MEETING_POINT_TYPES } from '../../data/plan';
import { daysUntil, describeDays, expiryAlerts, planProgress } from '../../services/planService';
import { planStore } from '../../services/planStore';
import type { KitItem, Plan } from '../../types/plan';
import type { PlanSection } from '../../services/planFeedback';
import { planFeedback } from '../../services/planFeedback';
import { ContactsEditor, sortedContacts } from './ContactsEditor';
import { PlanTips } from './PlanTips';
import { HomeEditor } from './HomeEditor';
import { downloadCalendar, KitEditor } from './KitEditor';
import { MeetingPointsEditor } from './MeetingPointsEditor';
import { ProgressRing } from './ProgressRing';
import type { PrintMode } from './PrintPlan';
import { downloadWalletCard } from './walletCard';

type SectionId = PlanSection;

function ExpiryAlerts({ expired, soon }: { expired: KitItem[]; soon: KitItem[] }) {
  if (expired.length + soon.length === 0) return null;
  const all = [...expired, ...soon];
  const row = (item: KitItem, tone: 'expired' | 'soon') => (
    <li key={item.id} className="flex items-center justify-between gap-2 rounded-xl bg-white/70 px-3 py-2">
      <span><span aria-hidden="true">{item.icon} </span><strong>{item.name}</strong>
        <span className={tone === 'expired' ? 'text-rose-800' : 'text-amber-900'}> · {tone === 'expired' ? 'a expirat' : 'expiră'} {describeDays(daysUntil(item.expiresAt as string))}</span>
      </span>
      <button type="button" onClick={() => downloadCalendar([item])} className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-navy-800 hover:bg-white" aria-label={`Adaugă în calendar: ${item.name}`}>📅</button>
    </li>
  );

  return (
    <section aria-labelledby="expirari-titlu" className={`rounded-3xl border p-5 ${expired.length ? 'border-rose-200 bg-rose-50' : 'border-amber-200 bg-amber-50'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="expirari-titlu" className="text-lg font-bold text-navy-900">
          <span aria-hidden="true" className="inline-block motion-safe:animate-wiggle">⏰</span> {expired.length ? 'Ai produse expirate în rucsac' : 'Produse care expiră curând'}
        </h2>
        <button type="button" onClick={() => downloadCalendar(all)} className="rounded-xl bg-navy-900 px-3 py-2 text-sm font-semibold text-white hover:bg-navy-800">
          📅 Adaugă toate în calendar
        </button>
      </div>
      <ul className="mt-3 space-y-2 text-sm">
        {expired.map((item) => row(item, 'expired'))}
        {soon.map((item) => row(item, 'soon'))}
      </ul>
      <p className="mt-2 text-xs text-navy-600">Înlocuiește produsul, apoi actualizează data în secțiunea Rucsac. Calendarul îți amintește cu o săptămână înainte.</p>
    </section>
  );
}

function SectionCard({ id, icon, title, value, summary, open, onToggle }: {
  id: SectionId; icon: string; title: string; value: number; summary: string; open: boolean; onToggle: (id: SectionId) => void;
}) {
  return (
    <button type="button" onClick={() => onToggle(id)} aria-expanded={open} aria-controls={`sectiune-${id}`}
      className={`flex w-full items-center gap-4 rounded-3xl border p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        open ? 'border-accent-400 bg-accent-50' : 'border-navy-100 bg-white'}`}>
      <ProgressRing value={value} label={`${title}: ${value}%`} size={60} />
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold text-navy-900"><span aria-hidden="true">{icon} </span>{title}</span>
        <span className="block truncate text-sm text-navy-600">{summary}</span>
      </span>
      <span className="text-sm font-semibold text-accent-700" aria-hidden="true">{open ? 'Închide ▲' : 'Editează ▼'}</span>
    </button>
  );
}

function DeletePlan() {
  const [confirming, setConfirming] = useState(false);
  return (
    <section className="rounded-3xl border border-rose-200 bg-white p-5" aria-labelledby="sterge-plan-titlu">
      <h2 id="sterge-plan-titlu" className="font-bold text-navy-900">Șterge tot planul</h2>
      <p className="mt-1 text-sm text-navy-700">Se șterg definitiv contactele, punctele de întâlnire, rucsacul, „Casa mea” și nota.</p>
      {confirming ? (
        <div className="mt-3 flex flex-wrap gap-2 motion-safe:animate-pop" role="alertdialog" aria-label="Confirmă ștergerea planului">
          <button type="button" onClick={() => planStore.clear()} className="rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600">Da, șterge planul</button>
          <button type="button" onClick={() => setConfirming(false)} className="rounded-xl border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-800 hover:bg-navy-50">Renunță</button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className="mt-3 rounded-xl border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50">
          Șterge tot planul
        </button>
      )}
    </section>
  );
}

/** Panoul planului (după ghid): progres pe secțiuni, expirări, notă, card de portofel, tipărire. */
export function PlanDashboard({ plan, onPrint }: { plan: Plan; onPrint: (mode: PrintMode) => void }) {
  const [open, setOpen] = useState<SectionId | null>(null);
  const progress = planProgress(plan);
  const feedback = planFeedback(plan);
  const { expired, soon } = expiryAlerts(plan);
  const toggle = (id: SectionId) => setOpen((current) => (current === id ? null : id));
  const openAndScroll = (id: SectionId) => {
    setOpen(id);
    window.setTimeout(() => document.getElementById(`sectiune-${id}`)?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center',
    }), 60);
  };
  const primary = sortedContacts(plan.contacts)[0];
  const checked = plan.kitItems.filter((i) => i.checked).length;

  const sections: { id: SectionId; icon: string; title: string; value: number; summary: string }[] = [
    { id: 'contacts', icon: '📞', title: 'Contacte', value: progress.contacts,
      summary: plan.contacts.length ? `${plan.contacts.length} ${plan.contacts.length === 1 ? 'contact' : 'contacte'}${primary ? ` · principal: ${primary.name || primary.phone}` : ''}` : 'Adaugă cel puțin două persoane' },
    { id: 'points', icon: '📍', title: 'Puncte de întâlnire', value: progress.meetingPoints,
      summary: plan.meetingPoints.length ? MEETING_POINT_TYPES.map((t) => plan.meetingPoints.find((p) => p.type === t.id)?.label).filter(Boolean).join(' · ') : 'Alege două locuri' },
    { id: 'kit', icon: '🎒', title: 'Rucsacul de urgență', value: progress.kit, summary: `${checked} din ${plan.kitItems.length} produse` },
    { id: 'home', icon: '🏠', title: 'Casa mea', value: progress.home,
      summary: `${HOME_SPOTS.filter((s) => plan.home[s.id]?.trim()).length} din ${HOME_SPOTS.length} locuri știute` },
  ];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-navy-900 p-6 text-white shadow-xl sm:p-8">
        <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-accent-500/20 blur-3xl" />
        <div className="relative flex flex-col items-center gap-6 sm:flex-row">
          <ProgressRing value={progress.total} size={132} stroke={12} tone="light" label={`Planul e completat ${progress.total}%`}>
            <span className="text-center">
              <span className="block text-3xl font-extrabold text-white">{progress.total}%</span>
              <span className="block text-xs text-navy-200">completat</span>
            </span>
          </ProgressRing>
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-2xl font-extrabold"><span aria-hidden="true">{feedback.emoji} </span>{feedback.title}</h2>
            <p className="mt-1 text-navy-100">{feedback.text}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
              <button type="button" onClick={() => void downloadWalletCard(plan)} className="rounded-xl bg-accent-500 px-4 py-2 text-sm font-bold text-navy-950 hover:bg-accent-400">💳 Cardul de portofel</button>
              <button type="button" onClick={() => onPrint('card')} className="rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">🖨️ Printează cardul</button>
              <button type="button" onClick={() => onPrint('full')} className="rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">📄 Printează tot</button>
              <button type="button" onClick={() => planStore.update((p) => ({ ...p, wizardDone: false }))} className="rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">🔁 Reia ghidul</button>
            </div>
          </div>
        </div>
        {feedback.tips.length > 0 && (
          <div className="relative mt-6"><PlanTips tips={feedback.tips} onGo={openAndScroll} tone="dark" /></div>
        )}
      </section>

      <ExpiryAlerts expired={expired} soon={soon} />

      <div className="space-y-3">
        {sections.map((section) => (
          <div key={section.id}>
            <SectionCard {...section} open={open === section.id} onToggle={toggle} />
            {open === section.id && (
              <div id={`sectiune-${section.id}`} className="mt-3 rounded-3xl border border-navy-100 bg-white p-4 shadow-sm motion-safe:animate-rise sm:p-6">
                {section.id === 'contacts' && <ContactsEditor contacts={plan.contacts} />}
                {section.id === 'points' && <MeetingPointsEditor points={plan.meetingPoints} />}
                {section.id === 'kit' && <KitEditor items={plan.kitItems} />}
                {section.id === 'home' && <HomeEditor home={plan.home} />}
              </div>
            )}
          </div>
        ))}
      </div>

      <section className="rounded-3xl border border-navy-100 bg-white p-5 shadow-sm" aria-labelledby="note-titlu">
        <h2 id="note-titlu" className="font-bold text-navy-900">📝 Notă liberă</h2>
        <p className="text-sm text-navy-600">Orice altceva: cine ia copiii de la școală, cine are grijă de animal, alergii, numărul de la asigurare…</p>
        <textarea value={plan.notes} maxLength={2000} rows={4} aria-labelledby="note-titlu"
          onChange={(e) => planStore.update((p) => ({ ...p, notes: e.target.value }))}
          className="mt-3 w-full rounded-2xl border border-navy-200 px-4 py-3 outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-100" />
      </section>

      <DeletePlan />
    </div>
  );
}
