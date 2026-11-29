import { DANGER_AT_SEC, WARNING_AT_SEC } from '../services/scenarioService';

interface ScenarioTimerProps {
  remainingMs: number;
  limitMs: number;
  paused: boolean;
  vibration: { supported: boolean; enabled: boolean; toggle: () => void };
}

type Level = 'normal' | 'warning' | 'danger';

export function timerLevel(secondsLeft: number, limitSec: number): Level {
  if (secondsLeft <= DANGER_AT_SEC) return 'danger';
  if (limitSec > WARNING_AT_SEC && secondsLeft <= WARNING_AT_SEC) return 'warning';
  return 'normal';
}

const barColors: Record<Level, string> = {
  normal: 'bg-emerald-500',
  warning: 'bg-accent-500',
  danger: 'bg-rose-600 motion-safe:animate-urgent',
};

const textColors: Record<Level, string> = {
  normal: 'text-navy-800',
  warning: 'text-accent-700',
  danger: 'text-rose-700',
};

/** Bara cronometrului + secundele rămase + butonul pentru vibrații (doar pe ecrane tactile). */
export function ScenarioTimer({ remainingMs, limitMs, paused, vibration }: ScenarioTimerProps) {
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const level = timerLevel(secondsLeft, limitMs / 1000);
  const percent = Math.max(0, Math.min(100, (remainingMs / limitMs) * 100));
  const touch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

  return (
    <div className="space-y-2" data-timer-level={level}>
      <div className="flex items-center justify-between gap-3">
        <p className={`text-sm font-bold tabular-nums ${textColors[level]}`} role="timer" aria-label={`Timp rămas: ${secondsLeft} secunde`}>
          <span aria-hidden="true">⏱ </span>
          {secondsLeft} s{paused && <span className="ml-2 font-medium text-navy-500">(pauză)</span>}
        </p>
        {vibration.supported && touch && (
          <button
            type="button"
            onClick={vibration.toggle}
            data-testid="vibration-toggle"
            aria-pressed={vibration.enabled}
            className="rounded-lg border border-navy-100 px-2.5 py-1 text-xs font-semibold text-navy-700 hover:bg-navy-50"
          >
            <span aria-hidden="true">📳</span> Vibrații {vibration.enabled ? 'pornite' : 'oprite'}
          </button>
        )}
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-navy-100" aria-hidden="true">
        <div
          className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-100 motion-safe:ease-linear ${barColors[level]}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
