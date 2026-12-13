import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';
import { validateEmail } from '../utils/validation';

/** Adresa de contact a proiectului (afișată pe pagina de confidențialitate). */
export const CONTACT_EMAIL = 'contact.eustiu@gmail.com';

/**
 * Finalul paginii de confidențialitate: contactul și „Cere ștergerea datelor”, pentru cine nu mai poate intra în cont.
 * Ștergerea nu se face doar după adresă (oricine ar putea șterge contul altcuiva): se trimite un link de confirmare
 * pe adresa contului, iar ștergerea se face pe pagina „Ștergerea datelor”, după încă o confirmare.
 */
export function DataDeletionRequest() {
  const { user } = useAuth();
  const [email, setEmail] = useState(user?.email ?? '');
  const [understood, setUnderstood] = useState(false);
  const [errors, setErrors] = useState<{ email?: string | null; understood?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const found = {
      email: validateEmail(email),
      understood: understood ? null : 'Bifează confirmarea ca să continui.',
    };
    setErrors(found);
    if (found.email || found.understood) return;
    setBusy(true);
    const result = await authService.requestDeletionLink(email);
    setBusy(false);
    if (result.ok) setSentTo(email.trim());
    else setFormError(result.error);
  }

  return (
    <section id="stergere" aria-labelledby="contact-titlu" className="mt-10 scroll-mt-24 border-t border-navy-100 pt-8 text-sm text-navy-800">
      <h2 id="contact-titlu" className="text-base font-bold text-navy-900">Contact și ștergerea datelor</h2>
      <p className="mt-2">
        Întrebări despre date sau despre site? Scrie-ne la{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-accent-700 hover:underline">{CONTACT_EMAIL}</a>.
      </p>
      <p className="mt-2">
        Ești în cont? Cel mai simplu ștergi totul din{' '}
        <Link to="/cont" className="font-semibold text-accent-700 hover:underline">Contul meu</Link> („Șterge contul și toate
        datele”). Nu mai poți intra în cont? Cere ștergerea de aici.
      </p>

      <details className="group mt-4 rounded-2xl border border-navy-100 bg-white open:shadow-sm">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-semibold text-navy-800 [&::-webkit-details-marker]:hidden">
          <span className="flex-1">Cere ștergerea datelor</span>
          <span className="text-navy-500 transition-transform group-open:rotate-45" aria-hidden="true">＋</span>
        </summary>
        <div className="px-4 pb-4">
          {sentTo ? (
            <div role="status" className="rounded-xl bg-navy-50 p-4 text-navy-900 motion-safe:animate-pop">
              <p className="font-semibold"><span aria-hidden="true">✉️ </span>Verifică emailul</p>
              <p className="mt-1">
                Dacă există un cont cu adresa <strong className="[overflow-wrap:anywhere]">{sentTo}</strong>, ți-am trimis un
                link de confirmare. Datele se șterg doar după ce deschizi linkul și confirmi încă o dată.
              </p>
              <p className="mt-1 text-navy-700">Nu-l găsești? Uită-te și în Spam. Linkul merge o oră.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-3">
              <p className="text-navy-700">
                Îți trimitem un link pe adresa contului. Așa ne asigurăm că doar tu poți cere ștergerea lui.
              </p>
              {formError && <p className="font-medium text-rose-700" role="alert">{formError}</p>}
              <div>
                <label htmlFor="stergere-email" className="block font-semibold text-navy-900">Adresa de email a contului</label>
                <input id="stergere-email" type="email" autoComplete="email" value={email}
                  aria-invalid={errors.email ? true : undefined} aria-describedby={errors.email ? 'stergere-email-eroare' : undefined}
                  onChange={(e) => { setEmail(e.target.value); setErrors((c) => ({ ...c, email: null })); }}
                  className="mt-1 w-full rounded-xl border border-navy-200 px-3 py-2 text-base text-navy-900 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-200" />
                {errors.email && <p id="stergere-email-eroare" className="mt-1 font-medium text-rose-700">{errors.email}</p>}
              </div>
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 accent-rose-700" checked={understood}
                  aria-describedby={errors.understood ? 'stergere-confirmare-eroare' : undefined}
                  onChange={(e) => { setUnderstood(e.target.checked); setErrors((c) => ({ ...c, understood: null })); }} />
                <span>Înțeleg că se vor șterge definitiv contul, progresul, insignele și Planul meu.</span>
              </label>
              {errors.understood && <p id="stergere-confirmare-eroare" className="font-medium text-rose-700">{errors.understood}</p>}
              <button type="submit" disabled={busy}
                className="rounded-xl border border-rose-300 bg-white px-4 py-2 font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60">
                {busy ? 'Se trimite…' : 'Trimite linkul de confirmare'}
              </button>
            </form>
          )}
        </div>
      </details>
    </section>
  );
}
