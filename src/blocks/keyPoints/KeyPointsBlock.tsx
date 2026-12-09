import { INTERACTIVE_TYPES } from '../interactive';
import type { KeyPointsBlock as KeyPointsBlockData } from '../../types';
import { KeyPoints } from '../../components/KeyPoints';
import type { BlockDefinition, BlockProps } from '../types';

function KeyPointsBlockView({ block }: BlockProps<KeyPointsBlockData>) {
  return <KeyPoints points={block.points} />;
}

export const keyPointsBlock: BlockDefinition<KeyPointsBlockData> = {
  type: 'keyPoints',
  label: 'Reține',
  icon: '📌',
  description: 'Ideile-cheie ale capitolului, într-o listă scurtă.',
  interactive: INTERACTIVE_TYPES.keyPoints,
  fields: [{ key: 'points', label: 'Idei-cheie', type: 'stringList', required: true, min: 1 }],
  empty: () => ({ type: 'keyPoints', points: [''] }),
  validate: (block) => (block.points.filter((point) => point.trim()).length > 0 ? [] : ['Adaugă cel puțin o idee-cheie.']),
  Component: KeyPointsBlockView,
};
