import { useCallback, useState } from 'react';
import { ConflictDialog } from '../components/plan/ConflictDialog';
import { GuestBanner } from '../components/plan/GuestBanner';
import { PlanDashboard } from '../components/plan/PlanDashboard';
import { PlanWizard } from '../components/plan/PlanWizard';
import { PrintPlan, type PrintMode } from '../components/plan/PrintPlan';
import { PrivacyNote } from '../components/plan/PrivacyNote';
import { Disclaimer } from '../components/Disclaimer';
import { usePlan } from '../hooks/usePlan';

/** „Planul meu” (etapa 5b): ghid la prima completare, apoi panou. Funcționează și fără cont (varianta de test). */
export function PlanPage() {
  const { plan, mode, conflict, unavailable } = usePlan();
  const [printing, setPrinting] = useState<PrintMode | null>(null);
  const stopPrinting = useCallback(() => setPrinting(null), []);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:py-10">
      <header>
        <p className="text-sm font-bold uppercase tracking-wide text-accent-700">Planul meu</p>
        <h1 className="text-3xl font-extrabold text-navy-900 sm:text-4xl">Planul de urgență al familiei</h1>
        <p className="mt-2 max-w-2xl text-navy-700">
          Ghidurile îți spun ce să faci. Planul tău îți spune <strong>pe cine suni, unde vă întâlniți și ce iei cu tine</strong>, înainte să fie nevoie.
        </p>
      </header>

      {mode === 'guest' && <GuestBanner />}
      {conflict && plan && <ConflictDialog account={plan} guest={conflict} />}
      <PrivacyNote mode={mode} />

      {unavailable ? (
        <section role="alert" className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
          <p className="font-bold">Planul tău nu s-a putut încărca.</p>
          <p className="mt-1 text-sm">Verifică internetul și reîncarcă pagina. Nu am afișat un plan gol, ca să nu-l suprascriem pe cel salvat.</p>
        </section>
      ) : plan?.wizardDone ? (
        <PlanDashboard plan={plan} onPrint={setPrinting} />
      ) : (
        <PlanWizard plan={plan} onPrint={setPrinting} />
      )}

      <Disclaimer />
      {printing && plan && <PrintPlan plan={plan} mode={printing} onDone={stopPrinting} />}
    </div>
  );
}
