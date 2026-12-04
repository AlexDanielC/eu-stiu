import { useSyncExternalStore } from 'react';
import { syncStatus } from '../repositories/userData';

/** Avertisment când datele contului nu se pot încărca sau salva (fără internet, server indisponibil). */
export function SyncBanner() {
  const status = useSyncExternalStore(syncStatus.subscribe, syncStatus.get);
  if (status === 'ok') return null;
  return (
    <div role="alert" className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-sm text-amber-900">
      <span aria-hidden="true">⚠️ </span>
      Nu ne-am putut conecta la server, așa că progresul tău s-ar putea să nu se salveze acum. Verifică internetul și reîncarcă pagina.
    </div>
  );
}
