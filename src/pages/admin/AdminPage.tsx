import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Category } from '../../types';
import { StatusPill, useEditorContent, useNotice } from '../../components/admin/editorUi';
import { AdminContentRepository } from '../../repositories/AdminContentRepository';
import { fold } from '../../services/searchService';
import { STATUS_LABELS, type EditorContent, type EditorItem, type ItemStatus } from '../../services/editorService';
import { difficultyLabels, formatDateTime } from '../../utils/format';

type Tab = 'scenarii' | 'lectii' | 'categorii';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'scenarii', label: 'Scenarii', icon: '⏱️' },
  { id: 'lectii', label: 'Lecții', icon: '📖' },
  { id: 'categorii', label: 'Categorii', icon: '🗂️' },
];
const STATUS_FILTERS: (ItemStatus | 'toate')[] = ['toate', 'project', 'draft', 'published', 'archived'];

/**
 * Panoul de administrare (etapa 7): cifre, butoanele „+ … nou” și listele de conținut, cu căutare și filtre.
 * Conținutul din proiect apare cu eticheta „Din proiect” (se poate doar duplica); cel din editor se editează.
 */
export function AdminPage() {
  const { content, error, refresh } = useEditorContent();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.some((item) => item.id === params.get('tab')) ? params.get('tab') : 'scenarii') as Tab;
  const location = useLocation();
  const [notice, showNotice] = useNotice();

  useEffect(() => {
    const message = (location.state as { notice?: string } | null)?.notice;
    if (message) showNotice(message);
  }, [location.state, showNotice]);

  const setTab = (next: Tab) => setParams({ tab: next }, { replace: true });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-accent-700">Administrare</p>
      <h1 className="mt-1 text-3xl font-bold text-navy-900">Panou de administrare</h1>
      <p className="mt-2 max-w-3xl text-navy-700">
        Creează scenarii și categorii noi. Ce publici apare imediat pe site, iar scorul de pregătire, insignele și căutarea le includ automat.
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/admin/scenarii/nou" className="rounded-xl bg-accent-700 px-5 py-3 font-semibold text-white shadow-sm hover:bg-accent-600">+ Scenariu nou</Link>
        <Link to="/admin/categorii/nou" className="rounded-xl bg-navy-900 px-5 py-3 font-semibold text-white shadow-sm hover:bg-navy-700">+ Categorie nouă</Link>
        <span className="inline-flex items-center gap-2 rounded-xl border border-dashed border-navy-300 px-5 py-3 font-semibold text-navy-500" title="Editorul de lecții vine în etapa 7b">
          + Lecție nouă <span className="rounded-full bg-navy-100 px-2 py-0.5 text-xs text-navy-700">în curând</span>
        </span>
      </div>

      <p role="status" aria-live="polite" className="empty:hidden">
        {notice && <span className="mt-4 inline-block rounded-xl bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-900">✓ {notice}</span>}
      </p>

      {error && (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900" role="alert">
          {error} <button type="button" onClick={() => void refresh()} className="ml-2 font-semibold underline">Mai încearcă</button>
        </div>
      )}
      {!content && !error && <p className="mt-8 text-navy-700" role="status">Se încarcă conținutul…</p>}

      {content && (
        <>
          <Stats content={content} />
          <div className="mt-8 flex gap-1 overflow-x-auto border-b border-navy-100" role="tablist" aria-label="Tipul de conținut">
            {TABS.map((item) => (
              <button key={item.id} type="button" role="tab" id={`tab-${item.id}`} aria-selected={tab === item.id} aria-controls="panou-continut"
                onClick={() => setTab(item.id)}
                className={`-mb-px shrink-0 border-b-2 px-4 py-2.5 font-semibold ${tab === item.id ? 'border-accent-600 text-navy-900' : 'border-transparent text-navy-700 hover:text-navy-900'}`}>
                <span aria-hidden="true">{item.icon}</span> {item.label}
              </button>
            ))}
          </div>
          <div id="panou-continut" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-5">
            {tab === 'scenarii' && <ContentList kind="scenarii" content={content} />}
            {tab === 'lectii' && <ContentList kind="lectii" content={content} />}
            {tab === 'categorii' && <CategoryList content={content} onReordered={refresh} />}
          </div>
        </>
      )}
    </div>
  );
}

