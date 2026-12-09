import type { Category, Lesson, Scenario } from '../types';
import { supabase } from '../lib/supabase';
import { contentRowFrom, contentStore, type ContentKind, type ContentRow, type ContentStatus, type DbContentRow } from './contentStore';

/**
 * Editorul admin (etapa 7): citește TOT conținutul creat din editor (inclusiv ciornele și arhiva —
 * baza de date le arată doar adminilor) și îl modifică. După fiecare modificare, site-ul își reîncarcă
 * conținutul publicat, ca schimbarea să se vadă imediat.
 * Regulile de acces sunt în baza de date (supabase/004-continut.sql): un cont obișnuit nu poate scrie.
 */

export type EditorData = Category | Lesson | Scenario;

export type SaveResult = { ok: true; row: ContentRow } | { ok: false; error: string };

const COLUMNS = 'id, kind, status, data, sort_order, created_at, updated_at';

function messageFor(error: { code?: string; message?: string }): string {
  if (error.code === '23505') return 'Adresa (slug) e deja folosită de alt element. Alege alta.';
  if (error.code === '42501' || error.code === 'PGRST301') return 'Nu ai drept de administrator pentru această acțiune.';
  if (error.code === 'PGRST116') return 'Elementul nu mai există sau nu ai acces la el.';
  return 'Nu s-a putut salva. Verifică internetul și mai încearcă.';
}

/** Rândul întors de server după o scriere; dacă lipsește, regulile de acces au refuzat-o. */
function single(data: DbContentRow[] | null): ContentRow | null {
  const row = data?.[0];
  return row ? contentRowFrom(row) : null;
}

export const AdminContentRepository = {
  async list(): Promise<{ ok: true; rows: ContentRow[] } | { ok: false; error: string }> {
    const { data, error } = await supabase.from('content_items').select(COLUMNS).order('sort_order').order('created_at');
    if (error) {
      console.error('Lista conținutului din editor nu s-a putut încărca:', error);
      return { ok: false, error: 'Lista nu s-a putut încărca. Verifică internetul și mai încearcă.' };
    }
    return { ok: true, rows: (data as DbContentRow[]).map(contentRowFrom) };
  },

  async get(id: string): Promise<ContentRow | null> {
    const { data, error } = await supabase.from('content_items').select(COLUMNS).eq('id', id).maybeSingle();
    if (error || !data) return null;
    return contentRowFrom(data as DbContentRow);
  },

  /** Creează sau înlocuiește un element, cu starea dată. */
  async save(kind: ContentKind, item: EditorData, status: ContentStatus, sortOrder?: number): Promise<SaveResult> {
    const payload: Record<string, unknown> = { id: item.id, kind, status, data: item };
    if (sortOrder !== undefined) payload.sort_order = sortOrder;
    const { data, error } = await supabase.from('content_items').upsert(payload, { onConflict: 'id' }).select(COLUMNS);
    if (error) {
      console.error('Salvarea a eșuat:', error);
      return { ok: false, error: messageFor(error) };
    }
    const row = single(data as DbContentRow[]);
    if (!row) return { ok: false, error: messageFor({ code: '42501' }) };
    await contentStore.reload();
    return { ok: true, row };
  },

  async setStatus(id: string, status: ContentStatus): Promise<SaveResult> {
    const { data, error } = await supabase.from('content_items').update({ status }).eq('id', id).select(COLUMNS);
    if (error) {
      console.error('Schimbarea stării a eșuat:', error);
      return { ok: false, error: messageFor(error) };
    }
    const row = single(data as DbContentRow[]);
    if (!row) return { ok: false, error: messageFor({ code: 'PGRST116' }) };
    await contentStore.reload();
    return { ok: true, row };
  },

  /** Noua ordine a categoriilor din editor (pe site apar după cele din proiect). */
  async reorder(ids: string[]): Promise<boolean> {
    const results = await Promise.all(ids.map((id, index) =>
      supabase.from('content_items').update({ sort_order: index }).eq('id', id).select('id')));
    await contentStore.reload();
    return results.every((result) => !result.error && (result.data?.length ?? 0) === 1);
  },

  /** Ștergere definitivă — baza de date o permite doar pentru elementele arhivate. */
  async remove(id: string): Promise<{ ok: boolean; error?: string }> {
    const { data, error } = await supabase.from('content_items').delete().eq('id', id).select('id');
    if (error) return { ok: false, error: messageFor(error) };
    if (!data?.length) return { ok: false, error: 'Doar elementele arhivate pot fi șterse definitiv.' };
    await contentStore.reload();
    return { ok: true };
  },
};
