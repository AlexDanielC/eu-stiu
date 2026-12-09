import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Category } from '../../types';
import { EditorActions, EditorFrame } from '../../components/admin/EditorFrame';
import { EditorMessage, EditorSection, issueFor, TextAreaField, TextField } from '../../components/admin/editorUi';
import { EmojiPicker } from '../../components/admin/EmojiPicker';
import { useContentEditor, type ContentEditorOptions } from '../../components/admin/useContentEditor';
import { BadgeMedal, LockedBadge } from '../../components/progress/BadgeGrid';
import { categoryBadgeHow } from '../../services/badgeService';
import { draftIssues, LIMITS, slugInput, slugify } from '../../services/contentValidation';
import { formatContentCount } from '../../utils/format';
import {
  categoryPublishIssues, contentInCategory, duplicateCategory, emptyCategory, isLive, withBadgeId,
} from '../../services/editorService';

const OPTIONS: ContentEditorOptions<Category> = {
  kind: 'category',
  path: 'categorii',
  tab: 'categorii',
  list: (content) => content.categories,
  create: () => emptyCategory(),
  duplicate: duplicateCategory,
  prepare: (item, content, saved) => withBadgeId(
    { ...item, slug: item.slug.replace(/-+$/, ''), title: item.title.trim(), description: item.description.trim(), icon: item.icon.trim() },
    saved?.badge?.id,
    content,
  ),
  publishIssues: categoryPublishIssues,
  draftIssues: (item, content) => draftIssues(
    item, new Set(content.categories.filter((entry) => entry.id !== item.id).map((entry) => entry.data.slug)), 'o categorie'),
  blockLeave: (item, content, action) => {
    const inside = contentInCategory(content, item.id, action === 'remove');
    if (inside.length === 0) return null;
    const live = inside.filter(isLive).length;
    if (action === 'remove') return `Categoria mai are ${inside.length} elemente create în editor (și în arhivă). Mută-le în altă categorie sau șterge-le întâi.`;
    if (live === 0 && action === 'archive') return `Categoria mai are ${inside.length} ciorne. Mută-le în altă categorie sau arhivează-le întâi.`;
    if (live === 0) return null; // doar ciorne înăuntru: retragerea nu ascunde nimic de pe site
    return `Categoria are ${live} elemente publicate. Retrage-le sau mută-le întâi, altfel ar dispărea de pe site fără să-ți dai seama.`;
  },
};