// ——— Cifre ———

function Stats({ content }: { content: EditorContent }) {
  const all = [...content.scenarios, ...content.lessons, ...content.categories];
  const live = (list: EditorItem<unknown>[]) => list.filter((item) => item.status === 'project' || item.status === 'published').length;
  const stats = [
    { label: 'Scenarii pe site', value: live(content.scenarios) },
    { label: 'Lecții pe site', value: live(content.lessons) },
    { label: 'Categorii pe site', value: live(content.categories) },
    { label: 'Ciorne', value: all.filter((item) => item.status === 'draft').length },
    { label: 'În arhivă', value: all.filter((item) => item.status === 'archived').length },
  ];
  return (
    <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" data-testid="cifre-admin">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-2xl border border-navy-100 bg-white p-4 shadow-sm">
          <dt className="text-sm text-navy-700">{stat.label}</dt>
          <dd className="mt-1 text-3xl font-extrabold text-navy-900">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// ——— Scenarii / lecții ———

interface Row {
  id: string;
  title: string;
  status: ItemStatus;
  category: Category | undefined;
  details: string;
  updatedAt: string | null;
  editHref: string | null;
}

function ContentList({ kind, content }: { kind: 'scenarii' | 'lectii'; content: EditorContent }) {
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<ItemStatus | 'toate'>('toate');
  const categories = new Map(content.categories.map((item) => [item.id, item.data]));

  const rows: Row[] = kind === 'scenarii'
    ? content.scenarios.map((item) => ({
      id: item.id, title: item.data.title || 'Fără titlu', status: item.status, category: categories.get(item.data.categoryId),
      details: `${difficultyLabels[item.data.difficulty] ?? ''} · ${item.data.options?.length ?? 0} variante`,
      updatedAt: item.updatedAt, editHref: `/admin/scenarii/${item.id}`,
    }))
    : content.lessons.map((item) => ({
      id: item.id, title: item.data.title || 'Fără titlu', status: item.status, category: categories.get(item.data.categoryId),
      details: `${difficultyLabels[item.data.difficulty] ?? ''} · ${item.data.chapters?.length ?? 0} capitole`,
      updatedAt: item.updatedAt, editHref: null,
    }));

  const words = fold(query.trim()).split(/\s+/).filter(Boolean);
  const visible = rows.filter((row) => (!categoryId || row.category?.id === categoryId)
    && (status === 'toate' || row.status === status)
    && words.every((word) => fold(row.title).includes(word)));

  return (
    <div>
      <Filters query={query} onQuery={setQuery} status={status} onStatus={setStatus} label={kind === 'scenarii' ? 'scenarii' : 'lecții'}>
        <label className="text-sm">
          <span className="sr-only">Categoria</span>
          <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}
            className="w-full rounded-xl border border-navy-200 bg-white px-3 py-2.5 sm:w-auto">
            <option value="">Toate categoriile</option>
            {content.categories.map((item) => <option key={item.id} value={item.id}>{item.data.icon} {item.data.title || 'fără titlu'}</option>)}
          </select>
        </label>
      </Filters>
      {kind === 'lectii' && (
        <p className="mt-3 rounded-2xl border border-navy-100 bg-navy-50 p-3 text-sm text-navy-800">
          📖 Editorul de lecții (capitole din blocuri, imagini) vine în etapa următoare (7b). Până atunci, aici vezi lecțiile existente.
        </p>
      )}
      <p className="mt-4 text-sm text-navy-700" aria-live="polite">{visible.length} din {rows.length}</p>
      <ul className="mt-2 divide-y divide-navy-100 rounded-2xl border border-navy-100 bg-white" data-testid="lista-admin">
        {visible.map((row) => <ContentRowView key={row.id} row={row} kind={kind} />)}
        {visible.length === 0 && <li className="p-6 text-center text-navy-700">Nimic nu se potrivește filtrelor.</li>}
      </ul>
    </div>
  );
}

function ContentRowView({ row, kind }: { row: Row; kind: 'scenarii' | 'lectii' }) {
  return (
    <li className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:gap-4" data-testid="rand-admin" data-id={row.id}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {row.editHref
            ? <Link to={row.editHref} className="font-semibold text-navy-900 hover:text-accent-700 hover:underline">{row.title}</Link>
            : <span className="font-semibold text-navy-900">{row.title}</span>}
          <StatusPill status={row.status} />
        </div>
        <p className="mt-0.5 text-sm text-navy-700">
          {row.category ? `${row.category.icon} ${row.category.title}` : 'Fără categorie'} · {row.details}
          {row.updatedAt && <> · modificat {formatDateTime(row.updatedAt)}</>}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        {row.status === 'project' && kind === 'scenarii' && (
          <Link to={`/admin/scenarii/nou?din=${row.id}`} className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-semibold text-navy-800 hover:bg-navy-50">
            Duplică în editor
          </Link>
        )}
        {row.status !== 'project' && row.editHref && (
          <Link to={row.editHref} className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-semibold text-navy-800 hover:bg-navy-50">
            {row.status === 'archived' ? 'Deschide' : 'Editează'}
          </Link>
        )}
      </div>
    </li>
  );
}

