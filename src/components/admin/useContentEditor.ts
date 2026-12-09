import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { Category, Lesson, Scenario } from '../../types';
import { AdminContentRepository } from '../../repositories/AdminContentRepository';
import type { ContentKind, ContentStatus } from '../../repositories/contentStore';
import type { Issue } from '../../services/contentValidation';
import type { EditorContent, EditorItem, ItemStatus } from '../../services/editorService';
import { useEditorContent, useNotice, useUnsavedGuard } from './editorUi';

type Editable = Category | Scenario | Lesson;

/** Starea în editor: „new” = încă nesalvat. */
export type EditorStatus = ItemStatus | 'new';

export interface ContentEditorOptions<T extends Editable> {
  kind: ContentKind;
  /** Segmentul din adresă: „scenarii” / „categorii”. */
  path: string;
  /** Tab-ul din panou la care se întoarce după ștergere. */
  tab: string;
  list: (content: EditorContent) => EditorItem<T>[];
  create: (content: EditorContent) => T;
  duplicate: (item: T, content: EditorContent) => T;
  /** Ultimele retușuri înainte de salvare (ex. id-ul insignei). */
  prepare: (item: T, content: EditorContent, saved: T | null) => T;
  /** Ce lipsește pentru publicare. */
  publishIssues: (item: T, content: EditorContent) => Issue[];
  /** Ce lipsește pentru o ciornă. */
  draftIssues: (item: T, content: EditorContent) => Issue[];
  /** Motiv pentru care elementul nu poate ieși de pe site (retras / arhivat) sau nu poate fi șters; null = se poate. */
  blockLeave?: (item: T, content: EditorContent, action: 'unpublish' | 'archive' | 'remove') => string | null;
}

/**
 * Logica comună a editoarelor (scenarii, categorii; lecțiile în etapa 7b): încărcarea elementului
 * (nou, duplicat cu ?din=…, existent), salvarea ca ciornă, publicarea, retragerea, arhivarea,
 * restaurarea și ștergerea definitivă, plus avertismentul pentru modificări nesalvate.
 */
