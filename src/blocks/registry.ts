import type { Block, BlockType } from '../types';
import { annotatedBlock } from './annotated/AnnotatedBlock';
import { choiceBlock } from './choice/ChoiceBlock';
import { compareBlock } from './compare/CompareBlock';
import { hazardsBlock } from './hazards/HazardsBlock';
import { keyPointsBlock } from './keyPoints/KeyPointsBlock';
import { matchBlock } from './match/MatchBlock';
import { orderBlock } from './order/OrderBlock';
import { quizBlock } from './quiz/QuizBlock';
import { sortBlock } from './sort/SortBlock';
import { textBlock } from './text/TextBlock';
import { trueFalseBlock } from './trueFalse/TrueFalseBlock';
import type { BlockDefinition, BlockRegistry } from './types';

/**
 * Toate tipurile de blocuri ale platformei (decizia 19). Un tip nou se adaugă aici;
 * TypeScript nu compilează dacă un tip din `Block` nu are definiție.
 * Editorul admin (etapa 7) va construi formularele din `fields` ale fiecărei definiții.
 */
export const BLOCKS: BlockRegistry = {
  text: textBlock,
  keyPoints: keyPointsBlock,
  quiz: quizBlock,
  order: orderBlock,
  trueFalse: trueFalseBlock,
  hazards: hazardsBlock,
  annotated: annotatedBlock,
  match: matchBlock,
  sort: sortBlock,
  compare: compareBlock,
  choice: choiceBlock,
};

export function definitionOf<T extends Block>(block: T): BlockDefinition<T> {
  return BLOCKS[block.type as BlockType] as unknown as BlockDefinition<T>;
}

export function isKnownBlock(block: { type?: unknown }): block is Block {
  return typeof block.type === 'string' && block.type in BLOCKS;
}

export function validateBlock(block: Block): string[] {
  return isKnownBlock(block) ? definitionOf(block).validate(block) : [`Tip de bloc necunoscut: ${String((block as { type?: unknown }).type)}`];
}

export function isInteractive(block: Block): boolean {
  return isKnownBlock(block) && definitionOf(block).interactive;
}

export { interactiveBlockIds } from './interactive';
