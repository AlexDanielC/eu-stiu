import { useId, useState } from 'react';
import { fieldId } from './editorUi';

/** Propuneri potrivite pentru o platformă de pregătire pentru urgențe; se poate tasta și orice alt emoji. */
const GROUPS: { label: string; emojis: string[] }[] = [
  { label: 'Pericole', emojis: ['🔥', '🌍', '🌊', '🌪️', '⛈️', '⚡', '❄️', '☀️', '🌋', '☣️', '☢️', '💨', '🧯', '⚠️'] },
  { label: 'Ajutor', emojis: ['🚑', '🚒', '🚓', '🏥', '🩹', '❤️', '🫀', '🧑‍🚒', '🦺', '🆘', '📞', '📻', '🔦', '🧭'] },
  { label: 'Locuri', emojis: ['🏠', '🏚️', '🏢', '🏫', '🚗', '🚌', '🚆', '🏔️', '🌲', '🏖️', '🛣️', '🧳', '🎒', '🗺️'] },
  { label: 'Insigne', emojis: ['🏅', '🥇', '🏆', '⭐', '🌟', '🎖️', '🛡️', '💪', '🧠', '🎯', '🚀', '👑', '💎', '🔑'] },
];

interface EmojiPickerProps {
  field: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

/** Alegerea unui emoji: grila de propuneri + câmp pentru orice alt emoji (de pe tastatura telefonului sau Win + .). */
export function EmojiPicker({ field, label, value, onChange, error, disabled }: EmojiPickerProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const id = fieldId(field);

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-navy-900">{label}</label>
      <div className="mt-1 flex items-stretch gap-2">
        <input id={id} value={value} disabled={disabled} maxLength={16} inputMode="text"
          onChange={(event) => onChange(event.target.value.trim())}
          aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : `${id}-hint`}
          className={`h-12 w-20 rounded-xl border bg-white px-3 text-center text-2xl outline-none focus:ring-2 disabled:bg-navy-50 ${
            error ? 'border-rose-400 focus:ring-rose-200' : 'border-navy-200 focus:border-accent-500 focus:ring-accent-100'}`} />
        <button type="button" disabled={disabled} onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls={panelId}
          className="rounded-xl border border-navy-200 px-3 text-sm font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-50">
          {open ? 'Ascunde propunerile' : 'Alege din listă'}
        </button>
      </div>
      {error
        ? <p id={`${id}-error`} className="mt-1 text-sm font-medium text-rose-700">{error}</p>
        : <p id={`${id}-hint`} className="mt-1 text-xs text-navy-500">Alege din listă sau scrie/lipește orice emoji (pe Windows: tasta Win + punct).</p>}
      {open && (
        <div id={panelId} className="mt-2 space-y-3 rounded-2xl border border-navy-100 bg-white p-3 shadow-sm" data-testid="emoji-uri">
          {GROUPS.map((group) => (
            <fieldset key={group.label}>
              <legend className="text-xs font-semibold uppercase tracking-wide text-navy-500">{group.label}</legend>
              <div className="mt-1 flex flex-wrap gap-1">
                {group.emojis.map((emoji) => (
                  <button key={emoji} type="button" aria-label={`Alege ${emoji}`} aria-pressed={value === emoji}
                    onClick={() => { onChange(emoji); setOpen(false); document.getElementById(id)?.focus(); }}
                    className={`flex h-10 w-10 items-center justify-center rounded-lg text-xl transition hover:bg-accent-50 ${
                      value === emoji ? 'bg-accent-100 ring-2 ring-accent-500' : ''}`}>
                    {emoji}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      )}
    </div>
  );
}
