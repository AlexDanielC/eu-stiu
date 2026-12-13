import { useState, type ReactNode } from 'react';
import type { Block } from '../../types';
import type { FieldDef } from '../../blocks/types';
import { definitionOf } from '../../blocks/registry';
import { assetUrl } from '../../utils/assets';
import { ImageField } from './ImageField';

/**
 * Formularul unui bloc, generat din câmpurile declarate în registrul blocurilor (decizia 19):
 * un tip nou de bloc apare în editor fără cod nou aici, doar cu `fields` și `empty` în definiția lui.
 */

type Values = Record<string, unknown>;

const LETTERS = 'ABCDEFGH';
const inputClass = 'w-full rounded-xl border border-navy-200 bg-white px-3 py-2 text-navy-950 outline-none placeholder:text-navy-300 focus:border-accent-500 focus:ring-2 focus:ring-accent-100 disabled:bg-navy-50';
const smallButton = 'rounded-lg border border-navy-200 px-2 py-1 text-xs font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-40';

const round1 = (value: number) => Math.round(value * 10) / 10;

/** Un element nou pentru o listă (ex. o întrebare nouă), din câmpurile ei. */
export function emptyItem(fields: FieldDef[]): Values {
  const item: Values = {};
  for (const field of fields) {
    switch (field.type) {
      case 'boolean': item[field.key] = false; break;
      case 'number': item[field.key] = field.min !== undefined ? Math.max(field.min, 8) : 0; break;
      case 'optionIndex': item[field.key] = 0; break;
      case 'imagePoint': item.x = 50; item.y = 50; break;
      case 'stringList': item[field.key] = Array.from({ length: field.min ?? 1 }, () => ''); break;
      case 'list': item[field.key] = []; break;
      case 'select': item[field.key] = field.options?.[0]?.value ?? ''; break;
      default: item[field.key] = '';
    }
  }
  return item;
}

interface FieldProps {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  /** Elementul din care face parte câmpul (pentru `optionIndex`). */
  item: Values;
  /** Blocul întreg (pentru imaginea pe care se aleg punctele). */
  block: Values;
  id: string;
  disabled: boolean;
}

function Label({ id, field, children }: { id: string; field: FieldDef; children?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-navy-900">
        {field.label}{field.required ? '' : <span className="font-normal text-navy-500"> (opțional)</span>}
      </label>
      {children}
    </div>
  );
}

function FieldInput({ field, value, onChange, item, block, id, disabled }: FieldProps) {
  const help = field.help ? <p className="mt-1 text-xs text-navy-500">{field.help}</p> : null;
  switch (field.type) {
    case 'text':
      return <div><Label id={id} field={field} /><input id={id} className={`${inputClass} mt-1`} value={String(value ?? '')} disabled={disabled} onChange={(e) => onChange(e.target.value)} />{help}</div>;
    case 'textarea':
    case 'markdown':
      return (
        <div>
          <Label id={id} field={field} />
          <textarea id={id} className={`${inputClass} mt-1 resize-y leading-relaxed`} rows={field.type === 'markdown' ? 6 : 2} value={String(value ?? '')}
            disabled={disabled} onChange={(e) => onChange(e.target.value)} />
          {help}
        </div>
      );
    case 'number':
      return (
        <div>
          <Label id={id} field={field} />
          <input id={id} type="number" inputMode="decimal" className={`${inputClass} mt-1 max-w-32`} value={Number.isFinite(value) ? String(value) : ''}
            min={field.min} max={field.max} step="0.5" disabled={disabled} onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))} />
          {help}
        </div>
      );
    case 'boolean':
      return (
        <label className="flex items-center gap-2 text-sm font-semibold text-navy-900">
          <input id={id} type="checkbox" className="h-4 w-4 accent-accent-600" checked={value === true} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
          {field.label}
        </label>
      );
    case 'select':
      return (
        <div>
          <Label id={id} field={field} />
          <select id={id} className={`${inputClass} mt-1`} value={String(value ?? '')} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
            {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          {help}
        </div>
      );
    case 'optionIndex': {
      const key = field.optionsFrom ?? 'options';
      // Lista variantelor: din același element (ex. variantele unei întrebări) sau din bloc (ex. coșurile).
      const options = ((item[key] ?? block[key]) as string[] | undefined) ?? [];
      return (
        <div>
          <Label id={id} field={field} />
          <select id={id} className={`${inputClass} mt-1`} value={String(value ?? 0)} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))}>
            {options.map((option, index) => <option key={index} value={index}>{LETTERS[index]}. {option || '(fără text încă)'}</option>)}
          </select>
        </div>
      );
    }
    case 'image':
      return <ImageField id={id} label={field.label} value={String(value ?? '')} onChange={onChange} required={field.required} disabled={disabled} help={field.help} />;
    case 'stringList':
      return <StringList id={id} field={field} value={(value as string[] | undefined) ?? []} onChange={onChange} disabled={disabled} />;
    case 'list':
      return <ObjectList id={id} field={field} value={(value as Values[] | undefined) ?? []} onChange={onChange} block={block} disabled={disabled} />;
    case 'imagePoint':
      return null; // se alege pe imaginea listei (vezi ObjectList)
    default:
      return null;
  }
}