function Filters({ query, onQuery, status, onStatus, label, children }: {
  query: string; onQuery: (value: string) => void; status: ItemStatus | 'toate'; onStatus: (value: ItemStatus | 'toate') => void;
  label: string; children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <label className="flex-1 sm:min-w-64">
        <span className="sr-only">Caută în {label}</span>
        <input type="search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder={`Caută în ${label}…`}
          className="w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-100" />
      </label>
      {children}
      <label className="text-sm">
        <span className="sr-only">Starea</span>
        <select value={status} onChange={(event) => onStatus(event.target.value as ItemStatus | 'toate')}
          className="w-full rounded-xl border border-navy-200 bg-white px-3 py-2.5 sm:w-auto">
          {STATUS_FILTERS.map((value) => <option key={value} value={value}>{value === 'toate' ? 'Toate stările' : STATUS_LABELS[value]}</option>)}
        </select>
      </label>
    </div>
  );
}

// ——— Categorii (cu reordonare) ———

function CategoryList({ content, onReordered }: { content: EditorContent; onReordered: () => Promise<void> }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<ItemStatus | 'toate'>('toate');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const fromEditor = useMemo(() => content.categories.filter((item) => item.status !== 'project' && item.status !== 'archived'), [content]);
  const [order, setOrder] = useState(() => fromEditor.map((item) => item.id));
  useEffect(() => { setOrder(fromEditor.map((item) => item.id)); }, [fromEditor]);

  const counts = (categoryId: string) => {
    const live = (list: EditorItem<{ categoryId: string }>[]) =>
      list.filter((item) => item.data.categoryId === categoryId && (item.status === 'project' || item.status === 'published')).length;
    return `${live(content.scenarios)} scenarii · ${live(content.lessons)} lecții pe site`;
  };

  const words = fold(query.trim()).split(/\s+/).filter(Boolean);
  const matches = (item: EditorItem<Category>) => (status === 'toate' || item.status === status)
    && words.every((word) => fold(item.data.title).includes(word));
  const filtering = words.length > 0 || status !== 'toate';

  async function move(ids: string[]) {
    setOrder(ids);
    setSaving(true);
    const ok = await AdminContentRepository.reorder(ids);
    setSaving(false);
    setMessage(ok ? 'Ordinea a fost salvată.' : 'Ordinea nu s-a putut salva. Mai încearcă.');
    await onReordered();
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    void move(arrayMove(order, order.indexOf(String(active.id)), order.indexOf(String(over.id))));
  }

  const byId = new Map(content.categories.map((item) => [item.id, item]));
  const project = content.categories.filter((item) => item.status === 'project' && matches(item));
  const sortable = order.flatMap((id) => byId.get(id) ?? []).filter(matches);
  const archived = content.categories.filter((item) => item.status === 'archived' && matches(item));

  return (
    <div>
      <Filters query={query} onQuery={setQuery} status={status} onStatus={setStatus} label="categorii" />
      <p className="mt-4 text-sm text-navy-700">
        Pe site, categoriile din editor apar după cele din proiect, în ordinea de mai jos. Trage de ⠿ sau folosește săgețile ca să le reordonezi.
      </p>
      <p role="status" aria-live="polite" className="text-sm font-semibold text-emerald-800">{saving ? 'Se salvează ordinea…' : message}</p>
      <ul className="mt-2 divide-y divide-navy-100 rounded-2xl border border-navy-100 bg-white" data-testid="lista-admin">
        {project.map((item) => (
          <CategoryRow key={item.id} item={item} counts={counts(item.id)} />
        ))}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={sortable.map((item) => item.id)} strategy={verticalListSortingStrategy}>
            {sortable.map((item) => {
              const index = order.indexOf(item.id);
              return (
                <SortableCategoryRow key={item.id} item={item} counts={counts(item.id)} disabled={filtering || saving}
                  onUp={index > 0 ? () => void move(arrayMove(order, index, index - 1)) : undefined}
                  onDown={index < order.length - 1 ? () => void move(arrayMove(order, index, index + 1)) : undefined} />
              );
            })}
          </SortableContext>
        </DndContext>
        {archived.map((item) => <CategoryRow key={item.id} item={item} counts={counts(item.id)} />)}
        {project.length + sortable.length + archived.length === 0 && <li className="p-6 text-center text-navy-700">Nimic nu se potrivește filtrelor.</li>}
      </ul>
    </div>
  );
}

