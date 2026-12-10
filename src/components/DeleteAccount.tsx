import { startTransition, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth';

/** „Șterge contul și toate datele” (decizia 27), cu o confirmare înainte. */
export function DeleteAccount() {
  const { deleteAccount, logout } = useAuth();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setBusy(true);
    setError(null);
    const result = await deleteAccount();
    setBusy(false);
    // Navigarea și ieșirea în aceeași tranziție (altfel /cont ar redirecționa întâi la autentificare).
    if (result.ok) startTransition(() => { navigate('/', { replace: true }); logout(); });
    else setError(result.error);
  }

  return (
    <section aria-labelledby="sterge-cont-titlu" className="mt-12 rounded-3xl border border-rose-200 bg-white p-5">
      <h2 id="sterge-cont-titlu" className="text-lg font-bold text-navy-900">Șterge contul</h2>
      <p className="mt-1 text-sm text-navy-700">
        Se șterg definitiv contul și toate datele lui: progresul la lecții, rezultatele la scenarii, rundele, insignele și Planul meu.
      </p>
      {!confirming ? (
        <button type="button" onClick={() => setConfirming(true)}
          className="mt-4 rounded-xl border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50">
          Șterge contul și toate datele
        </button>
      ) : (
        <div className="mt-4 rounded-2xl bg-rose-50 p-4 motion-safe:animate-pop" role="alertdialog" aria-labelledby="sterge-cont-confirmare">
          <p id="sterge-cont-confirmare" className="font-semibold text-rose-900">Sigur? Ștergerea nu mai poate fi anulată.</p>
          {error && <p className="mt-2 text-sm font-medium text-rose-700" role="alert">{error}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={handleDelete} disabled={busy}
              className="rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-60">
              {busy ? 'Se șterge…' : 'Da, șterge definitiv'}
            </button>
            <button type="button" onClick={() => { setConfirming(false); setError(null); }} disabled={busy}
              className="rounded-xl border border-navy-200 bg-white px-4 py-2 text-sm font-semibold text-navy-800 hover:bg-navy-50">
              Renunță
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