/** Editorul unei categorii (etapa 7): titlu, adresă, descriere, iconiță și insigna ei (nume + emoji), cu previzualizare. */
export function CategoryEditorPage() {
  const editor = useContentEditor(OPTIONS);
  const { item, status, content, readOnly, issues, update } = editor;
  // Adresa urmează titlul până când e modificată de mână (doar cât timp categoria nu a fost publicată).
  const [slugTouched, setSlugTouched] = useState(false);

  if (editor.loadError) return <EditorMessage title="Nu am putut încărca editorul">{editor.loadError}</EditorMessage>;
  if (editor.missing) return <EditorMessage title="Categoria nu există">Poate a fost ștearsă. <Link to="/admin?tab=categorii" className="font-semibold text-accent-700 underline">Înapoi la panou</Link></EditorMessage>;
  if (!item || !content) return <EditorMessage title="Se încarcă editorul…" />;

  const slugLocked = status === 'published' || status === 'project' || status === 'archived';
  const autoSlug = !slugTouched && !slugLocked && (status === 'new' || !editor.saved);
  const setTitle = (title: string) => update((current) => ({ ...current, title, ...(autoSlug ? { slug: slugify(title) } : {}) }));
  const badge = item.badge ?? { id: '', title: '', icon: '🏅' };
  const setBadge = (change: Partial<typeof badge>) => update((current) => ({ ...current, badge: { ...badge, ...change } }));
  const inside = contentInCategory(content, item.id);
  const live = <T extends { categoryId: string }>(list: { status: string; data: T }[]) =>
    list.filter((entry) => (entry.status === 'project' || entry.status === 'published') && entry.data.categoryId === item.id).length;
  const scenarioCount = live(content.scenarios);
  const lessonCount = live(content.lessons);

  return (
    <EditorFrame
      title={item.title.trim() || 'Categorie nouă'}
      kindLabel="Categorie"
      tab="categorii"
      status={status}
      dirty={editor.dirty}
      notice={editor.notice}
      issues={issues}
      issuesTitle={editor.issuesTitle}
      unsaved={editor.unsaved}
      actions={(
        <EditorActions status={status} busy={editor.busy} dirty={editor.dirty} noun="categoria" actions={editor.actions}
          liveHref={status === 'project' || status === 'published' ? `/categorii/${item.slug}` : undefined} />
      )}
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <EditorSection title="Despre categorie">
            <TextField field="title" label="Titlu" value={item.title} onChange={setTitle} disabled={readOnly}
              max={LIMITS.categoryTitle.max} error={issueFor(issues, 'title')} placeholder="ex. Inundații" />
            <TextField field="slug" label="Adresa pe site" value={item.slug} disabled={readOnly || slugLocked}
              onChange={(slug) => { setSlugTouched(true); update((current) => ({ ...current, slug: slugInput(slug) })); }}
              hint={slugLocked && !readOnly
                ? 'Adresa nu se mai schimbă după publicare (linkurile trimise altora ar înceta să meargă).'
                : `Pagina va fi: /categorii/${item.slug || '…'}`}
              error={issueFor(issues, 'slug')} />
            <TextAreaField field="description" label="Descriere" value={item.description} disabled={readOnly}
              onChange={(description) => update((current) => ({ ...current, description }))}
              max={LIMITS.description.max} error={issueFor(issues, 'description')}
              hint="Apare pe cardul categoriei: una-două propoziții despre ce învață utilizatorul." />
            <EmojiPicker field="icon" label="Iconița categoriei" value={item.icon} disabled={readOnly}
              onChange={(icon) => update((current) => ({ ...current, icon }))} error={issueFor(issues, 'icon')} />
          </EditorSection>

          <EditorSection title="Insigna categoriei"
            description="Opțional. Se câștigă rezolvând toate scenariile și terminând toate lecțiile din categorie. Fără nume, categoria nu are insignă.">
            <TextField field="badge.title" label="Numele insignei" value={badge.title} disabled={readOnly}
              onChange={(title) => setBadge({ title })} max={LIMITS.badgeTitle.max}
              error={issueFor(issues, 'badge.title')} placeholder="ex. Stăpân pe ape"
              hint="Un nume scurt și memorabil, ca „Stăpân pe foc” sau „Pregătit la cutremur”." />
            <EmojiPicker field="badge.icon" label="Emoji-ul insignei" value={badge.icon} disabled={readOnly}
              onChange={(icon) => setBadge({ icon })} error={issueFor(issues, 'badge.icon')} />
          </EditorSection>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start" aria-label="Previzualizare">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Previzualizare</h2>
          <div className="rounded-3xl border border-navy-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold text-navy-500">Cardul din „Categorii”</p>
            <div className="mt-3 flex flex-col rounded-2xl border border-navy-100 bg-white p-6 shadow-sm" data-testid="previzualizare-card">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50 text-2xl" aria-hidden="true">{item.icon || '❔'}</span>
              <p className="mt-4 text-lg font-bold text-navy-900">{item.title || 'Titlul categoriei'}</p>
              <p className="mt-2 text-sm leading-relaxed text-navy-700">{item.description || 'Descrierea apare aici.'}</p>
              <p className="mt-4 text-sm font-semibold text-accent-700">{formatContentCount(scenarioCount, lessonCount)} <span aria-hidden="true">→</span></p>
            </div>
          </div>
          <div className="rounded-3xl border border-navy-100 bg-white p-5 shadow-sm" data-testid="previzualizare-insigna">
            <p className="text-xs font-semibold text-navy-500">Insigna din „Progresul meu”</p>
            {badge.title.trim() ? (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <BadgeMedal icon={badge.icon || '❔'} title={badge.title} how={categoryBadgeHow(item.title || 'categorie')}>✓ câștigată</BadgeMedal>
                <LockedBadge icon={badge.icon || '❔'} title={badge.title} how="încă blocată" />
              </div>
            ) : (
              <p className="mt-3 text-sm text-navy-700">Scrie un nume ca să vezi insigna.</p>
            )}
            <p className="mt-3 text-xs text-navy-500">
              Apare în „Progresul meu” când categoria e publicată și are cel puțin un scenariu sau o lecție publicată.
            </p>
          </div>
          {status !== 'new' && status !== 'project' && (
            <p className="text-sm text-navy-700">
              Conținut din editor în această categorie: <strong>{inside.length}</strong>
              {inside.length > 0 && <> ({inside.filter(isLive).length} publicate)</>}.
            </p>
          )}
        </aside>
      </div>
    </EditorFrame>
  );
}
