import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { AuthCard, FormError, SubmitButton } from '../components/AuthCard';
import { FormField } from '../components/FormField';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';
import { normalizeEmail, validateEmail } from '../utils/validation';

/** Supabase trimite cel mult un email pe minut aceleiași adrese. */
const RESEND_AFTER_SEC = 60;

function emailFromState(state: unknown): string {
  return state && typeof state === 'object' && 'email' in state && typeof state.email === 'string' ? state.email : '';
}

/** Plicul care pleacă, apoi cutia poștală cu steguleț (fără animație la „mișcare redusă”). */
function EnvelopeAnimation() {
  return (
    <div className="relative mx-auto flex h-28 w-28 items-center justify-center" aria-hidden="true">
      <span className="absolute inset-0 rounded-full bg-accent-100 motion-safe:animate-pulse-ring" />
      <span className="absolute text-6xl motion-safe:animate-fly-away motion-reduce:hidden">✉️</span>
      <span className="relative text-6xl motion-safe:animate-land">📬</span>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState(() => emailFromState(location.state) || user?.email || '');
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = window.setTimeout(() => setWait((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);


  async function send(address: string) {
    setFormError(null);
    setBusy(true);
    const result = await authService.requestPasswordReset(address);
    setBusy(false);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setSentTo(normalizeEmail(address));
    setWait(RESEND_AFTER_SEC);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const found = validateEmail(email);
    setError(found);
    if (!found) await send(email);
  }

  if (sentTo) {
    return (
      <AuthCard title="Verifică-ți emailul" subtitle="Ți-am trimis linkul pentru o parolă nouă.">
        <EnvelopeAnimation />
        <p className="mt-6 text-center text-navy-900" role="status">
          Dacă există un cont cu adresa <strong className="[overflow-wrap:anywhere]">{sentTo}</strong>, în câteva minute primești un email
          de la „Eu Știu!” cu un link. Deschide-l și alege o parolă nouă.
        </p>
        <ul className="mt-5 space-y-2 rounded-2xl bg-navy-50 p-4 text-sm text-navy-800">
          <li><span aria-hidden="true">🔎 </span>Nu-l găsești? Uită-te și în <strong>Spam</strong> sau în „Promoții”.</li>
          <li><span aria-hidden="true">⏱️ </span>Linkul merge o singură dată, timp de o oră.</li>
          <li><span aria-hidden="true">📱 </span>Îl poți deschide și pe alt dispozitiv (de exemplu, pe telefon).</li>
        </ul>
        {formError && <div className="mt-4"><FormError message={formError} /></div>}
        <div className="mt-5 flex flex-col gap-3">
          <button type="button" disabled={busy || wait > 0} onClick={() => void send(sentTo)}
            className="w-full rounded-xl border border-navy-200 px-5 py-3 font-semibold text-navy-900 hover:bg-navy-50 disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? 'Se trimite…' : wait > 0 ? `Trimite din nou (în ${wait} s)` : 'Trimite din nou'}
          </button>
          <button type="button" onClick={() => { setSentTo(null); setFormError(null); }}
            className="text-sm font-semibold text-accent-700 hover:underline">
            Am greșit adresa
          </button>
        </div>
        <p className="mt-6 text-center text-sm text-navy-700">
          {user
            ? <Link to="/cont" className="font-semibold text-accent-700 hover:underline">← Înapoi la Contul meu</Link>
            : <Link to="/autentificare" className="font-semibold text-accent-700 hover:underline">← Înapoi la autentificare</Link>}
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Am uitat parola" subtitle={user
      ? 'Se întâmplă oricui. Îți trimitem pe email un link pentru o parolă nouă; între timp rămâi în cont.'
      : 'Se întâmplă oricui. Scrie adresa contului și îți trimitem un link pentru o parolă nouă.'}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormError message={formError} />
        <FormField label="Email" type="email" autoComplete="email" inputMode="email" value={email} error={error}
          onChange={(e) => { setEmail(e.target.value); setError(null); }} />
        <SubmitButton busy={busy}>Trimite linkul</SubmitButton>
      </form>
      {!user && (
        <p className="mt-4 rounded-xl bg-navy-50 p-3 text-sm text-navy-800">
          <span aria-hidden="true">💡 </span>Ai intrat până acum cu <strong>Google</strong>? Nu ai nevoie de parolă: folosește
          butonul „Continuă cu Google” de pe pagina de autentificare.
        </p>
      )}
      <p className="mt-6 text-center text-sm text-navy-700">
        Ți-ai amintit?{' '}
        {user
          ? <Link to="/cont#parola" className="font-semibold text-accent-700 hover:underline">Schimb-o din Contul meu</Link>
          : <Link to="/autentificare" className="font-semibold text-accent-700 hover:underline">Autentifică-te</Link>}
      </p>
    </AuthCard>
  );
}
