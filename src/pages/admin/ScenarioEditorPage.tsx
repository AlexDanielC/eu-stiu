import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Scenario, ScenarioOption, Source } from '../../types';
import { ScenarioPlayer } from '../../components/ScenarioPlayer';
import { EditorActions, EditorFrame } from '../../components/admin/EditorFrame';
import {
  EditorMessage, EditorSection, fieldId, issueFor, SelectField, TextAreaField, TextField,
} from '../../components/admin/editorUi';
import { useContentEditor, type ContentEditorOptions } from '../../components/admin/useContentEditor';
import { DIFFICULTIES, draftIssues, LIMITS, slugInput, slugify } from '../../services/contentValidation';
import {
  duplicateScenario, emptyScenario, isLive, scenarioPublishIssues, STATUS_LABELS,
} from '../../services/editorService';

const trimSource = (source: Source): Source => ({ title: source.title.trim(), url: source.url.trim(), publisher: source.publisher.trim() });

const OPTIONS: ContentEditorOptions<Scenario> = {
  kind: 'scenario',
  path: 'scenarii',
  tab: 'scenarii',
  list: (content) => content.scenarios,
  create: () => emptyScenario(),
  duplicate: duplicateScenario,
  prepare: (item) => {
    const prepared: Scenario = {
      ...item,
      slug: item.slug.replace(/-+$/, ''),
      title: item.title.trim(),
      situation: item.situation.trim(),
      options: item.options.map((option) => ({ ...option, text: option.text.trim(), consequence: option.consequence.trim() })),
      timeoutConsequence: item.timeoutConsequence.trim(),
      explanation: item.explanation.trim(),
      sources: item.sources.map(trimSource).filter((source) => source.title || source.publisher || (source.url && source.url !== 'https://')),
    };
    if (!prepared.relatedLessonSlug) delete prepared.relatedLessonSlug;
    return prepared;
  },
  publishIssues: scenarioPublishIssues,
  draftIssues: (item, content) => draftIssues(
    item, new Set(content.scenarios.filter((entry) => entry.id !== item.id).map((entry) => entry.data.slug)), 'un scenariu'),
};

const LETTERS = ['A', 'B', 'C', 'D'];

/**
 * Editorul unui scenariu (etapa 7): toate câmpurile, cu previzualizare live — scenariul exact cum îl vede
 * utilizatorul (cronometru, variante amestecate, feedback). Pe telefon: tab-urile „Editează / Previzualizare”.
 */
