import { useId, useState, type FormEvent } from 'react';
import { RELATIONS } from '../../data/plan';
import { planStore } from '../../services/planStore';
import type { PlanContact, Relation } from '../../types/plan';
import { generateId } from '../../utils/crypto';
import { formatPhone, sanitizePhone, telHref, validatePhone } from '../../utils/phone';

const OTHER = { id: 'altul' as Relation, label: 'Altcineva', color: 'bg-navy-600' };
const relationOf = (id: Relation) => RELATIONS.find((r) => r.id === id) ?? OTHER;

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0] ?? '';
  const last = words[words.length - 1] ?? '';
  if (!first) return '?';
  return (words.length === 1 ? first.slice(0, 2) : (first[0] ?? '') + (last[0] ?? '')).toUpperCase();
}

/** Primul contact principal, apoi ordinea adăugării. */
export function sortedContacts(contacts: PlanContact[]): PlanContact[] {
  return [...contacts].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
}

function Avatar({ contact, size = 'h-12 w-12 text-base' }: { contact: Pick<PlanContact, 'name' | 'relation'>; size?: string }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full font-bold text-white shadow-sm ${size} ${relationOf(contact.relation).color}`}>
      {initials(contact.name)}
    </span>
  );
}

/** 112 — mereu primul, fix, cu puls (nu se poate șterge). */
function Emergency112() {
  return (
    <a href="tel:112" className="flex items-center gap-4 rounded-2xl bg-navy-900 p-4 text-white shadow-sm hover:bg-navy-800">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent-500 text-lg font-extrabold text-navy-950 motion-safe:animate-pulse-ring">
        112
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">Numărul unic de urgență</span>
        <span className="block text-sm text-navy-100">Pompieri, ambulanță, poliție · apel gratuit</span>
      </span>
      <span className="text-sm font-semibold text-accent-400" aria-hidden="true">📞 Sună</span>
    </a>
  );
}

interface Draft { name: string; relation: Relation; phone: string }
const EMPTY: Draft = { name: '', relation: 'familie', phone: '' };

function ContactForm({ initial, onSave, onCancel, onDelete, submitLabel }: {
  initial: Draft; onSave: (draft: Draft) => void; onCancel?: () => void; onDelete?: () => void; submitLabel: string;
}) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const hintId = useId();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = validatePhone(draft.phone);
    setError(problem);
    if (problem) return;
    onSave({ ...draft, name: draft.name.trim(), phone: formatPhone(draft.phone) });
    if (!onCancel) setDraft(EMPTY);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3 rounded-2xl border border-dashed border-navy-200 bg-white p-4">
      <div className="flex items-center gap-3">
        <Avatar contact={{ name: draft.name || '+', relation: draft.relation }} />
        <div className="grid flex-1 gap-2 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-navy-900">
            Nume sau poreclă <span className="font-normal text-navy-500">(opțional)</span>
            <input value={draft.name} maxLength={80} onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="ex. Mama, Vecina de la 3"
              className="mt-1 w-full rounded-xl border border-navy-200 px-3 py-2 font-normal outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-100" />
          </label>
          <label className="block text-sm font-semibold text-navy-900">
            Telefon
            <input value={draft.phone} maxLength={22} type="tel" inputMode="tel" autoComplete="off"
              onChange={(e) => { setDraft({ ...draft, phone: sanitizePhone(e.target.value) }); setError(null); }}
              aria-invalid={error ? true : undefined} aria-describedby={hintId} placeholder="07xx xxx xxx"
              className={`mt-1 w-full rounded-xl border px-3 py-2 font-normal outline-none focus:ring-2 ${error ? 'border-rose-400 focus:ring-rose-200' : 'border-navy-200 focus:border-accent-500 focus:ring-accent-100'}`} />
          </label>
        </div>
      </div>
      {error
        ? <p className="text-sm font-medium text-rose-700" role="alert">{error}</p>
        : <p id={hintId} className="text-xs text-navy-500">Număr românesc (0722 123 456) sau din străinătate, cu prefixul țării (+49 151 2345 6789).</p>}
      <fieldset>
        <legend className="text-sm font-semibold text-navy-900">Cine e?</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {RELATIONS.map((relation) => (
            <label key={relation.id} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition ${
              draft.relation === relation.id ? 'border-navy-900 bg-navy-900 text-white' : 'border-navy-200 bg-white text-navy-800 hover:bg-navy-50'}`}>
              <input type="radio" name="relation" className="sr-only" checked={draft.relation === relation.id}
                onChange={() => setDraft({ ...draft, relation: relation.id })} />
              {relation.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="rounded-xl bg-accent-700 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-600">{submitLabel}</button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-xl border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-800 hover:bg-navy-50">
            Renunță
          </button>
        )}
        {onDelete && (
          <button type="button" onClick={onDelete} className="ml-auto rounded-xl px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50">
            🗑️ Șterge contactul
          </button>
        )}
      </div>
    </form>
  );
}

