import type { ComponentType } from 'react';
import type { Block, BlockType } from '../types';

/**
 * Contractul fiecărui tip de bloc (decizia 19): pe lângă componentă, un bloc își descrie
 * câmpurile, ca editorul admin (etapa 7) să-și poată genera singur formularele.
 */
export type FieldType =
  | 'text' // un rând de text
  | 'textarea' // text lung, simplu
  | 'markdown' // text lung cu formatare
  | 'select' // o variantă din listă
  | 'boolean' // da / nu
  | 'number'
  | 'image' // cale sau adresă de imagine
  | 'stringList' // listă de texte (ex. pașii, ideile-cheie)
  | 'list' // listă de obiecte, fiecare cu `itemFields`
  | 'imagePoint'; // poziție pe imagine (x, y în procente), aleasă prin click în editor

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  options?: { value: string; label: string }[];
  itemFields?: FieldDef[];
  /** Câte elemente poate avea o listă. */
  min?: number;
  max?: number;
}

export interface BlockProps<T extends Block> {
  block: T;
  /** Blocul a fost deja terminat (în această vizită sau salvat în cont). */
  done: boolean;
  /** Se apelează când utilizatorul termină blocul; quiz-ul trimite și scorul. */
  onDone: (score?: number) => void;
}

export interface BlockDefinition<T extends Block> {
  type: T['type'];
  /** Numele tipului, în română (în editor și în eticheta blocului). */
  label: string;
  icon: string;
  description: string;
  /** Contează la terminarea lecției? */
  interactive: boolean;
  fields: FieldDef[];
  /** Lista problemelor (în română); goală = blocul e valid. */
  validate: (block: T) => string[];
  Component: ComponentType<BlockProps<T>>;
}

/** Registrul: câte o definiție pentru FIECARE tip de bloc — TypeScript nu permite să lipsească vreunul. */
export type BlockRegistry = { [K in BlockType]: BlockDefinition<Extract<Block, { type: K }>> };

// ——— Ajutoare pentru validare ———

export function requireText(value: string | undefined, label: string): string[] {
  return value && value.trim().length > 0 ? [] : [`„${label}” lipsește.`];
}

export function requirePercent(value: number, label: string): string[] {
  return Number.isFinite(value) && value >= 0 && value <= 100 ? [] : [`„${label}” trebuie să fie între 0 și 100.`];
}