export function ScenarioEditorPage() {
  const editor = useContentEditor(OPTIONS);
  const { item, status, content, readOnly, issues, update } = editor;
  const [slugTouched, setSlugTouched] = useState(false);
  const [view, setView] = useState<'edit' | 'preview'>('edit');
  const [previewRun, setPreviewRun] = useState(0);

  if (editor.loadError) return <EditorMessage title="Nu am putut încărca editorul">{editor.loadError}</EditorMessage>;
  if (editor.missing) {
    return <EditorMessage title="Scenariul nu există">Poate a fost șters. <Link to="/admin?tab=scenarii" className="font-semibold text-accent-700 underline">Înapoi la panou</Link></EditorMessage>;
  }
  if (!item || !content) return <EditorMessage title="Se încarcă editorul…" />;

  const slugLocked = status === 'published' || status === 'project' || status === 'archived';
  const autoSlug = !slugTouched && !slugLocked && !editor.saved;
  const set = <K extends keyof Scenario>(key: K, value: Scenario[K]) => update((current) => ({ ...current, [key]: value }));
  const setOption = (index: number, change: Partial<ScenarioOption>) => update((current) => ({
    ...current,
    options: current.options.map((option, i) => (i === index ? { ...option, ...change } : option)),
  }));
  const setCorrect = (index: number) => update((current) => ({
    ...current,
    options: current.options.map((option, i) => ({ ...option, isCorrect: i === index })),
  }));
  const setSource = (index: number, change: Partial<Source>) => update((current) => ({
    ...current,
    sources: current.sources.map((source, i) => (i === index ? { ...source, ...change } : source)),
  }));

  const categories = content.categories.filter((entry) => entry.status !== 'archived');
  const categoryOptions = [
    { value: '', label: '— alege categoria —' },
    ...categories.map((entry) => ({
      value: entry.id,
      label: `${entry.data.icon} ${entry.data.title || 'fără titlu'}${entry.status === 'draft' ? ` (${STATUS_LABELS.draft.toLowerCase()})` : ''}`,
    })),
  ];
  const lessons = content.lessons.filter(isLive);
  const lessonOptions = [
    { value: '', label: '— fără lecție legată —' },
    ...lessons.filter((entry) => !item.categoryId || entry.data.categoryId === item.categoryId || entry.data.slug === item.relatedLessonSlug)
      .map((entry) => ({ value: entry.data.slug, label: entry.data.title })),
  ];
  const category = content.categories.find((entry) => entry.id === item.categoryId)?.data;
  const optionsError = issueFor(issues, 'options');

  return (
    <EditorFrame
      title={item.title.trim() || 'Scenariu nou'}
      kindLabel="Scenariu"
      tab="scenarii"
      status={status}
      dirty={editor.dirty}
      notice={editor.notice}
      issues={issues}
      issuesTitle={editor.issuesTitle}
      unsaved={editor.unsaved}
      actions={(
        <EditorActions status={status} busy={editor.busy} dirty={editor.dirty} noun="scenariul" actions={editor.actions}
          liveHref={(status === 'project' || status === 'published') && category ? `/categorii/${category.slug}#scenarii` : undefined} />
      )}
    >
      <div className="mb-4 flex rounded-2xl bg-navy-50 p-1 lg:hidden" role="tablist" aria-label="Mod de lucru">
        {(['edit', 'preview'] as const).map((mode) => (
          <button key={mode} type="button" role="tab" aria-selected={view === mode} onClick={() => setView(mode)}
            className={`flex-1 rounded-xl px-4 py-2 text-sm font-semibold ${view === mode ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-700'}`}>
            {mode === 'edit' ? '✏️ Editează' : '👁️ Previzualizare'}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className={`space-y-6 ${view === 'edit' ? '' : 'hidden lg:block'}`}>
          <EditorSection title="Situația">
            <TextField field="title" label="Titlu" value={item.title} disabled={readOnly} max={LIMITS.title.max}
              placeholder="ex. Miros de gaz după cutremur" error={issueFor(issues, 'title')}
              onChange={(title) => update((current) => ({ ...current, title, ...(autoSlug ? { slug: slugify(title) } : {}) }))} />
            <TextField field="slug" label="Adresa (identificator)" value={item.slug} disabled={readOnly || slugLocked}
              onChange={(slug) => { setSlugTouched(true); set('slug', slugInput(slug)); }} error={issueFor(issues, 'slug')}
              hint={slugLocked && !readOnly ? 'Nu se mai schimbă după publicare.' : 'Se completează din titlu; folosită la căutare și în linkuri.'} />
            <div className="grid gap-4 sm:grid-cols-3">
              <SelectField field="categoryId" label="Categoria" value={item.categoryId} options={categoryOptions} disabled={readOnly}
                onChange={(value) => set('categoryId', value)} error={issueFor(issues, 'categoryId')} />
              <SelectField field="difficulty" label="Dificultate" value={item.difficulty} options={DIFFICULTIES} disabled={readOnly}
                onChange={(value) => set('difficulty', value as Scenario['difficulty'])} error={issueFor(issues, 'difficulty')} />
              <TextField field="timeLimitSec" label="Timp de răspuns (secunde)" value={String(item.timeLimitSec ?? 30)} inputMode="numeric"
                disabled={readOnly} error={issueFor(issues, 'timeLimitSec')} hint={`între ${LIMITS.timeLimitSec.min} și ${LIMITS.timeLimitSec.max}`}
                onChange={(value) => set('timeLimitSec', Number(value.replace(/\D/g, '').slice(0, 3)) || 0)} />
            </div>
            <TextAreaField field="situation" label="Ce se întâmplă" value={item.situation} disabled={readOnly} rows={4}
              max={LIMITS.situation.max} error={issueFor(issues, 'situation')}
              placeholder="Descrie situația la persoana a doua: „Ești în bucătărie și…”"
              onChange={(value) => set('situation', value)} />
          </EditorSection>

          <EditorSection title="Variantele de răspuns" description="3 sau 4 variante. Bifează varianta corectă; pentru fiecare, scrie ce s-ar întâmpla dacă e aleasă.">
            {optionsError && <p id={fieldId('options')} tabIndex={-1} className="text-sm font-medium text-rose-700">{optionsError}</p>}
            <ol className="space-y-4">
              {item.options.map((option, index) => (
                <li key={index} className={`rounded-2xl border p-4 ${option.isCorrect ? 'border-emerald-300 bg-emerald-50/50' : 'border-navy-100'}`}
                  data-testid="varianta-editor">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-navy-900">Varianta {LETTERS[index]}</p>
                    <div className="flex items-center gap-3">
                      <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-navy-800">
                        <input type="radio" name="varianta-corecta" checked={option.isCorrect} disabled={readOnly}
                          onChange={() => setCorrect(index)} className="h-4 w-4 accent-emerald-600" />
                        Corectă
                      </label>
                      {!readOnly && item.options.length > LIMITS.options.min && (
                        <button type="button" onClick={() => update((current) => ({ ...current, options: current.options.filter((_, i) => i !== index) }))}
                          className="rounded-lg px-2 py-1 text-sm font-semibold text-rose-700 hover:bg-rose-50" aria-label={`Șterge varianta ${LETTERS[index]}`}>
                          Șterge
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 space-y-3">
                    <TextField field={`options.${index}.text`} label="Textul variantei" value={option.text} disabled={readOnly} max={200}
                      error={issueFor(issues, `options.${index}.text`)} onChange={(text) => setOption(index, { text })} />
                    <TextAreaField field={`options.${index}.consequence`} label="Ce s-ar întâmpla" value={option.consequence} disabled={readOnly}
                      rows={2} max={LIMITS.text.max} error={issueFor(issues, `options.${index}.consequence`)}
                      onChange={(consequence) => setOption(index, { consequence })} />
                  </div>
                </li>
              ))}
            </ol>
            {!readOnly && item.options.length < LIMITS.options.max && (
              <button type="button" onClick={() => update((current) => ({ ...current, options: [...current.options, { text: '', isCorrect: false, consequence: '' }] }))}
                className="rounded-xl border border-dashed border-navy-300 px-4 py-2.5 text-sm font-semibold text-navy-800 hover:bg-navy-50">
                + Adaugă varianta {LETTERS[item.options.length]}
              </button>
            )}
          </EditorSection>

          <EditorSection title="După răspuns">
            <TextAreaField field="timeoutConsequence" label="Ce se întâmplă dacă nu reacționezi la timp" value={item.timeoutConsequence}
              disabled={readOnly} rows={2} max={LIMITS.text.max} error={issueFor(issues, 'timeoutConsequence')}
              onChange={(value) => set('timeoutConsequence', value)} />
            <TextAreaField field="explanation" label="De ce? (explicația, afișată după orice răspuns)" value={item.explanation}
              disabled={readOnly} rows={3} max={LIMITS.text.max} error={issueFor(issues, 'explanation')}
              onChange={(value) => set('explanation', value)} />
            <SelectField field="relatedLessonSlug" label="Lecția legată (opțional)" value={item.relatedLessonSlug ?? ''} options={lessonOptions}
              disabled={readOnly} error={issueFor(issues, 'relatedLessonSlug')}
              hint="Apare ca link după răspuns, ca utilizatorul să poată învăța mai mult."
              onChange={(value) => set('relatedLessonSlug', value || undefined)} />
          </EditorSection>

          <EditorSection title="Surse" description="Cel puțin o sursă oficială (IGSU, DSU, Crucea Roșie…), afișată după răspuns.">
            {issueFor(issues, 'sources') && <p id={fieldId('sources')} tabIndex={-1} className="text-sm font-medium text-rose-700">{issueFor(issues, 'sources')}</p>}
            {item.sources.map((source, index) => (
              <fieldset key={index} className="rounded-2xl border border-navy-100 p-4">
                <legend className="px-1 text-sm font-bold text-navy-900">Sursa {index + 1}</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField field={`sources.${index}.publisher`} label="Instituția" value={source.publisher} disabled={readOnly}
                    placeholder="ex. IGSU" error={issueFor(issues, `sources.${index}.publisher`)} onChange={(publisher) => setSource(index, { publisher })} />
                  <TextField field={`sources.${index}.title`} label="Titlul paginii" value={source.title} disabled={readOnly}
                    error={issueFor(issues, `sources.${index}.title`)} onChange={(title) => setSource(index, { title })} />
                </div>
                <div className="mt-3">
                  <TextField field={`sources.${index}.url`} label="Adresa (https://…)" value={source.url} disabled={readOnly} inputMode="url"
                    error={issueFor(issues, `sources.${index}.url`)} onChange={(url) => setSource(index, { url })} />
                </div>
                {!readOnly && item.sources.length > 1 && (
                  <button type="button" onClick={() => update((current) => ({ ...current, sources: current.sources.filter((_, i) => i !== index) }))}
                    className="mt-2 rounded-lg px-2 py-1 text-sm font-semibold text-rose-700 hover:bg-rose-50">Șterge sursa</button>
                )}
              </fieldset>
            ))}
            {!readOnly && item.sources.length < 5 && (
              <button type="button" onClick={() => update((current) => ({ ...current, sources: [...current.sources, { title: '', url: 'https://', publisher: '' }] }))}
                className="rounded-xl border border-dashed border-navy-300 px-4 py-2.5 text-sm font-semibold text-navy-800 hover:bg-navy-50">
                + Adaugă o sursă
              </button>
            )}
          </EditorSection>
        </div>

        <aside className={`lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto ${view === 'preview' ? '' : 'hidden lg:block'}`}
          aria-label="Previzualizare" data-testid="previzualizare-scenariu">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Previzualizare — cum îl vede utilizatorul</h2>
            <button type="button" onClick={() => setPreviewRun((n) => n + 1)} className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold text-accent-700 hover:bg-accent-50">
              ↻ De la început
            </button>
          </div>
          <div className="rounded-3xl bg-surface p-1">
            <ScenarioPlayer
              key={`${previewRun}-${item.options.length}`}
              scenario={{
                ...item,
                title: item.title || 'Titlul scenariului',
                situation: item.situation || 'Situația apare aici.',
                timeLimitSec: Math.min(LIMITS.timeLimitSec.max, Math.max(LIMITS.timeLimitSec.min, item.timeLimitSec || 30)),
              }}
              category={category}
              isLast
              onAnswered={() => undefined}
              onNext={() => setPreviewRun((n) => n + 1)}
            />
          </div>
          <p className="mt-3 text-xs text-navy-500">Răspunsurile din previzualizare nu se salvează și nu contează la progres.</p>
        </aside>
      </div>
    </EditorFrame>
  );
}