function ContactCard({ contact, onEdit }: { contact: PlanContact; onEdit: () => void }) {
  const relation = relationOf(contact.relation);
  const togglePrimary = () => planStore.update((plan) => ({
    ...plan,
    contacts: plan.contacts.map((c) => ({ ...c, isPrimary: c.id === contact.id ? !contact.isPrimary : false })),
  }));

  return (
    <li className={`flex items-center gap-3 rounded-2xl border bg-white p-3 shadow-sm motion-safe:animate-bounce-in ${contact.isPrimary ? 'border-accent-400 ring-2 ring-accent-100' : 'border-navy-100'}`}>
      <Avatar contact={contact} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold text-navy-900">
          {contact.name || 'Contact'}
          {contact.isPrimary && <span className="ml-2 hidden rounded-full bg-accent-100 px-2 py-0.5 text-xs font-bold text-accent-700 sm:inline">Principal</span>}
        </p>
        <p className="truncate text-sm text-navy-600">
          <span className="hidden sm:inline">{relation.label} · </span>
          <span className="whitespace-nowrap font-semibold text-navy-800">{contact.phone}</span>
        </p>
      </div>
      <div className="flex shrink-0 items-center">
        <a href={telHref(contact.phone)} className="grid h-10 w-10 place-items-center rounded-full bg-emerald-50 text-lg hover:bg-emerald-100" aria-label={`Sună ${contact.name || 'contactul'}`}>📞</a>
        <button type="button" onClick={togglePrimary} aria-pressed={contact.isPrimary}
          aria-label={contact.isPrimary ? 'Nu mai e contactul principal' : 'Fă-l contactul principal'}
          className={`grid h-10 w-10 place-items-center rounded-full text-lg hover:bg-accent-50 ${contact.isPrimary ? 'text-accent-500' : 'text-navy-300'}`}>
          {contact.isPrimary ? '★' : '☆'}
        </button>
        <button type="button" onClick={onEdit} aria-label={`Modifică sau șterge: ${contact.name || 'contactul'}`} className="grid h-10 w-10 place-items-center rounded-full text-navy-600 hover:bg-navy-50">✏️</button>
      </div>
    </li>
  );
}

/** Contactele de urgență: 112 fix, avatare colorate, apel cu o atingere, contact principal ⭐. */
export function ContactsEditor({ contacts }: { contacts: PlanContact[] }) {
  const [editing, setEditing] = useState<string | null>(null);

  const add = (draft: Draft) => planStore.update((plan) => ({
    ...plan,
    contacts: [...plan.contacts, { id: generateId(), ...draft, isPrimary: plan.contacts.length === 0 }],
  }));
  const save = (id: string, draft: Draft) => {
    planStore.update((plan) => ({ ...plan, contacts: plan.contacts.map((c) => (c.id === id ? { ...c, ...draft } : c)) }));
    setEditing(null);
  };

  return (
    <div className="space-y-3">
      <Emergency112 />
      {contacts.length > 0 && (
        <ul className="space-y-3" aria-label="Contactele tale">
          {sortedContacts(contacts).map((contact) => (editing === contact.id ? (
            <li key={contact.id}>
              <ContactForm initial={contact} submitLabel="Salvează" onSave={(draft) => save(contact.id, draft)} onCancel={() => setEditing(null)}
                onDelete={() => { planStore.update((plan) => ({ ...plan, contacts: plan.contacts.filter((c) => c.id !== contact.id) })); setEditing(null); }} />
            </li>
          ) : (
            <ContactCard key={contact.id} contact={contact} onEdit={() => setEditing(contact.id)} />
          )))}
        </ul>
      )}
      <ContactForm initial={EMPTY} submitLabel="+ Adaugă contactul" onSave={add} />
      <p className="text-xs text-navy-500">
        Recomandat de Fii Pregătit: o persoană de contact care locuiește în alt oraș, pe care o sună toți membrii familiei după o urgență și care vă poate pune în legătură.
      </p>
    </div>
  );
}
