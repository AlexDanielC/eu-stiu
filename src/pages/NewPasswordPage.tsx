import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { AuthCard, FormError, SubmitButton } from '../components/AuthCard';
import { Confetti } from '../components/Confetti';
import { FormField } from '../components/FormField';
import { PasswordStrength } from '../components/PasswordStrength';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';
import { PASSWORD_MIN_LENGTH, validatePassword, validatePasswordConfirm } from '../utils/validation';

type Status = 'checking' | 'ready' | 'invalid' | 'done';

/** Ce a adus linkul din email, citit o singură dată, la deschiderea paginii. */
function readLink() {
  const params = new URLSearchParams(window.location.search + window.location.hash.replace(/^#/, '&'));
  return { tokenHash: params.get('token_hash'), code: params.get('code'), error: params.get('error') ?? params.get('error_code') };
}

/**
 * Pagina din linkul „Am uitat parola”: verifică linkul (care te și autentifică), apoi îți alegi parola nouă.
 * Fără un link valid, pagina nu permite schimbarea parolei (altfel oricine cu telefonul tău deblocat ar putea-o schimba).
 */
export function NewPasswordPage() {
  const { user, openRecoveryLink } = useAuth();
  const navigate = useNavigate();
  const link = useRef(readLink());
  const started = useRef(false);
  const [status, setStatus] = useState<Status>(() => {
    if (link.current.tokenHash) return 'checking';
    // Linkul cu „code” (șablonul standard Supabase) e schimbat pe sesiune de client înainte de afișarea paginii.
    if (link.current.code && user) return 'ready';
    return 'invalid';
  });
  const [linkError, setLinkError] = useState<string | null>(null);
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState<{ password?: string | null; confirm?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Codul din link e de unică folosință: o singură verificare, chiar dacă React rulează efectul de două ori.
    if (started.current) return;
    started.current = true;
    // Linkul nu rămâne în bara de adrese (și nici în istoric) după ce a fost folosit.
    if (window.location.search || window.location.hash) navigate('/parola-noua', { replace: true });
    const { tokenHash } = link.current;
    if (!tokenHash) return;
    void openRecoveryLink(tokenHash).then((result) => {
      if (result.ok) setStatus('ready');
      else { setLinkError(result.error); setStatus('invalid'); }
    });
  }, [navigate, openRecoveryLink]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const found = { password: validatePassword(form.password), confirm: validatePasswordConfirm(form.password, form.confirm) };
    setErrors(found);
    if (found.password || found.confirm) return;
    setBusy(true);
    const result = await authService.setPassword(form.password);
    setBusy(false);
    if (result.ok) setStatus('done');
    else setFormError(result.error);
  }

  if (status === 'checking') {
    return (
      <AuthCard title="Verificăm linkul…" subtitle="Durează doar o clipă.">
        <div className="flex justify-center py-6" role="status" aria-label="Se verifică linkul">
          <span className="h-10 w-10 rounded-full border-4 border-navy-100 border-t-accent-500 motion-safe:animate-spin" />
        </div>
      </AuthCard>
    );
  }

  if (status === 'invalid') {
    return (
      <AuthCard title="Linkul nu mai merge" subtitle="Nu-ți face griji, ceri unul nou în câteva secunde.">
        <div className="text-center text-6xl motion-safe:animate-bounce-in" aria-hidden="true">⌛</div>
        <p className="mt-4 text-center text-navy-900" role="alert">
          {linkError ?? (link.current.error
            ? 'Linkul a expirat sau a fost deja folosit.'
            : 'Pagina asta se deschide din linkul primit pe email, la „Am uitat parola”.')}
        </p>
        <p className="mt-2 text-center text-sm text-navy-700">Un link merge o singură dată, timp de o oră.</p>
        <Link to="/am-uitat-parola" className="mt-6 block rounded-xl bg-accent-700 px-5 py-3 text-center font-semibold text-white hover:bg-accent-600">
          Cere un link nou
        </Link>
        {user && (
          <p className="mt-4 text-center text-sm text-navy-700">
            Ești deja în cont? Schimbă parola din{' '}
            <Link to="/cont#parola" className="font-semibold text-accent-700 hover:underline">Contul meu</Link>.
          </p>
        )}
      </AuthCard>
    );
  }

  if (status === 'done') {
    return (
      <AuthCard title="Gata, parola e nouă!" subtitle="De acum intri în cont cu parola pe care tocmai ai ales-o.">
        <Confetti />
        <div className="relative mx-auto flex h-24 w-24 items-center justify-center" aria-hidden="true">
          <span className="absolute inset-0 rounded-full bg-emerald-100 motion-safe:animate-pulse-ring" />
          <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-3xl font-bold text-white shadow-lg motion-safe:animate-bounce-in">✓</span>
        </div>
        <p className="mt-6 text-center text-navy-900" role="status">
          Ești deja în cont{user ? `, ${user.name}` : ''}. Pe celelalte dispozitive te autentifici cu parola nouă.
        </p>
        <Link to="/cont" className="mt-6 block rounded-xl bg-accent-700 px-5 py-3 text-center font-semibold text-white hover:bg-accent-600">
          Mergi la contul meu
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Alege o parolă nouă" subtitle={user ? `Pentru contul ${user.email}.` : 'Pentru contul tău „Eu Știu!”.'}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormError message={formError} />
        <div>
          <FormField label="Parola nouă" type="password" autoComplete="new-password" value={form.password} error={errors.password}
            hint={form.password ? undefined : `Cel puțin ${PASSWORD_MIN_LENGTH} caractere.`} autoFocus
            onChange={(e) => { setForm((c) => ({ ...c, password: e.target.value })); setErrors((c) => ({ ...c, password: null })); }} />
          <PasswordStrength password={form.password} />
        </div>
        <FormField label="Confirmă parola nouă" type="password" autoComplete="new-password" value={form.confirm} error={errors.confirm}
          onChange={(e) => { setForm((c) => ({ ...c, confirm: e.target.value })); setErrors((c) => ({ ...c, confirm: null })); }} />
        <SubmitButton busy={busy}>Salvează parola</SubmitButton>
      </form>
    </AuthCard>
  );
}
