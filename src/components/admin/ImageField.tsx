import { useEffect, useId, useRef, useState } from 'react';
import { ImageRepository, PROJECT_ILLUSTRATIONS, type StoredImage } from '../../repositories/ImageRepository';
import { assetUrl } from '../../utils/assets';

interface ImageFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  help?: string;
}

/**
 * Alegerea unei imagini (etapa 7b): încărcare de pe calculator / telefon (micșorată automat),
 * sau una din galerie (ilustrațiile proiectului + imaginile deja încărcate).
 */
export function ImageField({ id, label, value, onChange, required, disabled, help }: ImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const galleryId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gallery, setGallery] = useState<StoredImage[] | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open || gallery) return;
    void ImageRepository.list().then(setGallery);
  }, [open, gallery]);

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    const result = await ImageRepository.upload(file);
    setBusy(false);
    if (inputRef.current) inputRef.current.value = '';
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onChange(result.url);
    setGallery(null); // lista se reîncarcă la următoarea deschidere
  }

  const choices = [
    ...PROJECT_ILLUSTRATIONS.map((item) => ({ url: item.path, label: item.label })),
    ...(gallery ?? []).map((item) => ({ url: item.url, label: item.name })),
  ];

  return (
    <div>
      <p id={`${id}-label`} className="block text-sm font-semibold text-navy-900">{label}{required ? '' : ' (opțional)'}</p>
      <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-navy-100 bg-navy-50 sm:w-44">
          {value
            ? <img src={assetUrl(value)} alt="" className="h-full w-full object-contain" />
            : <span className="px-3 text-center text-xs text-navy-500">Nicio imagine aleasă</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={inputRef} id={id} type="file" accept="image/*" className="sr-only" disabled={disabled || busy}
            aria-labelledby={`${id}-label`} onChange={(event) => void upload(event.target.files?.[0])} />
          <label htmlFor={id}
            className={`cursor-pointer rounded-xl bg-navy-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-navy-700 ${disabled || busy ? 'pointer-events-none opacity-50' : ''}`}>
            {busy ? 'Se încarcă…' : value ? '⬆️ Înlocuiește' : '⬆️ Încarcă o imagine'}
          </label>
          <button type="button" disabled={disabled} onClick={() => setOpen((current) => !current)} aria-expanded={open} aria-controls={galleryId}
            className="rounded-xl border border-navy-200 px-3.5 py-2 text-sm font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-50">
            🖼️ {open ? 'Închide galeria' : 'Alege din galerie'}
          </button>
          {value && !required && !disabled && (
            <button type="button" onClick={() => onChange('')} className="rounded-xl px-3.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50">
              Scoate imaginea
            </button>
          )}
          <p className="w-full text-xs text-navy-500" role={busy ? 'status' : undefined}>
            {busy ? 'Micșorăm și încărcăm imaginea…' : help ?? 'JPG, PNG, WebP sau SVG; se micșorează automat.'}
          </p>
        </div>
      </div>
      {error && <p className="mt-1 text-sm font-medium text-rose-700" role="alert">{error}</p>}
      {open && (
        <div id={galleryId} className="mt-2 rounded-2xl border border-navy-100 bg-white p-3" data-testid="galerie">
          {gallery === null && <p className="text-sm text-navy-700" role="status">Se încarcă galeria…</p>}
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {choices.map((choice) => (
              <li key={choice.url}>
                <button type="button" onClick={() => { onChange(choice.url); setOpen(false); }} aria-label={`Alege imaginea ${choice.label}`}
                  aria-pressed={value === choice.url}
                  className={`block h-20 w-full overflow-hidden rounded-xl border bg-navy-50 hover:border-accent-400 ${value === choice.url ? 'border-accent-500 ring-2 ring-accent-300' : 'border-navy-100'}`}>
                  <img src={assetUrl(choice.url)} alt="" className="h-full w-full object-contain" loading="lazy" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
