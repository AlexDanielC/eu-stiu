import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Block, BlockType, Chapter, Lesson, Source } from '../../types';
import { BLOCKS, definitionOf, validateBlock } from '../../blocks/registry';
import { BlockView } from '../../blocks/BlockView';
import { BlockForm } from '../../components/admin/BlockForm';
import { EditorActions, EditorFrame } from '../../components/admin/EditorFrame';
import {
  ConfirmDialog, EditorMessage, EditorSection, fieldId, issueFor, SelectField, TextAreaField, TextField,
} from '../../components/admin/editorUi';
import { useContentEditor, type ContentEditorOptions } from '../../components/admin/useContentEditor';
import { DIFFICULTIES, LIMITS, slugInput, slugify, type Issue } from '../../services/contentValidation';
import {
  duplicateLesson, emptyLesson, LESSON_LIMITS, newBlockId, scenariosLinkedTo, STATUS_LABELS,
} from '../../services/editorService';
import { blockField, lessonDraftIssues, lessonPublishIssues } from '../../services/lessonValidation';

const trimSource = (source: Source): Source => ({ title: source.title.trim(), url: source.url.trim(), publisher: source.publisher.trim() });

/** Câmpurile opționale goale nu se salvează (datele arată ca cele scrise de mână în src/data). */
function cleanBlock(block: Block): Block {
  const values = { ...(block as unknown as Record<string, unknown>) };
  for (const field of definitionOf(block).fields) {
    if (!field.required && (values[field.key] === '' || values[field.key] === undefined)) delete values[field.key];
  }
  if (!values.image) delete values.imageAlt;
  return values as unknown as Block;
}

const OPTIONS: ContentEditorOptions<Lesson> = {
  kind: 'lesson',
  path: 'lectii',
  tab: 'lectii',
  list: (content) => content.lessons,
  create: () => emptyLesson(),
  duplicate: duplicateLesson,
  prepare: (item) => ({
    ...item,
    slug: item.slug.replace(/-+$/, ''),
    title: item.title.trim(),
    summary: item.summary.trim(),
    tags: item.tags.map((tag) => tag.trim()).filter(Boolean),
    chapters: item.chapters.map((chapter) => ({ title: chapter.title.trim(), blocks: chapter.blocks.map(cleanBlock) })),
    sources: item.sources.map(trimSource).filter((source) => source.title || source.publisher || (source.url && source.url !== 'https://')),
    updatedAt: new Date().toISOString().slice(0, 10),
  }),
  publishIssues: lessonPublishIssues,
  draftIssues: lessonDraftIssues,
  blockLeave: (item, content, action) => {
    if (action === 'remove') return null;
    const linked = scenariosLinkedTo(content, item.slug);
    if (linked.length === 0) return null;
    return `Lecția e legată de ${linked.length} scenarii publicate (${linked.map((entry) => `„${entry.data.title}”`).join(', ')}). Schimbă întâi lecția legată din ele.`;
  },
};

/** Amprentă scurtă a unui bloc: previzualizarea lui pornește de la capăt când i se schimbă conținutul. */
function hashOf(value: unknown): string {
  const text = JSON.stringify(value);
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
  return hash.toString(36);
}

/**
 * Editorul unei lecții (etapa 7b): datele lecției, capitolele și blocurile lor (adăugate din cele 7 tipuri, mutate prin
 * tragere sau cu ↑↓, duplicate, șterse), cu formularele generate din registrul blocurilor și previzualizarea capitolului.
 */
