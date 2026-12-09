import { INTERACTIVE_TYPES } from '../interactive';
import { useState } from 'react';
import {
  DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { OrderBlock as OrderBlockData } from '../../types';
import { shuffle } from '../../utils/random';
import type { BlockDefinition, BlockProps } from '../types';
import { requireText } from '../types';

const SHOW_ANSWER_AFTER = 2;
type Status = 'idle' | 'checked' | 'solved' | 'revealed';

/** Amestecă pașii, dar niciodată direct în ordinea corectă. */
function shuffledSteps(count: number): number[] {
  const correct = Array.from({ length: count }, (_, i) => i);
  if (count < 2) return correct;
  let order = shuffle(correct);
  while (order.every((value, index) => value === index)) order = shuffle(correct);
  return order;
}

function OrderBlockView({ block, onDone }: BlockProps<OrderBlockData>) {
  const [order, setOrder] = useState(() => shuffledSteps(block.steps.length));
  const [status, setStatus] = useState<Status>('idle');
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const finished = status === 'solved' || status === 'revealed';

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function move(from: number, to: number) {
    if (finished || to < 0 || to >= order.length) return;
    setOrder((current) => arrayMove(current, from, to));
    setStatus('idle');
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    move(order.indexOf(Number(active.id)), order.indexOf(Number(over.id)));
  }

  function check() {
    if (order.every((step, index) => step === index)) {
      setStatus('solved');
      onDone();
      return;
    }
    setStatus('checked');
    setWrongAttempts((n) => n + 1);
    setShakeKey((n) => n + 1);
  }

  function reveal() {
    setOrder(block.steps.map((_, i) => i));
    setStatus('revealed');
    onDone();
  }

  const correctCount = order.filter((step, index) => step === index).length;

  return (
    <div className="space-y-4" data-block-status={status}>
      <p className="font-semibold text-navy-900">{block.instruction}</p>
      <p className="text-sm text-navy-700">
        Trage pașii în ordinea corectă sau folosește săgețile ↑ ↓.
      </p>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={order.map(String)} strategy={verticalListSortingStrategy}>
          <ol key={shakeKey} className={`space-y-2 ${shakeKey > 0 && status === 'checked' ? 'motion-safe:animate-shake' : ''}`}>
            {order.map((step, index) => (
              <SortableStep
                key={step}
                id={String(step)}
                text={block.steps[step] ?? ''}
                position={index}
                total={order.length}
                state={status === 'idle' ? 'neutral' : step === index ? 'right' : 'wrong'}
                locked={finished}
                onMove={move}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      <div aria-live="polite">
        {status === 'checked' && (
          <p className="font-semibold text-rose-800" role="status">
            {correctCount} din {order.length} pași sunt la locul lor. Mută-i pe cei roșii și verifică din nou.
          </p>
        )}
        {finished && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 motion-safe:animate-pop" role="status">
            <p className="font-bold text-emerald-900">
              {status === 'solved' ? '✅ Corect! Ai pus pașii în ordinea bună.' : '📋 Aceasta este ordinea corectă.'}
            </p>
            <p className="mt-1 text-navy-800">{block.explanation}</p>
          </div>
        )}
      </div>

      {!finished && (
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={check} className="rounded-xl bg-accent-700 px-5 py-2.5 font-semibold text-white hover:bg-accent-600">
            Verifică ordinea
          </button>
          {wrongAttempts >= SHOW_ANSWER_AFTER && (
            <button type="button" onClick={reveal} className="rounded-xl border border-navy-200 bg-white px-5 py-2.5 font-semibold text-navy-800 hover:bg-navy-50">
              Arată ordinea corectă
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface SortableStepProps {
  id: string;
  text: string;
  position: number;
  total: number;
  state: 'neutral' | 'right' | 'wrong';
  locked: boolean;
  onMove: (from: number, to: number) => void;
}

const stateStyles = {
  neutral: 'border-navy-100 bg-white',
  right: 'border-emerald-400 bg-emerald-50',
  wrong: 'border-rose-400 bg-rose-50',
};

function SortableStep({ id, text, position, total, state, locked, onMove }: SortableStepProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled: locked });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <li
      ref={setNodeRef}
      style={style}
      data-step={id}
      data-state={state}
      className={`flex items-center gap-2 rounded-xl border-2 p-2 pl-3 ${stateStyles[state]} ${isDragging ? 'relative z-10 shadow-lg' : ''}`}
    >
      <span
        {...attributes}
        {...listeners}
        aria-label={`Pasul de pe poziția ${position + 1}: ${text}. Trage pentru a-l muta.`}
        className={`flex min-w-0 flex-1 items-center gap-3 py-1 ${locked ? '' : 'cursor-grab touch-none active:cursor-grabbing'}`}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm font-bold text-navy-800">
          {position + 1}
        </span>
        <span className="text-navy-900">{text}</span>
      </span>
      {!locked && (
        <span className="flex shrink-0 flex-col gap-1">
          <button
            type="button"
            onClick={() => onMove(position, position - 1)}
            disabled={position === 0}
            aria-label={`Mută „${text}” mai sus`}
            className="rounded-md px-2 text-navy-700 hover:bg-navy-100 disabled:opacity-30"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={() => onMove(position, position + 1)}
            disabled={position === total - 1}
            aria-label={`Mută „${text}” mai jos`}
            className="rounded-md px-2 text-navy-700 hover:bg-navy-100 disabled:opacity-30"
          >
            ↓
          </button>
        </span>
      )}
    </li>
  );
}

export const orderBlock: BlockDefinition<OrderBlockData> = {
  type: 'order',
  label: 'Ordonează pașii',
  icon: '🔢',
  description: 'Utilizatorul trage pașii în ordinea corectă (sau îi mută cu săgețile).',
  interactive: INTERACTIVE_TYPES.order,
  fields: [
    { key: 'instruction', label: 'Cerința', type: 'text', required: true },
    { key: 'steps', label: 'Pașii, în ordinea corectă', type: 'stringList', required: true, min: 3, max: 8, help: 'Platforma îi amestecă automat.' },
    { key: 'explanation', label: 'Explicația de la final', type: 'textarea', required: true },
  ],
  empty: () => ({ type: 'order', instruction: '', steps: ['', '', ''], explanation: '' }),
  validate: (block) => [
    ...requireText(block.instruction, 'Cerința'),
    ...requireText(block.explanation, 'Explicația'),
    ...(block.steps.length >= 3 && block.steps.length <= 8 ? [] : ['Pune între 3 și 8 pași.']),
    ...(block.steps.every((step) => step.trim()) ? [] : ['Completează textul fiecărui pas.']),
  ],
  Component: OrderBlockView,
};