function CategoryInfo({ item, counts }: { item: EditorItem<Category>; counts: string }) {
  const href = `/admin/categorii/${item.id}`;
  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">
        <span aria-hidden="true" className="text-xl">{item.data.icon}</span>
        <Link to={href} className="font-semibold text-navy-900 hover:text-accent-700 hover:underline">{item.data.title || 'Fără titlu'}</Link>
        <StatusPill status={item.status} />
      </div>
      <p className="mt-0.5 text-sm text-navy-700">
        {counts}
        {item.data.badge ? <> · insigna {item.data.badge.icon} „{item.data.badge.title}”</> : ' · fără insignă'}
      </p>
    </div>
  );
}

function CategoryRow({ item, counts }: { item: EditorItem<Category>; counts: string }) {
  return (
    <li className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:gap-4" data-testid="rand-admin" data-id={item.id}>
      <span className="hidden w-8 sm:block" aria-hidden="true" />
      <CategoryInfo item={item} counts={counts} />
      <div className="flex shrink-0 gap-2">
        <Link to={item.status === 'project' ? `/admin/categorii/nou?din=${item.id}` : `/admin/categorii/${item.id}`}
          className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-semibold text-navy-800 hover:bg-navy-50">
          {item.status === 'project' ? 'Duplică în editor' : 'Deschide'}
        </Link>
      </div>
    </li>
  );
}

function SortableCategoryRow({ item, counts, disabled, onUp, onDown }: {
  item: EditorItem<Category>; counts: string; disabled: boolean; onUp?: () => void; onDown?: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, disabled });
  const title = item.data.title || 'Fără titlu';
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex flex-col gap-2 bg-white p-4 sm:flex-row sm:items-center sm:gap-4 ${isDragging ? 'relative z-10 shadow-lg' : ''}`}
      data-testid="rand-admin" data-id={item.id}>
      <button type="button" {...attributes} {...listeners} disabled={disabled} aria-label={`Mută „${title}” (trage sau folosește săgețile)`}
        className="hidden h-8 w-8 cursor-grab touch-none items-center justify-center rounded-lg text-navy-500 hover:bg-navy-50 disabled:cursor-not-allowed disabled:opacity-40 sm:flex">
        ⠿
      </button>
      <CategoryInfo item={item} counts={counts} />
      <div className="flex shrink-0 gap-2">
        <button type="button" onClick={onUp} disabled={disabled || !onUp} aria-label={`Mută „${title}” mai sus`}
          className="rounded-lg border border-navy-200 px-2.5 py-1.5 text-sm font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-40">↑</button>
        <button type="button" onClick={onDown} disabled={disabled || !onDown} aria-label={`Mută „${title}” mai jos`}
          className="rounded-lg border border-navy-200 px-2.5 py-1.5 text-sm font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-40">↓</button>
        <Link to={`/admin/categorii/${item.id}`} className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-semibold text-navy-800 hover:bg-navy-50">
          Editează
        </Link>
      </div>
    </li>
  );
}
