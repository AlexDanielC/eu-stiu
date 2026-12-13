import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AuthCard } from '../components/AuthCard';
import { useAuth } from '../hooks/useAuth';

type Status = 'checking' | 'confirm' | 'invalid' | 'done';

/** Ce a adus linkul din email, citit o singură dată, la deschiderea paginii. */
function readLink() {
  const params = new URLSearchParams(window.location.search + window.location.hash.replace(/^#/, '&'));
  return { tokenHash: params.get('token_hash'), error: params.get('error') ?? params.get('error_code') };
}

/**
 * Pagina din linkul „Cere ștergerea datelor” (pagina de confidențialitate): verifică linkul (care deschide contul
 * respectiv), apoi cere o ultimă confirmare și șterge contul cu toate datele lui. Fără un link valid nu șterge nimic.
 */
export function DataDeletionPage() {
  const { user, openDeletionLink, deleteAccount, logout } = useAuth();
  const navigate = useNavigate();
  const link = useRef(readLink());
  const started = useRef(false);
  const [status, setStatus] = useState<Status>(() => (link.current.tokenHash ? 'checking' : 'invalid'));
  const [linkError, setLinkError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Codul din link e de unică folosință: o singură verificare, chiar dacă React rulează efectul de două ori.
    if (started.current) return;
    started.current = true;
    if (window.location.search || window.location.hash) navigate('/stergere-date', { replace: true });
    const { tokenHash } = link.current;
    if (!tokenHash) return;
    void openDeletionLink(tokenHash).then((result) => {
      if (result.ok) setStatus('confirm');
      else { setLinkError(result.error); setStatus('invalid'); }
    });
  }, [navigate, openDeletionLink]);

  // Adresa contului deschis de link, păstrată și după ștergere (pentru mesajul final).
  useEffect(() => { if (user) setEmail(user.email); }, [user]);

  async function handleDelete() {
    setBusy(true);
    setError(null);
    const result = await deleteAccount();
    setBusy(false);
    if (!result.ok) { setError(result.error); return; }
    setStatus('done');
    logout();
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
      <AuthCard title="Linkul nu mai merge" subtitle="Nu s-a șters nimic. Poți cere oricând un link nou.">
        <div className="text-center text-6xl motion-safe:animate-bounce-in" aria-hidden="true">⌛</div>
        <p className="mt-4 text-center text-navy-900" role="alert">
          {linkError ?? (link.current.error
            ? 'Linkul a expirat sau a fost deja folosit.'
            : 'Pagina asta se deschide din linkul primit pe email, după ce ceri ștergerea datelor.')}
        </p>
        <p className="mt-2 text-center text-sm text-navy-700">Un link merge o singură dată, timp de o oră.</p>
        <Link to="/confidentialitate#stergere" className="mt-6 block rounded-xl bg-accent-700 px-5 py-3 text-center font-semibold text-white hover:bg-accent-600">
          Cere un link nou
        </Link>
      </AuthCard>
    );
  }

  if (status === 'done') {
    return (
      <AuthCard title="Datele au fost șterse" subtitle="Îți mulțumim că ai folosit „Eu Știu!”.">
        <div className="relative mx-auto flex h-24 w-24 items-center justify-center" aria-hidden="true">
          <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-navy-900 text-3xl font-bold text-white shadow-lg motion-safe:animate-bounce-in">✓</span>
        </div>
        <p className="mt-6 text-center text-navy-900" role="status">
          Contul{email ? <> <strong className="[overflow-wrap:anywhere]">{email}</strong></> : ''} și toate datele lui au fost șterse definitiv.
        </p>
        <p className="mt-2 text-center text-sm text-navy-700">
          Lecțiile rămân deschise oricui, și fără cont. Dacă vrei, îți poți face oricând un cont nou.
        </p>
        <Link to="/" className="mt-6 block rounded-xl bg-accent-700 px-5 py-3 text-center font-semibold text-white hover:bg-accent-600">
          Mergi la pagina principală
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Ștergerea datelor" subtitle="Un ultim pas: confirmă că vrei să ștergi contul.">
      <p className="rounded-2xl bg-navy-50 p-4 text-center text-navy-900">
        Contul: <strong className="[overflow-wrap:anywhere]">{email}</strong>
      </p>
      <p className="mt-4 text-sm text-navy-800">
        Se șterg <strong>definitiv</strong> contul și toate datele lui: progresul la lecții, rezultatele la scenarii,
        rundele, insignele și Planul meu.
      </p>
      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-950">
        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-rose-700" checked={understood}
          onChange={(e) => setUnderstood(e.target.checked)} />
        <span>Înțeleg că ștergerea nu mai poate fi anulată și că datele nu mai pot fi recuperate.</span>
      </label>
      {error && <p className="mt-3 text-sm font-medium text-rose-700" role="alert">{error}</p>}
      <button type="button" onClick={handleDelete} disabled={!understood || busy}
        className="mt-5 w-full rounded-xl bg-rose-700 px-5 py-3 font-semibold text-white hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-50">
        {busy ? 'Se șterge…' : 'Șterge definitiv contul și datele'}
      </button>
      <Link to="/cont" className="mt-3 block rounded-xl border border-navy-200 px-5 py-3 text-center font-semibold text-navy-800 hover:bg-navy-50">
        M-am răzgândit, păstrez contul
      </Link>
    </AuthCard>
  );
}
