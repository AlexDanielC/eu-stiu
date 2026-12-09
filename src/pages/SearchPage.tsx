import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Difficulty } from '../types';
import { DifficultyBadge } from '../components/DifficultyBadge';
import { useContentVersion } from '../hooks/useContentVersion';
import { useLearner } from '../hooks/useLearner';
import { LessonRepository } from '../repositories/LessonRepository';
import {
  buildIndex, highlight, queryWords, search, STATUS_LABELS, type ItemStatus, type ItemType, type SearchFilters,
} from '../services/searchService';
import { difficultyLabels, pluralRo } from '../utils/format';

const TYPES: { id: ItemType; label: string; icon: string }[] = [
  { id: 'lectie', label: 'Lecții', icon: '📖' },
  { id: 'scenariu', label: 'Scenarii', icon: '🎯' },
];
const DIFFICULTIES: Difficulty[] = ['usor', 'mediu', 'avansat'];
const STATUSES: { id: ItemStatus; label: string }[] = [
  { id: 'nou', label: 'Noi' },
  { id: 'in-curs', label: 'În curs / de reluat' },
  { id: 'terminat', label: 'Terminate' },
];
const SUGGESTIONS = ['fum', 'gaz', 'cutremur', 'tigaie', 'stingător'];

/** Parametrii din adresă (ca o căutare să poată fi trimisă ca link): q, categorie, tip, dificultate, status. */
function readFilters(params: URLSearchParams): SearchFilters {
  const pick = <T extends string>(key: string, allowed: readonly T[]): T | null => {
    const value = params.get(key);
    return value && (allowed as readonly string[]).includes(value) ? (value as T) : null;
  };
  return {
    query: params.get('q') ?? '',
    categorySlug: params.get('categorie'),
    type: pick('tip', TYPES.map((t) => t.id)),
    difficulty: pick('dificultate', DIFFICULTIES),
    status: pick('status', STATUSES.map((s) => s.id)),
  };
}