function StringList({ id, field, value, onChange, disabled }: { id: string; field: FieldDef; value: string[]; onChange: (value: unknown) => void; disabled: boolean }) {
  const min = field.min ?? 0;
  const max = field.max ?? 20;
  const set = (index: number, text: string) => onChange(value.map((item, i) => (i === index ? text : item)));
  const move = (from: number, to: number) => {
    const next = [...value];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved ?? '');
    onChange(next);
  };
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-navy-900">{field.label}</legend>
      {field.help && <p className="text-xs text-navy-500">{field.help}</p>}
      <ol className="mt-1 space-y-2">
        {value.map((text, index) => (
          <li key={index} className="flex items-center gap-2">
            <span className="w-6 shrink-0 text-right text-sm font-bold text-navy-500" aria-hidden="true">{field.key === 'options' ? LETTERS[index] : index + 1}.</span>
            <input id={index === 0 ? id : `${id}-${index}`} className={inputClass} value={text} disabled={disabled}
              aria-label={`${field.label}: ${index + 1}`} onChange={(e) => set(index, e.target.value)} />
            <button type="button" className={smallButton} disabled={disabled || index === 0} onClick={() => move(index, index - 1)} aria-label={`Mută ${index + 1} mai sus`}>↑</button>
            <button type="button" className={smallButton} disabled={disabled || index === value.length - 1} onClick={() => move(index, index + 1)} aria-label={`Mută ${index + 1} mai jos`}>↓</button>
            <button type="button" className={`${smallButton} text-rose-700`} disabled={disabled || value.length <= min}
              onClick={() => onChange(value.filter((_, i) => i !== index))} aria-label={`Șterge ${index + 1}`}>✕</button>
          </li>
        ))}
      </ol>
      {!disabled && value.length < max && (
        <button type="button" className="mt-2 rounded-lg border border-dashed border-navy-300 px-3 py-1.5 text-sm font-semibold text-navy-800 hover:bg-navy-50"
          onClick={() => onChange([...value, ''])}>
          + Adaugă
        </button>
      )}
    </fieldset>
  );
}

function ObjectList({ id, field, value, onChange, block, disabled }: {
  id: string; field: FieldDef; value: Values[]; onChange: (value: unknown) => void; block: Values; disabled: boolean;
}) {
  const itemFields = field.itemFields ?? [];
  const pointField = itemFields.find((item) => item.type === 'imagePoint');
  const [selected, setSelected] = useState(0);
  const min = field.min ?? 0;
  const max = field.max ?? 30;

  const set = (index: number, change: Values) => onChange(value.map((item, i) => (i === index ? { ...item, ...change } : item)));
  const move = (from: number, to: number) => {
    const next = [...value];
    const [moved] = next.splice(from, 1);
    if (moved) next.splice(to, 0, moved);
    onChange(next);
    setSelected(to);
  };

  return (
    <fieldset>
      <legend className="text-sm font-semibold text-navy-900">{field.label}</legend>
      {pointField && (
        <PointPicker image={String(block[pointField.imageFrom ?? 'image'] ?? '')} points={value} selected={selected}
          radiusKey={pointField.radiusKey} disabled={disabled}
          onPick={(x, y) => { if (value[selected]) set(selected, { x, y }); }} onSelect={setSelected} />
      )}
      <ol className="mt-2 space-y-3">
        {value.map((item, index) => (
          <li key={index} className={`rounded-2xl border p-3 ${pointField && selected === index ? 'border-accent-400 bg-accent-50/40' : 'border-navy-100 bg-navy-50/40'}`}
            data-testid="element-lista">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-navy-900">{index + 1}.</p>
              <div className="flex gap-1">
                {pointField && (
                  <button type="button" className={smallButton} disabled={disabled} onClick={() => setSelected(index)} aria-pressed={selected === index}>
                    📍 {selected === index ? 'Se alege pe imagine' : 'Alege poziția'}
                  </button>
                )}
                <button type="button" className={smallButton} disabled={disabled || index === 0} onClick={() => move(index, index - 1)} aria-label={`Mută ${index + 1} mai sus`}>↑</button>
                <button type="button" className={smallButton} disabled={disabled || index === value.length - 1} onClick={() => move(index, index + 1)} aria-label={`Mută ${index + 1} mai jos`}>↓</button>
                <button type="button" className={`${smallButton} text-rose-700`} disabled={disabled || value.length <= min}
                  onClick={() => { onChange(value.filter((_, i) => i !== index)); setSelected(Math.max(0, Math.min(selected, value.length - 2))); }}
                  aria-label={`Șterge ${index + 1}`}>✕</button>
              </div>
            </div>
            <div className="mt-2 space-y-3">
              {pointField && (
                <p className="text-xs text-navy-700">
                  Poziția: {round1(Number(item.x ?? 0))}% de la stânga, {round1(Number(item.y ?? 0))}% de sus. {pointField.help}
                </p>
              )}
              {itemFields.map((sub) => (
                <FieldInput key={sub.key} field={sub} value={item[sub.key]} item={item} block={block} disabled={disabled}
                  id={`${id}-${index}-${sub.key}`} onChange={(next) => set(index, { [sub.key]: next })} />
              ))}
            </div>
          </li>
        ))}
      </ol>
      {!disabled && value.length < max && (
        <button type="button" className="mt-2 rounded-lg border border-dashed border-navy-300 px-3 py-1.5 text-sm font-semibold text-navy-800 hover:bg-navy-50"
          onClick={() => { onChange([...value, emptyItem(itemFields)]); setSelected(value.length); }}>
          + Adaugă {field.itemLabel ?? 'încă un element'}
        </button>
      )}
    </fieldset>
  );
}

