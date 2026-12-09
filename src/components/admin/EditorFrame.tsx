import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog, IssueList, StatusPill, UnsavedDialog, type UnsavedGuard } from './editorUi';
import type { EditorStatus } from './useContentEditor';

interface EditorActionsProps {
  status: EditorStatus;
  busy: boolean;
  dirty: boolean;
  /** „scenariul” / „categoria” — pentru texte. */
  noun: string;
  actions: {
    saveDraft: () => void;
    publish: () => void;
    unpublish: () => void;
    archive: () => void;
    restore: () => void;
    remove: () => void;
    duplicate: () => void;
  };
  /** Adresa pe site (pentru „Vezi pe site”), dacă elementul se vede pe site. */
  liveHref?: string;
}

const button = 'rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50';
const primary = `${button} bg-accent-700 text-white hover:bg-accent-600`;
const secondary = `${button} border border-navy-200 bg-white text-navy-800 hover:bg-navy-50`;
const quiet = `${button} text-navy-700 hover:bg-navy-50`;

/** Butoanele editorului, după starea elementului (ciornă / publicat / arhivat / din proiect). */
export function EditorActions({ status, busy, dirty, noun, actions, liveHref }: EditorActionsProps) {
  const [confirm, setConfirm] = useState<'archive' | 'remove' | null>(null);

  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="actiuni-editor">
      {status === 'project' && (
        <button type="button" className={primary} onClick={actions.duplicate}>📄 Duplică în editor</button>
      )}
      {(status === 'new' || status === 'draft') && (
        <>
          <button type="button" className={primary} disabled={busy} onClick={actions.publish}>🚀 Publică</button>
          <button type="button" className={secondary} disabled={busy} onClick={actions.saveDraft}>💾 Salvează ciorna</button>
        </>
      )}
      {status === 'published' && (
        <>
          <button type="button" className={primary} disabled={busy || !dirty} onClick={actions.publish}>💾 Salvează și publică</button>
          <button type="button" className={secondary} disabled={busy} onClick={actions.unpublish}>↩️ Retrage de pe site</button>
        </>
      )}
      {status === 'archived' && (
        <>
          <button type="button" className={primary} disabled={busy} onClick={actions.restore}>♻️ Restaurează</button>
          <button type="button" className={`${button} border border-rose-200 bg-white text-rose-800 hover:bg-rose-50`} disabled={busy}
            onClick={() => setConfirm('remove')}>🗑️ Șterge definitiv</button>
        </>
      )}
      {(status === 'draft' || status === 'published') && (
        <button type="button" className={quiet} disabled={busy} onClick={() => setConfirm('archive')}>🗄️ Arhivează</button>
      )}
      {(status === 'draft' || status === 'published') && (
        <button type="button" className={quiet} disabled={busy} onClick={actions.duplicate}>📄 Duplică</button>
      )}
      {liveHref && <Link to={liveHref} className={quiet}>👁️ Vezi pe site</Link>}
      {busy && <span className="text-sm text-navy-500" role="status">Se salvează…</span>}

      <ConfirmDialog open={confirm === 'archive'} title={`Arhivezi ${noun}?`} confirmLabel="Arhivează"
        onCancel={() => setConfirm(null)} onConfirm={() => { setConfirm(null); actions.archive(); }}>
        <p>Nu va mai apărea pe site. Progresul utilizatorilor nu se pierde: dacă îl restaurezi și îl publici din nou, rezultatele lor reapar.</p>
      </ConfirmDialog>
      <ConfirmDialog open={confirm === 'remove'} title={`Ștergi definitiv ${noun}?`} confirmLabel="Șterge definitiv" danger
        onCancel={() => setConfirm(null)} onConfirm={() => { setConfirm(null); actions.remove(); }}>
        <p>Acțiunea <strong>nu se poate anula</strong>. Dacă vrei doar să nu mai apară pe site, las-o în arhivă.</p>
      </ConfirmDialog>
    </div>
  );
}

interface EditorFrameProps {
  title: string;
  kindLabel: string;
  tab: string;
  status: EditorStatus;
  dirty: boolean;
  notice: string | null;
  issues: Parameters<typeof IssueList>[0]['issues'];
  issuesTitle: string;
  actions: ReactNode;
  unsaved: UnsavedGuard;
  /** Apăsarea unei probleme din listă (ex. deschide capitolul potrivit). */
  onIssue?: (field: string) => void;
  children: ReactNode;
}

/** Antetul comun al editoarelor: înapoi la listă, titlu, stare, mesaje, butoane. */
export function EditorFrame({ title, kindLabel, tab, status, dirty, notice, issues, issuesTitle, actions, unsaved, onIssue, children }: EditorFrameProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Link to={`/admin?tab=${tab}`} className="text-sm font-semibold text-accent-700 hover:underline">← Înapoi la panou</Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-accent-700">{kindLabel}</p>
        {status !== 'new' && <StatusPill status={status} />}
        {status === 'new' && <span className="rounded-full border border-dashed border-navy-300 px-2.5 py-0.5 text-xs font-semibold text-navy-700">Nesalvat</span>}
        {dirty && status !== 'new' && <span className="text-xs font-semibold text-amber-800" data-testid="nesalvat">● Modificări nesalvate</span>}
      </div>
      <h1 className="mt-1 break-words text-3xl font-bold text-navy-900">{title}</h1>
      {status === 'project' && (
        <p className="mt-3 max-w-3xl rounded-2xl border border-navy-100 bg-navy-50 p-4 text-sm text-navy-800">
          📦 Acest conținut face parte din proiect și nu se modifică de aici. Cu <strong>Duplică în editor</strong> obții o copie identică,
          pe care o poți schimba și publica.
        </p>
      )}
      {status === 'archived' && (
        <p className="mt-3 max-w-3xl rounded-2xl border border-navy-100 bg-navy-50 p-4 text-sm text-navy-800">
          🗄️ Este în arhivă și nu apare pe site. Restaurează-l ca să-l poți modifica și publica din nou.
        </p>
      )}
      <div className="sticky top-16 z-20 -mx-4 mt-4 border-b border-navy-100 bg-surface/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:backdrop-blur-none">
        {actions}
      </div>
      <p role="status" aria-live="polite" className="min-h-0 empty:hidden">
        {notice && <span className="mt-3 inline-block rounded-xl bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-900" data-testid="mesaj-editor">✓ {notice}</span>}
      </p>
      <div className="mt-4"><IssueList issues={issues} title={issuesTitle} onSelect={onIssue} /></div>
      <div className="mt-4">{children}</div>
      <UnsavedDialog guard={unsaved} />
    </div>
  );
}
