import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminContentRepository } from '../../repositories/AdminContentRepository';
import type { ContentRow } from '../../repositories/contentStore';
import type { Issue } from '../../services/contentValidation';
import { editorContent, STATUS_LABELS, type EditorContent, type ItemStatus } from '../../services/editorService';

/** Piesele comune ale editorului admin (etapa 7): câmpuri, stări, confirmări, încărcarea listei. */

// ——— Datele editorului ———

export function useEditorContent() {
  const [rows, setRows] = useState<ContentRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const result = await AdminContentRepository.list();
    if (result.ok) {
      setRows(result.rows);
      setError(null);
    } else {
      setError(result.error);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const content: EditorContent | null = rows ? editorContent(rows) : null;
  return { rows, content, error, refresh };
}

// ——— Starea unui element ———

const STATUS_STYLES: Record<ItemStatus, string> = {
  project: 'border-navy-200 bg-navy-50 text-navy-700',
  draft: 'border-amber-300 bg-amber-50 text-amber-900',
  published: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  archived: 'border-navy-200 bg-white text-navy-500',
};

const STATUS_ICONS: Record<ItemStatus, string> = { project: '📦', draft: '✏️', published: '✅', archived: '🗄️' };

export function StatusPill({ status }: { status: ItemStatus }) {
  return (
    <span data-status={status} className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status]}`}>
      <span aria-hidden="true">{STATUS_ICONS[status]}</span> {STATUS_LABELS[status]}
    </span>
  );
}

// ——— Câmpuri ———

export const fieldId = (field: string) => `camp-${field.replace(/\./g, '-')}`;

const inputClass = (invalid: boolean) =>
  `w-full rounded-xl border bg-white px-3.5 py-2.5 text-navy-950 outline-none transition placeholder:text-navy-300 focus:ring-2 disabled:bg-navy-50 disabled:text-navy-500 ${
    invalid ? 'border-rose-400 focus:ring-rose-200' : 'border-navy-200 focus:border-accent-500 focus:ring-accent-100'}`;

/** Mesajul de eroare al câmpului (doar după ce s-a încercat salvarea / publicarea). */
export function issueFor(issues: Issue[], field: string): string | undefined {
  return issues.find((issue) => issue.field === field)?.message;
}

interface BaseFieldProps {
  field: string;
  label: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  /** Câte caractere sunt permise (se afișează contorul). */
  max?: number;
}

function FieldShell({ field, label, hint, error, max, length, children }: BaseFieldProps & { length?: number; children: ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={fieldId(field)} className="block text-sm font-semibold text-navy-900">{label}</label>
        {max !== undefined && length !== undefined && (
          <span className={`text-xs ${length > max ? 'font-semibold text-rose-700' : 'text-navy-500'}`}>{length}/{max}</span>
        )}
      </div>
      <div className="mt-1">{children}</div>
      {hint && !error && <p id={`${fieldId(field)}-hint`} className="mt-1 text-xs text-navy-500">{hint}</p>}
      {error && <p id={`${fieldId(field)}-error`} className="mt-1 text-sm font-medium text-rose-700">{error}</p>}
    </div>
  );
}

const describedBy = (field: string, hint?: string, error?: string) =>
  [error ? `${fieldId(field)}-error` : null, hint ? `${fieldId(field)}-hint` : null].filter(Boolean).join(' ') || undefined;

export function TextField({ value, onChange, placeholder, inputMode, ...props }: BaseFieldProps & {
  value: string; onChange: (value: string) => void; placeholder?: string; inputMode?: 'text' | 'url' | 'numeric';
}) {
  return (
    <FieldShell {...props} length={value.length}>
      <input id={fieldId(props.field)} value={value} onChange={(event) => onChange(event.target.value)} disabled={props.disabled}
        placeholder={placeholder} inputMode={inputMode} aria-invalid={props.error ? true : undefined}
        aria-describedby={describedBy(props.field, props.hint, props.error)} className={inputClass(Boolean(props.error))} />
    </FieldShell>
  );
}

export function TextAreaField({ value, onChange, rows = 3, placeholder, ...props }: BaseFieldProps & {
  value: string; onChange: (value: string) => void; rows?: number; placeholder?: string;
}) {
  return (
    <FieldShell {...props} length={value.length}>
      <textarea id={fieldId(props.field)} value={value} onChange={(event) => onChange(event.target.value)} disabled={props.disabled}
        rows={rows} placeholder={placeholder} aria-invalid={props.error ? true : undefined}
        aria-describedby={describedBy(props.field, props.hint, props.error)} className={`${inputClass(Boolean(props.error))} resize-y leading-relaxed`} />
    </FieldShell>
  );
}

export function SelectField({ value, onChange, options, ...props }: BaseFieldProps & {
  value: string; onChange: (value: string) => void; options: { value: string; label: string }[];
}) {
  return (
    <FieldShell {...props}>
      <select id={fieldId(props.field)} value={value} onChange={(event) => onChange(event.target.value)} disabled={props.disabled}
        aria-invalid={props.error ? true : undefined} aria-describedby={describedBy(props.field, props.hint, props.error)}
        className={inputClass(Boolean(props.error))}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </FieldShell>
  );
}

/** O secțiune a formularului. */
export function EditorSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-navy-100 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-bold text-navy-900">{title}</h2>
      {description && <p className="mt-1 text-sm text-navy-700">{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

// ——— Ce mai lipsește ———

export function IssueList({ issues, title, onSelect }: { issues: Issue[]; title: string; onSelect?: (field: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus(); }, [issues]);
  if (issues.length === 0) return null;
  return (
    <div ref={ref} tabIndex={-1} role="alert" data-testid="probleme"
      className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900 outline-none">
      <p className="font-bold">{title}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
        {issues.map((issue, index) => (
          <li key={`${issue.field}-${index}`}>
            <a href={`#${fieldId(issue.field)}`} className="underline hover:no-underline"
              onClick={(event) => {
                event.preventDefault();
                onSelect?.(issue.field); // ex. editorul de lecții deschide capitolul și blocul
                window.setTimeout(() => {
                  const target = document.getElementById(fieldId(issue.field));
                  if (!target) return;
                  target.scrollIntoView({ block: 'center' });
                  target.focus({ preventScroll: true });
                }, 60);
              }}>
              {issue.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ——— Confirmare ———

export function ConfirmDialog({ open, title, children, confirmLabel, cancelLabel = 'Renunță', danger = false, onConfirm, onCancel }: {
  open: boolean; title: string; children: ReactNode; confirmLabel: string; cancelLabel?: string; danger?: boolean;
  onConfirm: () => void; onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); onCancel(); }}
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-3xl p-0 shadow-xl backdrop:bg-navy-950/50">
      <div className="p-6">
        <h2 id={titleId} className="text-xl font-bold text-navy-900">{title}</h2>
        <div className="mt-2 text-navy-800">{children}</div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className="rounded-xl border border-navy-200 px-4 py-2.5 font-semibold text-navy-800 hover:bg-navy-50">
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm}
            className={`rounded-xl px-4 py-2.5 font-semibold text-white ${danger ? 'bg-rose-700 hover:bg-rose-600' : 'bg-navy-900 hover:bg-navy-700'}`}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}

