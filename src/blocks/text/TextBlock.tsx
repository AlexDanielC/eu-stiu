import { INTERACTIVE_TYPES } from '../interactive';
import type { TextBlock as TextBlockData, TextVariant } from '../../types';
import { MarkdownContent } from '../../components/MarkdownContent';
import { assetUrl } from '../../utils/assets';
import type { BlockDefinition, BlockProps } from '../types';
import { requireText } from '../types';

const VARIANTS: Record<TextVariant, { label: string; icon: string; box: string; heading: string } | null> = {
  normal: null,
  atentie: { label: 'Atenție', icon: '⚠️', box: 'border-l-4 border-amber-500 bg-amber-50', heading: 'text-amber-900' },
  sfat: { label: 'Sfat', icon: '💡', box: 'border-l-4 border-emerald-500 bg-emerald-50', heading: 'text-emerald-900' },
  mit: { label: 'Mit', icon: '❌', box: 'border-l-4 border-rose-500 bg-rose-50', heading: 'text-rose-900' },
};

function TextBlockView({ block }: BlockProps<TextBlockData>) {
  const style = VARIANTS[block.variant];
  const image = block.image ? (
    <img src={assetUrl(block.image)} alt={block.imageAlt ?? ''} className="w-full rounded-2xl object-cover" loading="lazy" draggable={false} />
  ) : null;

  if (!style) {
    return (
      <div className="space-y-4" data-variant="normal">
        {block.title && <h3 className="text-xl font-bold text-navy-900">{block.title}</h3>}
        {image}
        <MarkdownContent text={block.body} />
      </div>
    );
  }

  return (
    <div role="note" className={`rounded-2xl p-5 ${style.box}`} aria-label={style.label} data-variant={block.variant}>
      <p className={`flex items-center gap-2 font-bold ${style.heading}`}>
        <span aria-hidden="true">{style.icon}</span>
        <span>{block.title ? `${style.label}: ${block.title}` : style.label}</span>
      </p>
      {image && <div className="mt-3">{image}</div>}
      <div className="mt-2">
        <MarkdownContent text={block.body} />
      </div>
    </div>
  );
}

export const textBlock: BlockDefinition<TextBlockData> = {
  type: 'text',
  label: 'Text',
  icon: '📝',
  description: 'Text formatat, cu titlu și imagine opționale. Variante colorate: Atenție, Sfat, Mit.',
  interactive: INTERACTIVE_TYPES.text,
  fields: [
    {
      key: 'variant', label: 'Stil', type: 'select', required: true,
      options: [
        { value: 'normal', label: 'Normal' },
        { value: 'atentie', label: '⚠️ Atenție' },
        { value: 'sfat', label: '💡 Sfat' },
        { value: 'mit', label: '❌ Mit' },
      ],
    },
    { key: 'title', label: 'Titlu', type: 'text' },
    { key: 'body', label: 'Text', type: 'markdown', required: true, help: '**îngroșat**, liste cu „- ”, paragrafe separate de un rând gol.' },
    { key: 'image', label: 'Imagine', type: 'image' },
    { key: 'imageAlt', label: 'Descrierea imaginii (pentru cititoare de ecran)', type: 'text' },
  ],
  empty: () => ({ type: 'text', variant: 'normal', body: '' }),
  validate: (block) => [
    ...requireText(block.body, 'Text'),
    ...(block.variant in VARIANTS ? [] : ['Stilul textului nu e valid.']),
    ...(block.image && !block.imageAlt ? ['Imaginea are nevoie de o descriere.'] : []),
  ],
  Component: TextBlockView,
};
