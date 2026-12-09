import { supabase } from '../lib/supabase';

/**
 * Imaginile încărcate din editor (etapa 7b), în Supabase Storage, dosarul public „continut”
 * (supabase/005-imagini.sql: toți le văd, doar adminii încarcă / șterg).
 * Înainte de încărcare, imaginea se micșorează în browser (max. 1600 px pe latura mare) și se salvează
 * ca WebP (JPEG dacă browserul nu știe WebP). Un SVG devine astfel o imagine obișnuită — fără cod în el.
 */

const BUCKET = 'continut';
const MAX_SIDE = 1600;
const MAX_INPUT_BYTES = 15 * 1024 * 1024;

/** Ilustrațiile incluse în proiect (public/ilustratii), alese din editor fără încărcare. */
export const PROJECT_ILLUSTRATIONS = [
  { path: 'ilustratii/bucatarie-pericole.svg', label: 'Bucătărie cu pericole' },
  { path: 'ilustratii/stingator.svg', label: 'Stingătorul' },
  { path: 'ilustratii/accident-rutier.svg', label: 'Accident rutier cu pericole' },
  { path: 'ilustratii/sms-phishing.svg', label: 'SMS fals de la „bancă”' },
];

export interface StoredImage {
  url: string;
  name: string;
  createdAt: string | null;
}

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('imagine ilizibilă')); };
    image.src = url;
  });
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Imaginea micșorată, gata de încărcare. */
async function prepare(file: File): Promise<{ blob: Blob; extension: string }> {
  const image = await loadImage(file);
  const width = image.naturalWidth || 1200;
  const height = image.naturalHeight || 800;
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas indisponibil');
  context.fillStyle = '#ffffff'; // fundal alb pentru imaginile transparente (ex. SVG)
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const webp = await toBlob(canvas, 'image/webp', 0.85);
  if (webp && webp.type === 'image/webp') return { blob: webp, extension: 'webp' };
  const jpeg = await toBlob(canvas, 'image/jpeg', 0.85);
  if (!jpeg) throw new Error('conversie eșuată');
  return { blob: jpeg, extension: 'jpg' };
}

export const ImageRepository = {
  async upload(file: File): Promise<UploadResult> {
    if (!file.type.startsWith('image/')) return { ok: false, error: 'Alege un fișier imagine (JPG, PNG, WebP, SVG).' };
    if (file.size > MAX_INPUT_BYTES) return { ok: false, error: 'Imaginea e prea mare (maximum 15 MB).' };
    let prepared: { blob: Blob; extension: string };
    try {
      prepared = await prepare(file);
    } catch {
      return { ok: false, error: 'Imaginea nu a putut fi citită. Încearcă alt fișier.' };
    }
    const random = Math.random().toString(36).slice(2, 8);
    const path = `imagini/${Date.now().toString(36)}-${random}.${prepared.extension}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, prepared.blob, {
      contentType: prepared.blob.type, cacheControl: '31536000', upsert: false,
    });
    if (error) {
      console.error('Încărcarea imaginii a eșuat:', error);
      const denied = /row-level security|unauthorized|403/i.test(error.message);
      return { ok: false, error: denied ? 'Nu ai drept de administrator pentru încărcare.' : 'Imaginea nu s-a putut încărca. Verifică internetul și mai încearcă.' };
    }
    return { ok: true, url: supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
  },

  /** Imaginile deja încărcate (cele mai noi primele), pentru refolosire. */
  async list(): Promise<StoredImage[]> {
    const { data, error } = await supabase.storage.from(BUCKET).list('imagini', { limit: 100, sortBy: { column: 'created_at', order: 'desc' } });
    if (error || !data) return [];
    return data
      .filter((item) => item.name && !item.name.startsWith('.'))
      .map((item) => ({
        name: item.name,
        url: supabase.storage.from(BUCKET).getPublicUrl(`imagini/${item.name}`).data.publicUrl,
        createdAt: item.created_at ?? null,
      }));
  },
};