// ——— Modificări nesalvate ———

export interface UnsavedGuard {
  /** Adresa spre care voia să plece utilizatorul (dialogul e deschis); null = nimic în așteptare. */
  pending: string | null;
  stay: () => void;
  leave: () => void;
}

/**
 * Avertizează înainte de a pierde modificările. Orice link din site apăsat cât timp formularul are modificări
 * nesalvate deschide dialogul editorului („Rămâi” / „Ieși fără să salvezi”). La închiderea sau reîncărcarea
 * tab-ului, browserul permite doar mesajul lui (nu se poate înlocui cu unul din site).
 */
export function useUnsavedGuard(dirty: boolean): UnsavedGuard {
  const navigate = useNavigate();
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.('a[href]');
      if (!(link instanceof HTMLAnchorElement) || link.target === '_blank' || link.origin !== window.location.origin) return;
      if (link.pathname === window.location.pathname && link.search === window.location.search) return; // ancore în aceeași pagină
      const base = import.meta.env.BASE_URL.replace(/\/$/, '');
      if (!link.pathname.startsWith(base)) return;
      event.preventDefault();
      event.stopPropagation();
      setPending(link.pathname.slice(base.length) + link.search + link.hash || '/');
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, [dirty]);

  const stay = useCallback(() => setPending(null), []);
  const leave = useCallback(() => {
    const target = pending;
    setPending(null);
    if (target) navigate(target);
  }, [navigate, pending]);

  return { pending, stay, leave };
}

/** Dialogul „Ai modificări nesalvate”, în stilul site-ului. */
export function UnsavedDialog({ guard }: { guard: UnsavedGuard }) {
  return (
    <ConfirmDialog open={guard.pending !== null} title="Ai modificări nesalvate" confirmLabel="Ieși fără să salvezi"
      cancelLabel="Rămâi în editor" danger onConfirm={guard.leave} onCancel={guard.stay}>
      <p>Dacă ieși acum, ce ai schimbat de la ultima salvare se pierde. Rămâi ca să salvezi ciorna sau să publici.</p>
    </ConfirmDialog>
  );
}

/** Mesaj scurt după o acțiune („Ciorna a fost salvată.”), anunțat și cititoarelor de ecran. */
export function useNotice(): [string | null, (text: string) => void] {
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<number>();
  const show = useCallback((text: string) => {
    setNotice(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(null), 5000);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [notice, show];
}

/** Mesaj pe toată pagina (se încarcă / nu există / eroare). */
export function EditorMessage({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center" role={children ? undefined : 'status'}>
      <h1 className="text-2xl font-bold text-navy-900">{title}</h1>
      {children && <p className="mt-2 text-navy-700">{children}</p>}
    </div>
  );
}
