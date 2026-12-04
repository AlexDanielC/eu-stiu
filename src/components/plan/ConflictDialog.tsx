import type { Plan } from '../../types/plan';
import { planProgress } from '../../services/planService';
import { planStore } from '../../services/planStore';
import { formatDateTime } from '../../utils/format';

function Summary({ title, plan }: { title: string; plan: Plan }) {
  const progress = planProgress(plan);
  return (
    <div className="rounded-2xl border border-navy-100 bg-surface p-4">
      <p className="font-bold text-navy-900">{title}</p>
      <p className="text-xs text-navy-500">modificat {formatDateTime(plan.updatedAt)}</p>
      <ul className="mt-2 space-y-0.5 text-sm text-navy-800">
        <li>📞 {plan.contacts.length} contacte</li>
        <li>📍 {plan.meetingPoints.length} puncte de întâlnire</li>
        <li>🎒 {plan.kitItems.filter((i) => i.checked).length} din {plan.kitItems.length} produse în rucsac</li>
        <li>✅ completat {progress.total}%</li>
      </ul>
    </div>
  );
}

/** Decizia 28: la intrarea în cont, dacă există și un plan de test și unul în cont, utilizatorul alege. */
export function ConflictDialog({ account, guest }: { account: Plan; guest: Plan }) {
  return (
    <section role="alertdialog" aria-labelledby="conflict-titlu" className="rounded-3xl border-2 border-accent-400 bg-white p-5 shadow-lg motion-safe:animate-pop sm:p-6">
      <h2 id="conflict-titlu" className="text-xl font-bold text-navy-900">Ai două planuri. Pe care îl păstrezi?</h2>
      <p className="mt-1 text-sm text-navy-700">
        Ai început un plan fără cont, dar contul tău avea deja unul. Celălalt se șterge.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Summary title="☁️ Planul din cont" plan={account} />
        <Summary title="🧪 Planul de test (din acest browser)" plan={guest} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => planStore.resolveConflict('account')}
          className="rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800">
          Păstrez planul din cont
        </button>
        <button type="button" onClick={() => planStore.resolveConflict('guest')}
          className="rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 hover:bg-navy-50">
          Păstrez planul de test
        </button>
      </div>
    </section>
  );
}
