import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { AuthCard, FormError, SubmitButton } from '../components/AuthCard';
import { FormField } from '../components/FormField';
import { GoogleButton, oauthErrorFromUrl } from '../components/GoogleButton';
import { useAuth } from '../hooks/useAuth';
import {
  PASSWORD_MIN_LENGTH,
  validateEmail,
  validateName,
  validatePassword,
  validatePasswordConfirm,
} from '../utils/validation';

interface Errors {
  name?: string | null;
  email?: string | null;
  password?: string | null;
  confirm?: string | null;
  accepted?: string | null;
}

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(oauthErrorFromUrl);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/cont" replace />;

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: null }));
  }

  function validate(): Errors {
    return {
      name: validateName(form.name),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
      confirm: validatePasswordConfirm(form.password, form.confirm),
      accepted: accepted ? null : 'Trebuie să confirmi că ai citit mențiunea de mai sus.',
    };
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const found = validate();
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    setBusy(true);
    const result = await register({ name: form.name, email: form.email, password: form.password });
    setBusy(false);
    if (result.ok) navigate('/cont', { replace: true });
    else setFormError(result.error);
  }

  return (
    <AuthCard title="Creează cont" subtitle="Cu un cont îți salvezi progresul, scorul și Planul de urgență.">
      <GoogleButton returnPath="/cont" onError={setFormError}
        note={<>Continuând cu Google, confirmi că ai citit: informațiile de pe „Eu Știu!” au scop educativ și nu înlocuiesc instruirea oficială. În caz de urgență sunați la 112. Ești de acord și cu <Link to="/confidentialitate" className="font-semibold text-accent-700 hover:underline">Politica de confidențialitate</Link>.</>} />
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormError message={formError} />
        <FormField label="Nume" autoComplete="name" value={form.name} error={errors.name}
          onChange={(e) => update('name', e.target.value)} onBlur={() => form.name && setErrors((c) => ({ ...c, name: validateName(form.name) }))} />
        <FormField label="Email" type="email" autoComplete="email" inputMode="email" value={form.email} error={errors.email}
          onChange={(e) => update('email', e.target.value)} onBlur={() => form.email && setErrors((c) => ({ ...c, email: validateEmail(form.email) }))} />
        <FormField label="Parolă" type="password" autoComplete="new-password" value={form.password} error={errors.password}
          hint={`Cel puțin ${PASSWORD_MIN_LENGTH} caractere.`}
          onChange={(e) => update('password', e.target.value)} onBlur={() => form.password && setErrors((c) => ({ ...c, password: validatePassword(form.password) }))} />
        <FormField label="Confirmă parola" type="password" autoComplete="new-password" value={form.confirm} error={errors.confirm}
          onChange={(e) => update('confirm', e.target.value)} />

        <div>
          <p className="rounded-xl bg-navy-50 p-3 text-sm text-navy-800">
            Informațiile de pe „Eu Știu!” au scop educativ și nu înlocuiesc instruirea oficială. În caz de urgență sunați la 112.
            Contul tău se păstrează în siguranță online, așa că îl poți folosi de pe orice dispozitiv.
          </p>
          <label className="mt-3 flex items-start gap-3 text-sm text-navy-900">
            <input type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 accent-accent-600" checked={accepted}
              aria-invalid={errors.accepted ? true : undefined}
              onChange={(e) => { setAccepted(e.target.checked); setErrors((c) => ({ ...c, accepted: null })); }} />
            <span>Am citit și înțeleg mențiunea de mai sus.</span>
          </label>
          {errors.accepted && <p className="mt-1 text-sm font-medium text-rose-700">{errors.accepted}</p>}
        </div>

        <SubmitButton busy={busy}>Creează contul</SubmitButton>
        <p className="text-center text-xs text-navy-700">
          Creând contul, ești de acord cu{' '}
          <Link to="/confidentialitate" className="font-semibold text-accent-700 hover:underline">Politica de confidențialitate</Link>:
          ce date păstrăm și cum le ștergi.
        </p>
      </form>
      <p className="mt-6 text-center text-sm text-navy-700">
        Ai deja cont?{' '}
        <Link to="/autentificare" className="font-semibold text-accent-700 hover:underline">Autentifică-te</Link>
      </p>
    </AuthCard>
  );
}