/** Imaginea blocului, cu punctele numerotate; un click mută punctul selectat. */
function PointPicker({ image, points, selected, radiusKey, disabled, onPick, onSelect }: {
  image: string; points: Values[]; selected: number; radiusKey?: string; disabled: boolean;
  onPick: (x: number, y: number) => void; onSelect: (index: number) => void;
}) {
  if (!image) return <p className="mt-1 rounded-xl bg-navy-50 p-3 text-sm text-navy-700">Alege întâi imaginea; apoi dai click pe ea ca să așezi punctele.</p>;
  return (
    <div className="mt-2">
      <p className="text-xs text-navy-700">
        {points.length ? `Dă click pe imagine ca să muți punctul ${selected + 1}.` : 'Adaugă un element, apoi dă click pe imagine ca să-l așezi.'}
      </p>
      <div className={`relative mt-1 inline-block max-w-full overflow-hidden rounded-xl border border-navy-100 ${disabled ? '' : 'cursor-crosshair'}`}
        data-testid="alege-pozitia"
        onClick={(event) => {
          if (disabled || !points.length) return;
          const rect = event.currentTarget.getBoundingClientRect();
          onPick(round1(((event.clientX - rect.left) / rect.width) * 100), round1(((event.clientY - rect.top) / rect.height) * 100));
        }}>
        <img src={assetUrl(image)} alt="" className="block max-h-96 w-auto max-w-full select-none" draggable={false} />
        {radiusKey && points.map((point, index) => {
          const radius = Number(point[radiusKey] ?? 0);
          return radius > 0 ? (
            <span key={`zona-${index}`} aria-hidden="true"
              className={`pointer-events-none absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
                index === selected ? 'border-accent-500 bg-accent-400/20' : 'border-navy-500/60 bg-navy-500/10'}`}
              style={{ left: `${Number(point.x ?? 0)}%`, top: `${Number(point.y ?? 0)}%`, width: `${radius * 2}%` }} />
          ) : null;
        })}
        {points.map((point, index) => (
          <button key={index} type="button" onClick={(event) => { event.stopPropagation(); onSelect(index); }} disabled={disabled}
            aria-label={`Punctul ${index + 1}`} style={{ left: `${Number(point.x ?? 0)}%`, top: `${Number(point.y ?? 0)}%` }}
            className={`absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-xs font-bold shadow ring-2 ring-white ${
              index === selected ? 'bg-accent-600 text-white' : 'bg-navy-900 text-white'}`}>
            {index + 1}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Formularul întreg al unui bloc. */
export function BlockForm({ block, onChange, disabled = false }: { block: Block; onChange: (block: Block) => void; disabled?: boolean }) {
  const definition = definitionOf(block);
  const values = block as unknown as Values;
  return (
    <div className="space-y-4">
      {definition.fields.map((field) => (
        <FieldInput key={field.key} field={field} value={values[field.key]} item={values} block={values} disabled={disabled}
          id={`camp-bloc-${block.id}-${field.key}`}
          onChange={(next) => onChange({ ...values, [field.key]: next } as unknown as Block)} />
      ))}
    </div>
  );
}
