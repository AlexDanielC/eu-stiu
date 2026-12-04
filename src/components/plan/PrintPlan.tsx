import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { HOME_SPOTS, MEETING_POINT_TYPES, RELATIONS } from '../../data/plan';
import type { Plan } from '../../types/plan';
import { formatDate } from '../../utils/format';
import { sortedContacts } from './ContactsEditor';

export type PrintMode = 'card' | 'full';

/**
 * Varianta de tipărit (în afara aplicației, prin portal): cardul de portofel la mărimea unui card bancar
 * sau tot planul pe A4. La tipărire se ascunde restul site-ului (vezi „#tiparire” în index.css).
 */
export function PrintPlan({ plan, mode, onDone }: { plan: Plan; mode: PrintMode; onDone: () => void }) {
  useEffect(() => {
    const done = () => onDone();
    window.addEventListener('afterprint', done);
    const timer = window.setTimeout(() => window.print(), 50);
    return () => { window.clearTimeout(timer); window.removeEventListener('afterprint', done); };
  }, [onDone]);

  const contacts = sortedContacts(plan.contacts);
  const relation = (id: string) => RELATIONS.find((r) => r.id === id)?.label ?? '';
  const point = (type: string) => plan.meetingPoints.find((p) => p.type === type);

  return createPortal(
    <div id="tiparire" className={mode === 'card' ? 'tiparire-card' : 'tiparire-a4'}>
      {mode === 'card' ? (
        <div className="card-portofel">
          <p className="card-titlu"><strong>Eu Știu!</strong> · Planul meu de urgență <span className="card-112">112</span></p>
          <div className="card-coloane">
            <div>
              <p className="card-eticheta">Contacte</p>
              {contacts.slice(0, 4).map((c) => <p key={c.id}>{c.isPrimary ? '★ ' : ''}{c.name || relation(c.relation)}: <strong>{c.phone}</strong></p>)}
            </div>
            <div>
              <p className="card-eticheta">Ne întâlnim la</p>
              {MEETING_POINT_TYPES.map((t) => <p key={t.id}>{t.title}: <strong>{point(t.id)?.label ?? '—'}</strong>{point(t.id)?.locality ? `, ${point(t.id)?.locality}` : ''}</p>)}
            </div>
          </div>
          <p className="card-nota">Decupează pe contur și păstrează cardul în portofel.</p>
        </div>
      ) : (
        <article>
          <h1>Planul de urgență al familiei</h1>
          <p className="nota">Eu Știu! · actualizat {formatDate(plan.updatedAt)} · În caz de urgență sunați la <strong>112</strong>.</p>
          <h2>Contacte</h2>
          <table><tbody>
            <tr><td>Urgențe (pompieri, ambulanță, poliție)</td><td><strong>112</strong></td></tr>
            {contacts.map((c) => <tr key={c.id}><td>{c.isPrimary ? '★ ' : ''}{c.name || 'Contact'} ({relation(c.relation)})</td><td><strong>{c.phone}</strong></td></tr>)}
          </tbody></table>
          <h2>Puncte de întâlnire</h2>
          {MEETING_POINT_TYPES.map((t) => {
            const p = point(t.id);
            return <p key={t.id}><strong>{t.title}:</strong> {p ? `${p.label}${[p.address, p.locality, p.county].filter(Boolean).length ? ` — ${[p.address, p.locality, p.county].filter(Boolean).join(', ')}` : ''}` : '—'}</p>;
          })}
          <h2>Casa mea</h2>
          <table><tbody>
            {HOME_SPOTS.map((s) => <tr key={s.id}><td>{s.title}</td><td>{plan.home[s.id] || '—'}</td></tr>)}
          </tbody></table>
          <h2>Rucsacul de urgență</h2>
          <table><tbody>
            {plan.kitItems.map((i) => (
              <tr key={i.id}>
                <td>{i.checked ? '☑' : '☐'} {i.name}</td>
                <td>{i.quantity}</td>
                <td>{i.expiresAt ? `expiră ${formatDate(i.expiresAt)}` : ''}</td>
              </tr>
            ))}
          </tbody></table>
          {plan.notes.trim() && (<><h2>Note</h2><p className="note-libere">{plan.notes}</p></>)}
          <p className="nota">Exersați planul împreună de două ori pe an. Informațiile au scop educativ și nu înlocuiesc instruirea oficială.</p>
        </article>
      )}
    </div>,
    document.body,
  );
}