export function LessonEditorPage() {
  const editor = useContentEditor(OPTIONS);
  const { item, status, content, readOnly, issues, update } = editor;
  const [slugTouched, setSlugTouched] = useState(false);
  const [view, setView] = useState<'edit' | 'preview'>('edit');
  const [chapterIndex, setChapterIndex] = useState(0);
  const [openBlock, setOpenBlock] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirmChapter, setConfirmChapter] = useState(false);

  const chapterCount = item?.chapters.length ?? 0;
  useEffect(() => {
    if (chapterIndex > 0 && chapterIndex >= chapterCount) setChapterIndex(Math.max(0, chapterCount - 1));
  }, [chapterCount, chapterIndex]);

  if (editor.loadError) return <EditorMessage title="Nu am putut încărca editorul">{editor.loadError}</EditorMessage>;
  if (editor.missing) {
    return <EditorMessage title="Lecția nu există">Poate a fost ștearsă. <Link to="/admin?tab=lectii" className="font-semibold text-accent-700 underline">Înapoi la panou</Link></EditorMessage>;
  }
  if (!item || !content) return <EditorMessage title="Se încarcă editorul…" />;

  const slugLocked = status === 'published' || status === 'project' || status === 'archived';
  const autoSlug = !slugTouched && !slugLocked && !editor.saved;
  const set = <K extends keyof Lesson>(key: K, value: Lesson[K]) => update((current) => ({ ...current, [key]: value }));
  const chapter: Chapter | undefined = item.chapters[chapterIndex];
  const setChapter = (change: (chapter: Chapter) => Chapter) => update((current) => ({
    ...current,
    chapters: current.chapters.map((entry, index) => (index === chapterIndex ? change(entry) : entry)),
  }));
  const setBlocks = (change: (blocks: Block[]) => Block[]) => setChapter((entry) => ({ ...entry, blocks: change(entry.blocks) }));

  function addBlock(type: BlockType) {
    const block = { ...BLOCKS[type].empty(), id: newBlockId() } as Block;
    setBlocks((blocks) => [...blocks, block]);
    setOpenBlock(block.id);
    setAdding(false);
  }
  function addChapter() {
    update((current) => ({ ...current, chapters: [...current.chapters, { title: '', blocks: [] }] }));
    setChapterIndex(item?.chapters.length ?? 0);
  }
  function moveChapter(to: number) {
    update((current) => ({ ...current, chapters: arrayMove(current.chapters, chapterIndex, to) }));
    setChapterIndex(to);
  }
  function removeChapter() {
    update((current) => ({ ...current, chapters: current.chapters.filter((_, index) => index !== chapterIndex) }));
    setChapterIndex(Math.max(0, chapterIndex - 1));
    setConfirmChapter(false);
  }
  /** Apăsarea unei probleme: deschide capitolul și blocul ei. */
  function showIssue(field: string) {
    const match = /^chapters\.(\d+)(?:\.blocks\.(\d+))?/.exec(field);
    setView('edit');
    if (!match) return;
    const c = Number(match[1]);
    setChapterIndex(c);
    if (match[2] !== undefined) setOpenBlock(item?.chapters[c]?.blocks[Number(match[2])]?.id ?? null);
  }

  const categoryOptions = [
    { value: '', label: '— alege categoria —' },
    ...content.categories.filter((entry) => entry.status !== 'archived').map((entry) => ({
      value: entry.id,
      label: `${entry.data.icon} ${entry.data.title || 'fără titlu'}${entry.status === 'draft' ? ` (${STATUS_LABELS.draft.toLowerCase()})` : ''}`,
    })),
  ];
  const category = content.categories.find((entry) => entry.id === item.categoryId)?.data;
  const setSource = (index: number, change: Partial<Source>) => set('sources', item.sources.map((source, i) => (i === index ? { ...source, ...change } : source)));
  const chapterIssues = (index: number) => issues.some((issue) => issue.field.startsWith(`chapters.${index}.`));

  return (
    <EditorFrame
      title={item.title.trim() || 'Lecție nouă'}
      kindLabel="Lecție"
      tab="lectii"
      status={status}
      dirty={editor.dirty}
      notice={editor.notice}
      issues={issues}
      issuesTitle={editor.issuesTitle}
      unsaved={editor.unsaved}
      onIssue={showIssue}
      actions={(
        <EditorActions status={status} busy={editor.busy} dirty={editor.dirty} noun="lecția" actions={editor.actions}
          liveHref={(status === 'project' || status === 'published') && category ? `/categorii/${category.slug}/${item.slug}` : undefined} />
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
        <div className={`min-w-0 space-y-6 ${view === 'edit' ? '' : 'hidden lg:block'}`}>
          <EditorSection title="Despre lecție">
            <TextField field="title" label="Titlu" value={item.title} disabled={readOnly} max={LIMITS.title.max}
              placeholder="ex. Ce faci dacă ia foc uleiul în tigaie" error={issueFor(issues, 'title')}
              onChange={(title) => update((current) => ({ ...current, title, ...(autoSlug ? { slug: slugify(title) } : {}) }))} />
            <TextField field="slug" label="Adresa pe site" value={item.slug} disabled={readOnly || slugLocked}
              onChange={(slug) => { setSlugTouched(true); set('slug', slugInput(slug)); }} error={issueFor(issues, 'slug')}
              hint={slugLocked && !readOnly ? 'Nu se mai schimbă după publicare.' : `Pagina va fi: /categorii/${category?.slug ?? '…'}/${item.slug || '…'}`} />
            <div className="grid gap-4 sm:grid-cols-3">
              <SelectField field="categoryId" label="Categoria" value={item.categoryId} options={categoryOptions} disabled={readOnly}
                onChange={(value) => set('categoryId', value)} error={issueFor(issues, 'categoryId')} />
              <SelectField field="difficulty" label="Dificultate" value={item.difficulty} options={DIFFICULTIES} disabled={readOnly}
                onChange={(value) => set('difficulty', value as Lesson['difficulty'])} error={issueFor(issues, 'difficulty')} />
              <TextField field="durationMin" label="Durata (minute)" value={String(item.durationMin || '')} inputMode="numeric" disabled={readOnly}
                error={issueFor(issues, 'durationMin')} onChange={(value) => set('durationMin', Number(value.replace(/\D/g, '').slice(0, 2)) || 0)} />
            </div>
            <TextAreaField field="summary" label="Rezumat" value={item.summary} disabled={readOnly} max={LESSON_LIMITS.summary.max}
              error={issueFor(issues, 'summary')} hint="Apare pe cardul lecției: ce învață utilizatorul, în 1–2 propoziții."
              onChange={(value) => set('summary', value)} />
            <TextField field="tags" label="Etichete (opțional)" value={item.tags.join(', ')} disabled={readOnly}
              hint="Separate prin virgulă; ajută la căutare (ex. bucătărie, ulei, stingere)."
              onChange={(value) => set('tags', value.split(',').map((tag) => tag.trimStart()).slice(0, LESSON_LIMITS.tags.max))} />
          </EditorSection>

          <section className="rounded-3xl border border-navy-100 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="capitole-titlu">
            <h2 id="capitole-titlu" className="text-lg font-bold text-navy-900">Capitole și blocuri</h2>
            <p className="mt-1 text-sm text-navy-700">
              Utilizatorul parcurge lecția capitol cu capitol. Lecția e terminată când toate blocurile interactive sunt rezolvate.
            </p>
            {issueFor(issues, 'chapters') && <p id={fieldId('chapters')} tabIndex={-1} className="mt-2 text-sm font-medium text-rose-700">{issueFor(issues, 'chapters')}</p>}
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            <div className="flex gap-2" role="tablist" aria-label="Capitolele lecției">
              {item.chapters.map((entry, index) => (
                <button key={index} type="button" role="tab" aria-selected={index === chapterIndex} onClick={() => { setChapterIndex(index); setOpenBlock(null); }}
                  data-testid="tab-capitol"
                  className={`shrink-0 rounded-xl border px-3 py-2 text-left text-sm font-semibold ${
                    index === chapterIndex ? 'border-accent-500 bg-accent-50 text-navy-900' : 'border-navy-100 text-navy-700 hover:bg-navy-50'}`}>
                  {chapterIssues(index) && <span className="mr-1 text-rose-600" aria-label="are probleme">●</span>}
                  {index + 1}. {entry.title.trim() || 'Capitol fără titlu'}
                  <span className="ml-1 font-normal text-navy-500">({entry.blocks.length})</span>
                </button>
              ))}
            </div>
              {!readOnly && item.chapters.length < LESSON_LIMITS.chapters.max && (
                <button type="button" onClick={addChapter} className="shrink-0 rounded-xl border border-dashed border-navy-300 px-3 py-2 text-sm font-semibold text-navy-800 hover:bg-navy-50">
                  + Capitol
                </button>
              )}
            </div>

            {chapter && (
              <div className="mt-4 space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <TextField field={`chapters.${chapterIndex}.title`} label={`Titlul capitolului ${chapterIndex + 1}`} value={chapter.title}
                      disabled={readOnly} error={issueFor(issues, `chapters.${chapterIndex}.title`)}
                      onChange={(title) => setChapter((entry) => ({ ...entry, title }))} />
                  </div>
                  {!readOnly && (
                    <div className="flex gap-1">
                      <button type="button" disabled={chapterIndex === 0} onClick={() => moveChapter(chapterIndex - 1)} aria-label="Mută capitolul mai devreme"
                        className="rounded-lg border border-navy-200 px-2.5 py-2 text-sm font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-40">←</button>
                      <button type="button" disabled={chapterIndex === item.chapters.length - 1} onClick={() => moveChapter(chapterIndex + 1)} aria-label="Mută capitolul mai târziu"
                        className="rounded-lg border border-navy-200 px-2.5 py-2 text-sm font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-40">→</button>
                      <button type="button" disabled={item.chapters.length === 1}
                        onClick={() => (chapter.blocks.length ? setConfirmChapter(true) : removeChapter())}
                        className="rounded-lg px-2.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-40">Șterge capitolul</button>
                    </div>
                  )}
                </div>

                <BlockList blocks={chapter.blocks} chapterIndex={chapterIndex} readOnly={readOnly} issues={issues}
                  openBlock={openBlock} onOpen={setOpenBlock} onChange={setBlocks} />

                {!readOnly && chapter.blocks.length < LESSON_LIMITS.blocks.max && (
                  adding ? (
                    <div className="rounded-2xl border border-navy-100 bg-navy-50/60 p-3" data-testid="tipuri-bloc">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-navy-900">Ce fel de bloc adaugi?</p>
                        <button type="button" onClick={() => setAdding(false)} className="rounded-lg px-2 py-1 text-sm font-semibold text-navy-700 hover:bg-white">Închide</button>
                      </div>
                      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                        {(Object.keys(BLOCKS) as BlockType[]).map((type) => {
                          const definition = BLOCKS[type];
                          return (
                            <li key={type}>
                              <button type="button" onClick={() => addBlock(type)} data-block-choice={type}
                                className="flex h-full w-full items-start gap-3 rounded-xl border border-navy-100 bg-white p-3 text-left hover:border-accent-400 hover:bg-accent-50">
                                <span className="text-2xl" aria-hidden="true">{definition.icon}</span>
                                <span>
                                  <span className="block font-semibold text-navy-900">
                                    {definition.label}
                                    {definition.interactive && <span className="ml-1.5 rounded-full bg-accent-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent-700">interactiv</span>}
                                  </span>
                                  <span className="mt-0.5 block text-xs text-navy-700">{definition.description}</span>
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setAdding(true)}
                      className="w-full rounded-2xl border-2 border-dashed border-navy-200 px-4 py-3 font-semibold text-navy-800 hover:border-accent-400 hover:bg-accent-50">
                      + Adaugă bloc
                    </button>
                  )
                )}
              </div>
            )}
          </section>

          <EditorSection title="Surse" description="Cel puțin o sursă oficială (IGSU, DSU, Crucea Roșie…), afișată la finalul lecției.">
            {issueFor(issues, 'sources') && <p id={fieldId('sources')} tabIndex={-1} className="text-sm font-medium text-rose-700">{issueFor(issues, 'sources')}</p>}
            {item.sources.map((source, index) => (
              <fieldset key={index} className="rounded-2xl border border-navy-100 p-4">
                <legend className="px-1 text-sm font-bold text-navy-900">Sursa {index + 1}</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField field={`sources.${index}.publisher`} label="Instituția" value={source.publisher} disabled={readOnly}
                    error={issueFor(issues, `sources.${index}.publisher`)} onChange={(publisher) => setSource(index, { publisher })} />
                  <TextField field={`sources.${index}.title`} label="Titlul paginii" value={source.title} disabled={readOnly}
                    error={issueFor(issues, `sources.${index}.title`)} onChange={(title) => setSource(index, { title })} />
                </div>
                <div className="mt-3">
                  <TextField field={`sources.${index}.url`} label="Adresa (https://…)" value={source.url} disabled={readOnly} inputMode="url"
                    error={issueFor(issues, `sources.${index}.url`)} onChange={(url) => setSource(index, { url })} />
                </div>
                {!readOnly && item.sources.length > 1 && (
                  <button type="button" onClick={() => set('sources', item.sources.filter((_, i) => i !== index))}
                    className="mt-2 rounded-lg px-2 py-1 text-sm font-semibold text-rose-700 hover:bg-rose-50">Șterge sursa</button>
                )}
              </fieldset>
            ))}
            {!readOnly && item.sources.length < 5 && (
              <button type="button" onClick={() => set('sources', [...item.sources, { title: '', url: 'https://', publisher: '' }])}
                className="rounded-xl border border-dashed border-navy-300 px-4 py-2.5 text-sm font-semibold text-navy-800 hover:bg-navy-50">
                + Adaugă o sursă
              </button>
            )}
          </EditorSection>
        </div>

        <aside className={`min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto ${view === 'preview' ? '' : 'hidden lg:block'}`}
          aria-label="Previzualizare" data-testid="previzualizare-lectie">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-navy-500">Previzualizare — capitolul {chapterIndex + 1}</h2>
          {chapter && <ChapterPreview key={chapterIndex} chapter={chapter} index={chapterIndex} total={item.chapters.length} />}
        </aside>
      </div>

      <ConfirmDialog open={confirmChapter} title={`Ștergi capitolul ${chapterIndex + 1}?`} confirmLabel="Șterge capitolul" danger
        onCancel={() => setConfirmChapter(false)} onConfirm={removeChapter}>
        <p>Capitolul are {chapter?.blocks.length ?? 0} blocuri, care se șterg odată cu el. Până la salvare, poți ieși fără să salvezi ca să le recuperezi.</p>
      </ConfirmDialog>
    </EditorFrame>
  );
}

// ——— Blocurile unui capitol ———

function BlockList({ blocks, chapterIndex, readOnly, issues, openBlock, onOpen, onChange }: {
  blocks: Block[]; chapterIndex: number; readOnly: boolean; issues: Issue[];
  openBlock: string | null; onOpen: (id: string | null) => void; onChange: (change: (blocks: Block[]) => Block[]) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    onChange((list) => arrayMove(list, list.findIndex((b) => b.id === active.id), list.findIndex((b) => b.id === over.id)));
  }
  if (blocks.length === 0) {
    return <p className="rounded-2xl border border-dashed border-navy-200 p-4 text-center text-sm text-navy-700">Capitolul nu are încă blocuri. Adaugă primul bloc mai jos.</p>;
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={blocks.map((block) => block.id)} strategy={verticalListSortingStrategy}>
        <ol className="space-y-3">
          {blocks.map((block, index) => (
            <BlockCard key={block.id} block={block} index={index} count={blocks.length} chapterIndex={chapterIndex} readOnly={readOnly}
              problems={issues.filter((issue) => issue.field === blockField(chapterIndex, index)).map((issue) => issue.message)}
              open={openBlock === block.id} onToggle={() => onOpen(openBlock === block.id ? null : block.id)}
              onChange={(next) => onChange((list) => list.map((entry) => (entry.id === block.id ? next : entry)))}
              onMove={(to) => onChange((list) => arrayMove(list, index, to))}
              onDuplicate={() => {
                const copy = { ...structuredClone(block), id: newBlockId() };
                onChange((list) => [...list.slice(0, index + 1), copy, ...list.slice(index + 1)]);
                onOpen(copy.id);
              }}
              onRemove={() => onChange((list) => list.filter((entry) => entry.id !== block.id))} />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

/** Textul scurt din antetul unui bloc închis (primul text completat). */
function blockSummary(block: Block): string {
  const values = block as unknown as Record<string, unknown>;
  const first = ['title', 'instruction', 'body'].map((key) => values[key]).find((value) => typeof value === 'string' && value.trim());
  if (typeof first === 'string') return first.replace(/[*#_>-]/g, '').trim().slice(0, 80);
  if (block.type === 'keyPoints') return block.points.filter(Boolean).slice(0, 1).join('') || '';
  if (block.type === 'quiz') return `${block.questions.length} întrebări`;
  return '';
}

function BlockCard({ block, index, count, chapterIndex, readOnly, problems, open, onToggle, onChange, onMove, onDuplicate, onRemove }: {
  block: Block; index: number; count: number; chapterIndex: number; readOnly: boolean; problems: string[]; open: boolean;
  onToggle: () => void; onChange: (block: Block) => void; onMove: (to: number) => void; onDuplicate: () => void; onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id, disabled: readOnly });
  const definition = definitionOf(block);
  const summary = blockSummary(block);
  const button = 'rounded-lg border border-navy-200 bg-white px-2 py-1 text-xs font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-40';
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-2xl border bg-white ${problems.length ? 'border-rose-300' : 'border-navy-100'} ${isDragging ? 'relative z-10 shadow-lg' : ''}`}
      data-testid="bloc-editor" data-block-type={block.type}>
      <div className="flex items-center gap-2 p-3">
        {!readOnly && (
          <button type="button" {...attributes} {...listeners} aria-label={`Mută blocul ${index + 1} (trage sau folosește săgețile)`}
            className="hidden h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-navy-500 hover:bg-navy-50 sm:flex">⠿</button>
        )}
        <button type="button" id={fieldId(blockField(chapterIndex, index))} onClick={onToggle} aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <span className="text-xl" aria-hidden="true">{definition.icon}</span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-navy-900">{index + 1}. {definition.label}{problems.length ? <span className="ml-1 text-rose-600">● de completat</span> : null}</span>
            {summary && <span className="block truncate text-xs text-navy-700">{summary}</span>}
          </span>
          <span className="ml-auto shrink-0 text-sm text-navy-500" aria-hidden="true">{open ? '▴' : '▾'}</span>
        </button>
        {!readOnly && (
          <div className="flex shrink-0 gap-1">
            <button type="button" className={button} disabled={index === 0} onClick={() => onMove(index - 1)} aria-label={`Mută blocul ${index + 1} mai sus`}>↑</button>
            <button type="button" className={button} disabled={index === count - 1} onClick={() => onMove(index + 1)} aria-label={`Mută blocul ${index + 1} mai jos`}>↓</button>
            <button type="button" className={button} onClick={onDuplicate} aria-label={`Duplică blocul ${index + 1}`}>⧉</button>
            <button type="button" className={`${button} text-rose-700`} onClick={onRemove} aria-label={`Șterge blocul ${index + 1}`}>✕</button>
          </div>
        )}
      </div>
      {open && (
        <div className="border-t border-navy-100 p-4">
          {problems.length > 0 && (
            <ul className="mb-3 list-disc rounded-xl bg-rose-50 p-3 pl-7 text-sm text-rose-900">
              {problems.map((problem) => <li key={problem}>{problem.replace(/^Capitolul \d+, blocul \d+ \([^)]*\): /, '')}</li>)}
            </ul>
          )}
          <BlockForm block={block} onChange={onChange} disabled={readOnly} />
        </div>
      )}
    </li>
  );
}

// ——— Previzualizarea ———

function ChapterPreview({ chapter, index, total }: { chapter: Chapter; index: number; total: number }) {
  const [done, setDone] = useState<Set<string>>(() => new Set());
  const blocks = useMemo(() => chapter.blocks.map((block) => {
    let problems: string[];
    try {
      problems = validateBlock(block);
    } catch {
      problems = ['blocul e stricat'];
    }
    return { block, problems, key: `${block.id}-${hashOf(block)}` };
  }), [chapter.blocks]);

  return (
    <article className="space-y-6 rounded-3xl bg-surface p-4 sm:p-5" aria-label={`Capitolul ${index + 1}`}>
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-accent-700">Capitolul {index + 1} din {total}</p>
        <h2 className="mt-1 text-2xl font-bold text-navy-900">{chapter.title || 'Titlul capitolului'}</h2>
      </header>
      {blocks.length === 0 && <p className="text-sm text-navy-700">Blocurile capitolului apar aici, exact cum le vede utilizatorul.</p>}
      {blocks.map(({ block, problems, key }) => (problems.length ? (
        <div key={key} className="rounded-2xl border-2 border-dashed border-navy-200 p-4 text-sm text-navy-700">
          <p className="font-semibold text-navy-900">{(() => { try { const d = definitionOf(block); return `${d.icon} ${d.label}`; } catch { return block.type; } })()} — încă incomplet</p>
          <p className="mt-1">{problems.join(' ')}</p>
        </div>
      ) : (
        <BlockView key={key} block={block} done={done.has(block.id)} onDone={(id) => setDone((current) => new Set(current).add(id))} />
      )))}
      <p className="text-xs text-navy-500">Răspunsurile din previzualizare nu se salvează și nu contează la progres.</p>
    </article>
  );
}
