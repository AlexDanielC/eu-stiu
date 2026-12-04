import { useEffect, useRef, useState } from 'react';
import { planFeedback, type PlanSection } from '../../services/planFeedback';
import { hasContent } from '../../services/planService';
import { planStore } from '../../services/planStore';
import type { Plan } from '../../types/plan';
import { Confetti } from '../Confetti';
import { ContactsEditor } from './ContactsEditor';
import { HomeEditor } from './HomeEditor';
import { KitEditor } from './KitEditor';
import { MeetingPointsEditor } from './MeetingPointsEditor';
import { PlanBook } from './PlanBook';
import { PlanTips } from './PlanTips';
import type { PrintMode } from './PrintPlan';
import { downloadWalletCard } from './walletCard';

const STEPS = [
  { id: 'contacts', icon: '📞', title: 'Contacte', heading: 'Pe cine suni?', text: 'Persoanele pe care le suni (sau care te caută) într-o urgență.' },
  { id: 'points', icon: '📍', title: 'Întâlnire', heading: 'Unde vă găsiți?', text: 'Două locuri în care familia se reunește dacă nu sunteți împreună.' },
  { id: 'kit', icon: '🎒', title: 'Rucsac', heading: 'Ce iei cu tine?', text: 'Rucsacul de urgență, pregătit din timp. Bifează ce ai deja.' },
  { id: 'home', icon: '🏠', title: 'Casa mea', heading: 'Știi unde sunt?', text: 'Locurile din casă care contează când fiecare secundă contează.' },
  { id: 'done', icon: '🎉', title: 'Gata!', heading: 'Planul tău e gata!', text: '' },
] as const;

type StepId = (typeof STEPS)[number]['id'];

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-navy-900 px-6 py-10 text-center text-white shadow-xl sm:px-10 sm:py-14">
      <span aria-hidden="true" className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-accent-500/25 blur-3xl" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-20 -right-10 h-56 w-56 rounded-full bg-sky-400/15 blur-3xl" />
      <div className="relative">
        <div className="flex justify-center gap-3 text-4xl sm:text-5xl" aria-hidden="true">
          {STEPS.slice(0, 4).map((step, i) => (
            <span key={step.id} className="motion-safe:animate-float" style={{ animationDelay: `${i * 0.4}s` }}>{step.icon}</span>
          ))}
        </div>
        <h2 className="mt-6 text-3xl font-extrabold sm:text-4xl">Fă-ți planul în 4 pași</h2>
        <p className="mx-auto mt-3 max-w-xl text-navy-100">
          În câteva minute ai pe cine să suni, unde să vă întâlniți, ce e în rucsac și unde sunt robinetele din casă.
          Totul într-un card pe care îl poți ține în portofel.
        </p>
        <button type="button" onClick={onStart} autoFocus
          className="mt-8 rounded-2xl bg-accent-500 px-8 py-4 text-lg font-bold text-navy-950 shadow-lg hover:bg-accent-400 motion-safe:animate-bounce-in">
          Începe planul →
        </button>
        <p className="mt-3 text-sm text-navy-200">Poți sări peste orice pas și reveni oricând.</p>
      </div>
    </section>
  );
}