export function useContentEditor<T extends Editable>(options: ContentEditorOptions<T>) {
  const { id = 'nou' } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const { content, error: loadError, refresh } = useEditorContent();

  const [item, setItem] = useState<T | null>(null);
  const [status, setStatus] = useState<EditorStatus>('new');
  const [saved, setSaved] = useState<T | null>(null);
  const [savedJson, setSavedJson] = useState('');
  const [issues, setIssues] = useState<Issue[]>([]);
  const [issuesTitle, setIssuesTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);
  const [notice, showNotice] = useNotice();
  // Formularul se încarcă o singură dată pentru fiecare adresă (nu la fiecare reîmprospătare a listei).
  const loadedKey = useRef<string | null>(null);
  const location = useLocation();

  const sourceId = search.get('din');
  const key = `${id}|${sourceId ?? ''}`;

  // Elementul de editat se alege o singură dată pentru fiecare adresă (nu la fiecare reîmprospătare a listei).
  useEffect(() => {
    if (!content || loadedKey.current === key) return;
    loadedKey.current = key;
    setIssues([]);
    setMissing(false);
    const all = options.list(content);
    if (id === 'nou') {
      const source = sourceId ? all.find((entry) => entry.id === sourceId) : undefined;
      const fresh = source ? options.duplicate(source.data, content) : options.create(content);
      setItem(fresh);
      setStatus('new');
      setSaved(null);
      setSavedJson(source ? '' : JSON.stringify(fresh));
      return;
    }
    const existing = all.find((entry) => entry.id === id);
    if (!existing) {
      setMissing(true);
      setItem(null);
      return;
    }
    setItem(structuredClone(existing.data));
    setStatus(existing.status);
    setSaved(existing.status === 'project' ? null : existing.data);
    setSavedJson(JSON.stringify(existing.data));
  }, [content, key, id, sourceId, options]);

  // Mesajul venit odată cu adresa nouă, după prima salvare.
  useEffect(() => {
    const message = (location.state as { notice?: string } | null)?.notice;
    if (message) showNotice(message);
  }, [location.state, showNotice]);

  const dirty = item !== null && status !== 'project' && status !== 'archived' && JSON.stringify(item) !== savedJson;
  const unsaved = useUnsavedGuard(dirty);

  const update = useCallback((change: (current: T) => T) => {
    setItem((current) => (current ? change(current) : current));
  }, []);

  /** Rezultatul unei salvări reușite: elementul salvat devine noul „punct de plecare”. */
  const afterSave = useCallback(async (data: T, newStatus: ContentStatus, message: string) => {
    setItem(data);
    setSaved(data);
    setSavedJson(JSON.stringify(data));
    setStatus(newStatus);
    setIssues([]);
    if (id === 'nou') {
      // Prima salvare: pagina trece pe adresa elementului (și se încarcă de acolo); mesajul merge cu ea.
      navigate(`/admin/${options.path}/${data.id}`, { replace: true, state: { notice: message } });
      return;
    }
    showNotice(message);
    await refresh();
  }, [id, navigate, options.path, refresh, showNotice]);

  const run = useCallback(async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  }, [busy]);

  const fail = useCallback((title: string, list: Issue[]) => {
    setIssuesTitle(title);
    setIssues(list);
  }, []);

  const save = useCallback((target: ContentStatus) => run(async () => {
    if (!item || !content) return;
    const prepared = options.prepare(item, content, saved);
    const problems = target === 'published' ? options.publishIssues(prepared, content) : options.draftIssues(prepared, content);
    if (problems.length) {
      fail(target === 'published' ? 'Înainte de publicare, mai trebuie:' : 'Ciorna nu se poate salva încă:', problems);
      return;
    }
    const result = await AdminContentRepository.save(options.kind, prepared, target);
    if (!result.ok) {
      fail('Nu s-a salvat:', [{ field: '', message: result.error }]);
      return;
    }
    const message = target === 'draft'
      ? 'Ciorna a fost salvată. Doar adminii o văd.'
      : status === 'published' ? 'Modificările sunt publicate pe site.' : 'Publicat! Apare acum pe site.';
    await afterSave(prepared, target, message);
  }), [afterSave, content, fail, item, options, run, saved, status]);

  const changeStatus = useCallback((target: ContentStatus, action: 'unpublish' | 'archive' | null, message: string) => run(async () => {
    if (!item || !content || status === 'new' || status === 'project') return;
    const blocked = action && options.blockLeave?.(item, content, action);
    if (blocked) {
      fail('Nu se poate încă:', [{ field: '', message: blocked }]);
      return;
    }
    const result = await AdminContentRepository.setStatus(item.id, target);
    if (!result.ok) {
      fail('Nu s-a putut schimba starea:', [{ field: '', message: result.error }]);
      return;
    }
    setStatus(target);
    setIssues([]);
    showNotice(message);
    await refresh();
  }), [content, fail, item, options, refresh, run, showNotice, status]);

  const remove = useCallback(() => run(async () => {
    if (!item || !content) return;
    const blocked = options.blockLeave?.(item, content, 'remove');
    if (blocked) {
      fail('Nu se poate șterge:', [{ field: '', message: blocked }]);
      return;
    }
    const result = await AdminContentRepository.remove(item.id);
    if (!result.ok) {
      fail('Nu s-a putut șterge:', [{ field: '', message: result.error ?? 'Ștergerea a eșuat.' }]);
      return;
    }
    navigate(`/admin?tab=${options.tab}`, { replace: true, state: { notice: 'Elementul a fost șters definitiv.' } });
  }), [content, fail, item, navigate, options, run]);

  const actions = useMemo(() => ({
    saveDraft: () => save('draft'),
    publish: () => save('published'),
    unpublish: () => changeStatus('draft', 'unpublish', 'Retras de pe site. A redevenit ciornă.'),
    archive: () => changeStatus('archived', 'archive', 'Arhivat. Nu mai apare pe site; îl poți restaura oricând.'),
    restore: () => changeStatus('draft', null, 'Restaurat ca ciornă.'),
    remove,
    duplicate: () => item && navigate(`/admin/${options.path}/nou?din=${item.id}`),
  }), [changeStatus, item, navigate, options.path, remove, save]);

  return {
    content, loadError, item, status, saved, update, dirty, busy, issues, issuesTitle, notice, missing, actions, unsaved,
    readOnly: status === 'project' || status === 'archived',
  };
}