/** Căutare și filtre (etapa 6): rezultatele apar pe măsură ce scrii. */
export function SearchPage() {
  const { learnerId } = useLearner();
  const [params, setParams] = useSearchParams();
  const urlFilters = readFilters(params);
  // Textul căutat stă întâi în pagină (ca nicio literă tastată repede să nu se piardă), apoi trece în adresă.
  const [query, setQuery] = useState(urlFilters.query);
  const filters = { ...urlFilters, query };
  const categories = LessonRepository.getCategories();
  const contentVersion = useContentVersion();
  const index = useMemo(() => buildIndex(learnerId), [learnerId, contentVersion]);
  const hits = search(index, filters); // câteva zeci de elemente: rapid la fiecare literă
  const words = queryWords(filters.query);
  const activeFilters = [filters.categorySlug, filters.type, filters.difficulty, filters.status].filter(Boolean).length;

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  useEffect(() => {
    if (query === (params.get('q') ?? '')) return;
    const next = new URLSearchParams(params);
    if (query) next.set('q', query);
    else next.delete('q');
    setParams(next, { replace: true });
  }, [query, params, setParams]);

  const toggle = (key: string, value: string, current: string | null) => setParam(key, current === value ? null : value);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
      <header>
        <p className="text-sm font-bold uppercase tracking-wide text-accent-700">Caută</p>
        <h1 className="text-3xl font-extrabold text-navy-900 sm:text-4xl">Ce vrei să exersezi?</h1>
      </header>

      <form role="search" className="relative mt-5" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor="cautare" className="sr-only">Caută în lecții și scenarii</label>
        <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-5 top-1/2 h-6 w-6 -translate-y-1/2 text-navy-500" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
        </svg>
        <input id="cautare" type="search" value={filters.query} autoComplete="off" autoFocus
          onChange={(event) => setQuery(event.target.value)}
          placeholder="ex. fum, gaz, cutremur, tigaie…"
          className="w-full rounded-2xl border-2 border-navy-100 bg-white py-4 pl-14 pr-4 text-lg text-navy-900 shadow-sm outline-none transition placeholder:text-navy-300 focus:border-accent-500 focus:shadow-lg focus:shadow-accent-500/10" />
      </form>

      <div className="mt-5 space-y-3" aria-label="Filtre">
        <FilterRow label="Categorie">
          {categories.map((category) => (
            <Chip key={category.id} active={filters.categorySlug === category.slug} onClick={() => toggle('categorie', category.slug, filters.categorySlug)}>
              <span aria-hidden="true">{category.icon} </span>{category.title}
            </Chip>
          ))}
        </FilterRow>
        <FilterRow label="Tip">
          {TYPES.map((type) => (
            <Chip key={type.id} filter={`tip-${type.id}`} active={filters.type === type.id} onClick={() => toggle('tip', type.id, filters.type)}>
              <span aria-hidden="true">{type.icon} </span>{type.label}
            </Chip>
          ))}
        </FilterRow>
        <FilterRow label="Dificultate">
          {DIFFICULTIES.map((difficulty) => (
            <Chip key={difficulty} active={filters.difficulty === difficulty} onClick={() => toggle('dificultate', difficulty, filters.difficulty)}>
              {difficultyLabels[difficulty]}
            </Chip>
          ))}
        </FilterRow>
        <FilterRow label="Status">
          {STATUSES.map((status) => (
            <Chip key={status.id} active={filters.status === status.id} onClick={() => toggle('status', status.id, filters.status)}>
              {status.label}
            </Chip>
          ))}
        </FilterRow>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 pb-3">
        <p className="font-semibold text-navy-900" role="status" aria-live="polite">
          {hits.length === 0 ? 'Niciun rezultat' : pluralRo(hits.length, 'rezultat', 'rezultate')}
        </p>
        {(activeFilters > 0 || filters.query) && (
          <button type="button" onClick={() => { setQuery(''); setParams(new URLSearchParams(), { replace: true }); }}
            className="text-sm font-semibold text-accent-700 hover:underline">
            Șterge căutarea și filtrele
          </button>
        )}
      </div>

      {hits.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {hits.map(({ item, snippet }, i) => {
            const type = TYPES.find((t) => t.id === item.type);
            const done = item.status === 'terminat';
            return (
              <li key={`${item.type}-${item.id}`} className="motion-safe:animate-rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <Link to={item.to}
                  className="group flex gap-4 rounded-3xl border border-navy-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-accent-400 hover:shadow-md sm:p-5">
                  <span aria-hidden="true" className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${item.type === 'scenariu' ? 'bg-accent-50' : 'bg-navy-50'}`}>
                    {type?.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span className="uppercase tracking-wide text-navy-700">{item.type === 'scenariu' ? 'Scenariu' : 'Lecție'} · {item.category.icon} {item.category.title}</span>
                      <DifficultyBadge difficulty={item.difficulty} />
                      {item.status !== 'nou' && (
                        <span className={`rounded-full px-2.5 py-0.5 ${done ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {done ? '✓ ' : ''}{STATUS_LABELS[item.type][item.status]}
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-lg font-bold text-navy-900 group-hover:text-accent-700" data-testid="rezultat-titlu">
                      <Highlighted text={item.title} words={words} />
                    </span>
                    <span className="mt-1 block text-sm text-navy-700"><Highlighted text={snippet} words={words} /></span>
                  </span>
                  <span aria-hidden="true" className="self-center text-xl font-bold text-navy-300 transition group-hover:translate-x-1 group-hover:text-accent-600">→</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-6 rounded-3xl border border-dashed border-navy-200 bg-white p-8 text-center">
          <p className="text-4xl" aria-hidden="true">🔎</p>
          <p className="mt-2 font-semibold text-navy-900">Nu am găsit nimic{filters.query ? ` pentru „${filters.query}”` : ''}.</p>
          <p className="mt-1 text-sm text-navy-700">
            {activeFilters > 0 ? 'Încearcă să scoți unul dintre filtre sau ' : 'Încearcă '}alt cuvânt, de exemplu:
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((word) => (
              <button key={word} type="button" onClick={() => setQuery(word)}
                className="rounded-full bg-navy-50 px-3 py-1 text-sm font-semibold text-navy-800 hover:bg-accent-50 hover:text-accent-700">
                {word}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function FilterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2" role="group" aria-label={label}>
      <span className="shrink-0 text-sm font-semibold text-navy-700 sm:w-24">{label}</span>
      {/* pe telefon: un singur rând, derulat lateral */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">{children}</div>
    </div>
  );
}

function Chip({ active, onClick, children, filter }: { active: boolean; onClick: () => void; children: ReactNode; filter?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} data-filter={filter}
      className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-semibold transition ${active
        ? 'border-navy-900 bg-navy-900 text-white shadow-sm'
        : 'border-navy-100 bg-white text-navy-800 hover:border-accent-400 hover:text-accent-700'}`}>
      {active && <span aria-hidden="true">✓ </span>}{children}
    </button>
  );
}

function Highlighted({ text, words }: { text: string; words: string[] }) {
  return (
    <>
      {highlight(text, words).map((part, i) => (part.match
        ? <mark key={i} className="rounded-sm bg-accent-100 text-inherit">{part.text}</mark>
        : <span key={i}>{part.text}</span>))}
    </>
  );
}
