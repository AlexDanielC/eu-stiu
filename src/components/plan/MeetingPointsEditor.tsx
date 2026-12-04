import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { MEETING_POINT_TYPES, PLAN_SOURCE } from '../../data/plan';
import { LocalityRepository, type County, type Locality } from '../../repositories/LocalityRepository';
import { planStore } from '../../services/planStore';
import type { MeetingPoint, MeetingPointType } from '../../types/plan';
import { generateId } from '../../utils/crypto';

const MeetingMap = lazy(() => import('./MeetingMap'));

const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Căutarea unei adrese (OpenStreetMap Nominatim) — doar la apăsarea butonului, cu nota de confidențialitate. */
async function searchAddress(query: string): Promise<{ lat: number; lng: number } | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ro&accept-language=ro&q=${encodeURIComponent(query)}`;
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(String(response.status));
  const results = (await response.json()) as { lat: string; lon: string }[];
  return results[0] ? { lat: Number(results[0].lat), lng: Number(results[0].lon) } : null;
}

export function mapsLink(point: MeetingPoint): string | null {
  if (point.lat === null || point.lng === null) return null;
  return `https://www.google.com/maps/search/?api=1&query=${point.lat.toFixed(6)},${point.lng.toFixed(6)}`;
}

function LocalityField({ countySlug, value, onPick }: {
  countySlug: string; value: string; onPick: (locality: Locality) => void;
}) {
  const [all, setAll] = useState<Locality[]>([]);
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setAll([]);
    setFailed(false);
    if (!countySlug) return;
    let active = true;
    LocalityRepository.getLocalities(countySlug).then((list) => { if (active) setAll(list); }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [countySlug]);
  useEffect(() => setQuery(value), [value]);

  const matches = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return all.slice(0, 8);
    const starts = all.filter(([name]) => fold(name).startsWith(q));
    const contains = all.filter(([name]) => !fold(name).startsWith(q) && fold(name).includes(q));
    return [...starts, ...contains].slice(0, 8);
  }, [all, query]);

  return (
    <div className="relative">
      <label className="block text-sm font-semibold text-navy-900">
        Localitatea
        <input value={query} disabled={!countySlug} role="combobox" aria-expanded={open && matches.length > 0} aria-autocomplete="list"
          placeholder={countySlug ? 'Scrie primele litere…' : 'Alege întâi județul'}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          className="mt-1 w-full rounded-xl border border-navy-200 bg-white px-3 py-2 font-normal outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-100 disabled:bg-navy-50" />
      </label>
      {failed && <p className="mt-1 text-sm text-rose-700">Lista localităților nu s-a putut încărca. Verifică internetul.</p>}
      {open && matches.length > 0 && (
        <ul role="listbox" className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-navy-100 bg-white py-1 shadow-lg">
          {matches.map((locality) => (
            <li key={`${locality[0]}-${locality[1]}`} role="option" aria-selected={locality[0] === value}>
              <button type="button" onMouseDown={(e) => e.preventDefault()}
                onClick={() => { onPick(locality); setQuery(locality[0]); setOpen(false); }}
                className="block w-full px-3 py-2 text-left text-navy-900 hover:bg-accent-50">
                {locality[0]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PointForm({ type, initial, onDone }: { type: MeetingPointType; initial?: MeetingPoint; onDone: () => void }) {
  const meta = MEETING_POINT_TYPES.find((t) => t.id === type)!;
  const [counties, setCounties] = useState<County[]>([]);
  const [draft, setDraft] = useState<MeetingPoint>(initial ?? {
    id: generateId(), type, label: '', county: '', locality: '', address: '', lat: null, lng: null,
  });
  const [view, setView] = useState({ key: 'start', zoom: initial?.lat ? 17 : 13 });
  const [search, setSearch] = useState<{ busy: boolean; message: string | null }>({ busy: false, message: null });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { LocalityRepository.getCounties().then(setCounties).catch(() => setCounties([])); }, []);
  const countySlug = counties.find((c) => c.name === draft.county)?.slug ?? '';
  const onMove = useCallback((lat: number, lng: number) => setDraft((d) => ({ ...d, lat, lng })), []);

  async function handleSearch() {
    setSearch({ busy: true, message: null });
    try {
      const found = await searchAddress([draft.address, draft.locality, draft.county, 'România'].filter(Boolean).join(', '));
      if (found) {
        setDraft((d) => ({ ...d, ...found }));
        setView({ key: `search-${Date.now()}`, zoom: 17 });
        setSearch({ busy: false, message: 'Am găsit adresa. Mută marcajul dacă locul exact e altul.' });
      } else setSearch({ busy: false, message: 'Nu am găsit adresa. Mută marcajul direct pe hartă.' });
    } catch {
      setSearch({ busy: false, message: 'Căutarea nu a mers acum. Mută marcajul direct pe hartă.' });
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!draft.label.trim()) { setError('Scrie ce loc e (ex. „Parcul din fața blocului”).'); return; }
    planStore.update((plan) => ({
      ...plan,
      meetingPoints: [...plan.meetingPoints.filter((p) => p.id !== draft.id && p.type !== type), { ...draft, label: draft.label.trim() }],
    }));
    onDone();
  }

  const input = 'mt-1 w-full rounded-xl border border-navy-200 bg-white px-3 py-2 font-normal outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-100';
  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3 motion-safe:animate-rise">
      <label className="block text-sm font-semibold text-navy-900">
        Ce loc e?
        <input value={draft.label} maxLength={120} placeholder={meta.example} aria-invalid={error ? true : undefined}
          onChange={(e) => { setDraft({ ...draft, label: e.target.value }); setError(null); }} className={input} />
      </label>
      {error && <p className="text-sm font-medium text-rose-700" role="alert">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-navy-900">
          Județul
          <select value={draft.county} className={input}
            onChange={(e) => setDraft({ ...draft, county: e.target.value, locality: '', lat: null, lng: null })}>
            <option value="">Alege județul</option>
            {counties.map((c) => <option key={c.slug} value={c.name}>{c.name}</option>)}
          </select>
        </label>
        <LocalityField countySlug={countySlug} value={draft.locality} onPick={([name, lat, lng]) => {
          setDraft((d) => ({ ...d, locality: name, lat, lng }));
          setView({ key: `loc-${name}-${lat}`, zoom: 14 });
        }} />
      </div>
      <label className="block text-sm font-semibold text-navy-900">
        Adresa sau un reper <span className="font-normal text-navy-500">(opțional)</span>
        <input value={draft.address} maxLength={200} placeholder="ex. Str. Florilor 10, lângă fântână"
          onChange={(e) => setDraft({ ...draft, address: e.target.value })} className={input} />
      </label>
      {draft.lat !== null && draft.lng !== null && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-navy-900">📍 Trage marcajul (sau atinge harta) pe locul exact</p>
            {draft.address.trim() && (
              <button type="button" onClick={handleSearch} disabled={search.busy}
                className="rounded-full border border-navy-200 bg-white px-3 py-1 text-xs font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-60">
                {search.busy ? 'Caut…' : '🔎 Găsește adresa pe hartă'}
              </button>
            )}
          </div>
          {draft.address.trim() && (
            <p className="text-xs text-navy-500">Opțional: căutarea trimite adresa scrisă la OpenStreetMap. Mutarea marcajului nu trimite nimic.</p>
          )}
          {search.message && <p className="text-sm text-navy-700" role="status">{search.message}</p>}
          <Suspense fallback={<div className="grid h-64 place-items-center rounded-2xl bg-navy-50 text-sm text-navy-600">Se încarcă harta…</div>}>
            <MeetingMap lat={draft.lat} lng={draft.lng} zoom={view.zoom} viewKey={view.key} emoji={meta.icon}
              onMove={onMove} label={`Harta pentru punctul „${meta.title}”`} />
          </Suspense>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="rounded-xl bg-accent-700 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-600">Salvează punctul</button>
        <button type="button" onClick={onDone} className="rounded-xl border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-800 hover:bg-navy-50">Renunță</button>
      </div>
    </form>
  );
}

function PointCard({ type, point }: { type: (typeof MEETING_POINT_TYPES)[number]; point?: MeetingPoint }) {
  const [editing, setEditing] = useState(false);
  const remove = () => planStore.update((plan) => ({ ...plan, meetingPoints: plan.meetingPoints.filter((p) => p.type !== type.id) }));
  const link = point ? mapsLink(point) : null;

  return (
    <section className={`rounded-3xl border p-5 ${point ? 'border-emerald-200 bg-white' : 'border-dashed border-navy-200 bg-white/70'}`} aria-label={type.title}>
      <div className="flex items-start gap-3">
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl ${point ? 'bg-emerald-100' : 'bg-navy-50'}`} aria-hidden="true">{type.icon}</span>
        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-navy-900">{type.title} {point && <span className="text-emerald-700">✓</span>}</h3>
          {point ? (
            <div className="motion-safe:animate-pop">
              <p className="font-semibold text-navy-800">{point.label}</p>
              <p className="text-sm text-navy-600">{[point.address, point.locality, point.county].filter(Boolean).join(', ') || 'Fără adresă'}</p>
            </div>
          ) : (
            <p className="text-sm text-navy-700">{type.hint}</p>
          )}
        </div>
      </div>
      {editing ? (
        <PointForm type={type.id} initial={point} onDone={() => setEditing(false)} />
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => setEditing(true)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${point ? 'border border-navy-200 text-navy-800 hover:bg-navy-50' : 'bg-accent-700 text-white hover:bg-accent-600'}`}>
            {point ? 'Modifică' : '+ Alege locul'}
          </button>
          {link && <a href={link} target="_blank" rel="noreferrer" className="rounded-xl border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-800 hover:bg-navy-50">🗺️ Deschide în hărți</a>}
          {point && <button type="button" onClick={remove} className="rounded-xl px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50">Șterge</button>}
        </div>
      )}
    </section>
  );
}

/** Cele două puncte de întâlnire: liste județ → localitate + hartă cu marcaj mutabil. */
export function MeetingPointsEditor({ points }: { points: MeetingPoint[] }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-navy-700">
        Fii Pregătit recomandă două locuri de întâlnire, cunoscute de toată familia
        (<a href={PLAN_SOURCE.url} target="_blank" rel="noreferrer" className="font-semibold text-accent-700 hover:underline">ghidul oficial</a>).
        Faceți împreună drumul până acolo, mai ales cu copiii.
      </p>
      {MEETING_POINT_TYPES.map((type) => (
        <PointCard key={type.id} type={type} point={points.find((p) => p.type === type.id)} />
      ))}
    </div>
  );
}
