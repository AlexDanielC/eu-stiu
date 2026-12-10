import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { FormError } from './AuthCard';
import { FormField } from './FormField';
import { PasswordStrength } from './PasswordStrength';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';
import { validatePassword, validatePasswordConfirm } from '../utils/validation';

interface Errors { current?: string | null; password?: string | null; confirm?: string | null }

const EMPTY = { current: '', password: '', confirm: '' };

/** „Schimbă parola” din Contul meu: parola actuală + cea nouă. Conturile doar cu Google primesc o explicație. */
export function ChangePassword() {
  const { user } = useAuth();
  // Venit din „Schimb-o din Contul meu” (/cont#parola): formularul e deja deschis.
  const { hash } = useLocation();
  const [open, setOpen] = useState(() => hash === '#parola' && Boolean(user?.hasPassword));
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  if (!user) return null;

  function update(field: keyof typeof EMPTY, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: null }));
  }

  function close() {
    setOpen(false);
    setForm(EMPTY);
    setErrors({});
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    setFormError(null);
    const found: Errors = {
      current: form.current ? null : 'Scrie parola actuală.',
      password: validatePassword(form.password),
      confirm: validatePasswordConfirm(form.password, form.confirm),
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    setBusy(true);
    const result = await authService.changePassword(user.email, form.current, form.password);
    setBusy(false);
    if (result.ok) { close(); setSaved(true); return; }
    if (result.field === 'current') setErrors((current) => ({ ...current, current: result.error }));
    else setFormError(result.error);
  }

  return (
    <section id="parola" aria-labelledby="parola-titlu" className="mt-10 scroll-mt-24 rounded-3xl border border-navy-100 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="parola-titlu" className="text-lg font-bold text-navy-900"><span aria-hidden="true">🔑 </span>Parola</h2>
          {user.hasPassword
            ? <p className="mt-1 text-sm text-navy-700">O parolă bună e lungă și nu o mai folosești pe alt site.</p>
            : <p className="mt-1 text-sm text-navy-700">
                Intri în cont cu <strong>Google</strong>, deci nu ai o parolă pe „Eu Știu!”. Parola o schimbi din contul tău Google.
              </p>}
        </div>
        {user.hasPassword && !open && (
          <button type="button" onClick={() => { setOpen(true); setSaved(false); }}
            className="rounded-xl border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-navy-50">
            Schimbă parola
          </button>
        )}
      </div>

      {saved && (
        <p className="mt-4 flex items-center gap-3 rounded-2xl bg-emerald-50 p-3 text-sm font-medium text-emerald-900 motion-safe:animate-pop" role="status">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 font-bold text-white motion-safe:animate-bounce-in" aria-hidden="true">✓</span>
          Parola a fost schimbată. Pe celelalte dispozitive te autentifici de acum cu parola nouă.
        </p>
      )}

      {open && (
        <form onSubmit={handleSubmit} noValidate className="mt-4 grid gap-4 motion-safe:animate-rise sm:max-w-md">
          <FormError message={formError} />
          <FormField label="Parola actuală" type="password" autoComplete="current-password" value={form.current} error={errors.current}
            autoFocus onChange={(e) => update('current', e.target.value)} />
          <p className="-mt-2 text-sm">
            <Link to="/am-uitat-parola" state={{ email: user.email }} className="font-semibold text-accent-700 hover:underline">
              Nu ți-o amintești?
            </Link>
          </p>
          <div>
            <FormField label="Parola nouă" type="password" autoComplete="new-password" value={form.password} error={errors.password}
              onChange={(e) => update('password', e.target.value)} />
            <PasswordStrength password={form.password} />
          </div>
          <FormField label="Confirmă parola nouă" type="password" autoComplete="new-password" value={form.confirm} error={errors.confirm}
            onChange={(e) => update('confirm', e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy}
              className="rounded-xl bg-accent-700 px-5 py-2.5 font-semibold text-white hover:bg-accent-600 disabled:cursor-wait disabled:opacity-70">
              {busy ? 'Se salvează…' : 'Salvează parola nouă'}
            </button>
            <button type="button" onClick={close} disabled={busy}
              className="rounded-xl border border-navy-200 px-5 py-2.5 font-semibold text-navy-800 hover:bg-navy-50">
              Renunță
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
