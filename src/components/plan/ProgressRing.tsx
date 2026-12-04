/** Cerc de progres animat (0–100), cu procentul în mijloc. */
export function ProgressRing({ value, size = 64, stroke = 7, label, tone = 'accent', children }: {
  value: number;
  size?: number;
  stroke?: number;
  /** Textul pentru cititoarele de ecran, ex. „Contacte: 50%”. */
  label: string;
  tone?: 'accent' | 'light';
  children?: React.ReactNode;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const done = clamped >= 100;
  const track = tone === 'light' ? 'rgb(255 255 255 / 0.15)' : 'var(--color-navy-100)';
  const color = done ? '#10b981' : 'var(--color-accent-500)';

  return (
    <div className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference * (1 - clamped / 100)}
          className="motion-safe:transition-[stroke-dashoffset,stroke] motion-safe:duration-700 motion-safe:ease-out"
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-center" aria-hidden="true">
        {children ?? <span className={`text-sm font-bold ${tone === 'light' ? 'text-white' : 'text-navy-900'}`}>{done ? '✓' : `${clamped}%`}</span>}
      </span>
    </div>
  );
}