function Stepper({ current, onGo }: { current: number; onGo: (index: number) => void }) {
  return (
    <nav aria-label="Pașii planului">
      <div className="relative h-2 overflow-hidden rounded-full bg-navy-100">
        <div className="h-full rounded-full bg-accent-500 motion-safe:transition-[width] motion-safe:duration-500"
          style={{ width: `${(current / (STEPS.length - 1)) * 100}%` }} />
      </div>
      <ol className="mt-3 grid grid-cols-5 gap-1">
        {STEPS.map((step, index) => (
          <li key={step.id}>
            <button type="button" onClick={() => onGo(index)} aria-current={index === current ? 'step' : undefined}
              className={`flex w-full flex-col items-center gap-1 rounded-xl py-1.5 text-xs font-semibold transition ${
                index === current ? 'text-navy-900' : index < current ? 'text-emerald-700' : 'text-navy-400'}`}>
              <span className={`grid h-9 w-9 place-items-center rounded-full text-base transition ${
                index === current ? 'bg-accent-500 shadow-md motion-safe:scale-110' : index < current ? 'bg-emerald-100' : 'bg-navy-50'}`}>
                {index < current ? '✓' : step.icon}
              </span>
              <span className="hidden sm:block">{step.title}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Finale({ plan, onPrint, onFinish, onGo }: {
  plan: Plan; onPrint: (mode: PrintMode) => void; onFinish: () => void; onGo: (section: PlanSection) => void;
}) {
  const feedback = planFeedback(plan);
  const hasCard = plan.contacts.length + plan.meetingPoints.length > 0;
  return (
    <div className="space-y-5 text-center">
      {feedback.celebrate && <Confetti />}
      <p className="text-6xl motion-safe:animate-bounce-in" aria-hidden="true">{feedback.emoji}</p>
      <h2 className="text-3xl font-extrabold text-navy-900">{feedback.title}</h2>
      <p className="mx-auto max-w-xl text-navy-700">{feedback.text}</p>
      <div className="mx-auto max-w-xl"><PlanTips tips={feedback.tips} onGo={onGo} /></div>
      {hasCard ? (
        <>
          <p className="mx-auto max-w-xl text-sm text-navy-600">
            Ține planul la îndemână: Fii Pregătit recomandă ca fiecare membru al familiei să aibă o copie (de exemplu în portofel).
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => void downloadWalletCard(plan)} className="rounded-xl bg-navy-900 px-5 py-3 font-semibold text-white hover:bg-navy-800">💳 Salvează cardul (imagine)</button>
            <button type="button" onClick={() => onPrint('card')} className="rounded-xl border border-navy-200 bg-white px-5 py-3 font-semibold text-navy-900 hover:bg-navy-50">🖨️ Printează cardul</button>
            <button type="button" onClick={() => onPrint('full')} className="rounded-xl border border-navy-200 bg-white px-5 py-3 font-semibold text-navy-900 hover:bg-navy-50">📄 Printează tot planul</button>
          </div>
        </>
      ) : (
        <p className="mx-auto max-w-xl text-sm text-navy-600">💳 Cardul de portofel apare după ce adaugi un contact sau un loc de întâlnire.</p>
      )}
      <button type="button" onClick={onFinish}
        className={feedback.level === 'empty'
          ? 'rounded-2xl px-6 py-3 font-semibold text-navy-700 hover:bg-navy-50'
          : 'rounded-2xl bg-accent-500 px-8 py-4 text-lg font-bold text-navy-950 shadow-lg hover:bg-accent-400'}>
        {feedback.level === 'empty' ? 'Completez mai târziu, du-mă la panou' : 'Vezi panoul planului →'}
      </button>
    </div>
  );
}

/** Prima completare a planului: ghid animat în pași, cu „cartea de plan” construită alături. */
export function PlanWizard({ plan, onPrint }: { plan: Plan | null; onPrint: (mode: PrintMode) => void }) {
  // Un plan început (ex. pagina reîncărcată, sau mutat în cont) continuă direct cu pașii, fără introducere.
  const [started, setStarted] = useState(() => plan !== null && hasContent(plan));
  const [current, setCurrent] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const data = plan ?? null;
  const step = STEPS[current] ?? STEPS[0];

  useEffect(() => {
    if (!started) return;
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }, [current, started]);

  if (!started) return <Intro onStart={() => { setStarted(true); planStore.update((p) => p); }} />;
  if (!data) return null;

  const go = (index: number) => setCurrent(Math.max(0, Math.min(STEPS.length - 1, index)));
  const finish = () => planStore.update((p) => ({ ...p, wizardDone: true }));
  const editor: Record<Exclude<StepId, 'done'>, JSX.Element> = {
    contacts: <ContactsEditor contacts={data.contacts} />,
    points: <MeetingPointsEditor points={data.meetingPoints} />,
    kit: <KitEditor items={data.kitItems} />,
    home: <HomeEditor home={data.home} />,
  };

  return (
    <div className="space-y-6">
      <Stepper current={current} onGo={go} />
      {step.id === 'done' ? (
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
          <Finale plan={data} onPrint={onPrint} onFinish={finish} onGo={(section) => go(STEPS.findIndex((st) => st.id === section))} />
          <PlanBook plan={data} />
        </div>
      ) : (
        <div className={`grid items-start gap-8 ${step.id === 'kit' || step.id === 'home' ? '' : 'lg:grid-cols-[1fr_22rem]'}`}>
          <section key={step.id} aria-labelledby="pas-titlu" className="min-w-0 motion-safe:animate-rise">
            <p className="text-sm font-bold uppercase tracking-wide text-accent-700">Pasul {current + 1} din {STEPS.length - 1}</p>
            <h2 id="pas-titlu" ref={headingRef} tabIndex={-1} className="scroll-mt-24 text-2xl font-extrabold text-navy-900 sm:text-3xl">{step.icon} {step.heading}</h2>
            <p className="mt-1 text-navy-700">{step.text}</p>
            <div className="mt-5">{editor[step.id]}</div>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-navy-100 pt-5">
              <button type="button" onClick={() => go(current - 1)} disabled={current === 0}
                className="rounded-xl px-4 py-2.5 font-semibold text-navy-700 hover:bg-navy-50 disabled:invisible">← Înapoi</button>
              <div className="flex gap-2">
                <button type="button" onClick={() => go(current + 1)} className="rounded-xl px-4 py-2.5 font-semibold text-navy-600 hover:bg-navy-50">Sari peste</button>
                <button type="button" onClick={() => go(current + 1)} className="rounded-xl bg-accent-700 px-6 py-2.5 font-semibold text-white hover:bg-accent-600">
                  {current === STEPS.length - 2 ? 'Termină →' : 'Mai departe →'}
                </button>
              </div>
            </div>
          </section>
          {(step.id === 'contacts' || step.id === 'points') && (
            <aside className="lg:sticky lg:top-24" aria-label="Planul tău se construiește">
              <p className="mb-2 text-sm font-semibold text-navy-600">✨ Planul tău se construiește</p>
              <PlanBook plan={data} highlight={step.id} />
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
