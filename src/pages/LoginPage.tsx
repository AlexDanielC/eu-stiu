import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { AuthCard, FormError, SubmitButton } from '../components/AuthCard';
import { FormField } from '../components/FormField';
import { GoogleButton, oauthErrorFromUrl } from '../components/GoogleButton';
import { useAuth } from '../hooks/useAuth';
import { validateEmail } from '../utils/validation';

function redirectTarget(state: unknown): string {
  if (state && typeof state === 'object' && 'from' in state && typeof state.from === 'string') return state.from;
  return '/cont';
}

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const target = redirectTarget(location.state);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(oauthErrorFromUrl);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={target} replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const found = { email: validateEmail(email), password: password ? null : 'Scrie parola.' };
    setErrors(found);
    if (found.email || found.password) return;

    setBusy(true);
    const result = await login(email, password);
    setBusy(false);
    if (result.ok) navigate(target, { replace: true });
    else setFormError(result.error);
  }

  return (
    <AuthCard title="Autentificare" subtitle="Bine ai revenit! Intră în cont ca să-ți continui progresul.">
      <GoogleButton returnPath={target} onError={setFormError} />
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormError message={formError} />
        <FormField label="Email" type="email" autoComplete="email" inputMode="email" value={email} error={errors.email}
          onChange={(e) => { setEmail(e.target.value); setErrors((c) => ({ ...c, email: null })); }} />
        <FormField label="Parolă" type="password" autoComplete="current-password" value={password} error={errors.password}
          onChange={(e) => { setPassword(e.target.value); setErrors((c) => ({ ...c, password: null })); }} />
        <p className="-mt-2 text-right text-sm">
          <Link to="/am-uitat-parola" state={{ email }} className="font-semibold text-accent-700 hover:underline">Am uitat parola</Link>
        </p>
        <SubmitButton busy={busy}>Intră în cont</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-navy-700">
        Nu ai cont?{' '}
        <Link to="/inregistrare" className="font-semibold text-accent-700 hover:underline">Creează unul gratuit</Link>
      </p>
    </AuthCard>
  );
}
