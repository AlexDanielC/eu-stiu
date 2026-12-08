import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { CategoryProgress, RoundPoint } from '../../services/readinessService';
import { formatDateTime } from '../../utils/format';
import { prefersReducedMotion } from '../../utils/motion';

const NAVY = '#173c66';
const NAVY_SOFT = '#d6e2f0';
const ACCENT = '#f97316';
const GREEN = '#10b981';
const TICK = { fill: '#173c66', fontSize: 12 };

/** Card cu titlu, explicație și, pentru cititoarele de ecran, rezumatul graficului în cuvinte. */
function ChartCard({ id, icon, title, hint, summary, children, className = '' }: {
  id: string; icon: string; title: string; hint: string; summary: string; children: ReactNode; className?: string;
}) {
  return (
    <section aria-labelledby={id} className={`rounded-3xl border border-navy-100 bg-white p-5 shadow-sm ${className}`}>
      <h3 id={id} className="text-lg font-bold text-navy-900"><span aria-hidden="true">{icon} </span>{title}</h3>
      <p className="mt-1 text-sm text-navy-700">{hint}</p>
      <p className="sr-only">{summary}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function EmptyChart({ text, action, to }: { text: string; action: string; to: string }) {
  return (
    <div className="flex h-56 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-navy-200 bg-navy-50/60 p-6 text-center">
      <p className="font-medium text-navy-800">{text}</p>
      <Link to={to} className="rounded-xl bg-accent-700 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-600">
        {action}
      </Link>
    </div>
  );
}

function TooltipBox({ children }: { children: ReactNode }) {
  return <div className="rounded-xl bg-navy-900 px-3 py-2 text-sm text-white shadow-lg">{children}</div>;
}

// ——— 1. Evoluția în timp ———

export function EvolutionChart({ points, categoryTitle }: { points: RoundPoint[]; categoryTitle: (id: string | null) => string }) {
  const animate = !prefersReducedMotion();
  const last = points.at(-1);
  const first = points[0];
  const summary = points.length
    ? `${points.length} runde. Prima: ${first?.percent}% corecte. Ultima: ${last?.percent}% corecte.`
    : 'Nicio rundă încă.';

  return (
    <ChartCard id="grafic-evolutie" icon="📈" title="Evoluția ta" className="lg:col-span-2"
      hint="Procentul de răspunsuri corecte la fiecare rundă terminată. Linia urcă pe măsură ce reflexele se formează." summary={summary}>
      {points.length === 0 ? (
        <EmptyChart text="Fă prima rundă de scenarii ca să apară graficul." action="Începe o rundă" to="/exerseaza" />
      ) : (
        <div className="h-60" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 10, right: 12, bottom: 0, left: -16 }}>
              <defs>
                <linearGradient id="evolutie-umplere" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={ACCENT} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={ACCENT} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={NAVY_SOFT} strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="index" tick={TICK} tickLine={false} axisLine={{ stroke: NAVY_SOFT }} tickFormatter={(value: number) => `#${value}`} />
              <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={TICK} tickLine={false} axisLine={false} tickFormatter={(value: number) => `${value}%`} />
              <ReferenceLine y={80} stroke={GREEN} strokeDasharray="6 4" label={{ value: 'țintă 80%', position: 'insideTopRight', fill: '#047857', fontSize: 12 }} />
              <Tooltip cursor={{ stroke: NAVY, strokeDasharray: '3 3' }} content={({ active, payload }) => {
                const point = payload?.[0]?.payload as RoundPoint | undefined;
                if (!active || !point) return null;
                return (
                  <TooltipBox>
                    <p className="font-bold">Runda #{point.index}: {point.correct} din {point.total}</p>
                    <p className="text-navy-200">{categoryTitle(point.categoryId)} · {formatDateTime(point.finishedAt)}</p>
                  </TooltipBox>
                );
              }} />
              <Area type="monotone" dataKey="percent" stroke={ACCENT} strokeWidth={3} fill="url(#evolutie-umplere)" isAnimationActive={animate} animationDuration={1200}
                dot={{ r: 4, fill: '#fff', stroke: ACCENT, strokeWidth: 2 }} activeDot={{ r: 7, fill: ACCENT, stroke: '#fff', strokeWidth: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}

// ——— 2. Progres pe categorii ———

export function CategoryChart({ categories }: { categories: CategoryProgress[] }) {
  const animate = !prefersReducedMotion();
  const data = categories.map((item) => ({ name: `${item.category.icon} ${item.category.title}`, percent: item.percent, complete: item.complete }));
  const summary = categories.map((item) => `${item.category.title}: ${item.percent}%`).join('. ');

  return (
    <ChartCard id="grafic-categorii" icon="🗂️" title="Progres pe categorii"
      hint="Cât ai făcut din fiecare categorie: scenarii rezolvate și lecții terminate." summary={summary}>
      <div style={{ height: Math.max(140, data.length * 56) }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 44, bottom: 0, left: 0 }} barCategoryGap={14}>
            <XAxis type="number" domain={[0, 100]} hide />
            <YAxis type="category" dataKey="name" width={150} tick={TICK} tickLine={false} axisLine={false} />
            <Bar dataKey="percent" radius={[0, 10, 10, 0]} background={{ fill: '#eef3f9', radius: 10 }} isAnimationActive={animate} animationDuration={1000}>
              {data.map((item) => <Cell key={item.name} fill={item.complete ? GREEN : ACCENT} />)}
              <LabelList dataKey="percent" position="right" formatter={(value: number) => `${value}%`} fill={NAVY} fontSize={13} fontWeight={700} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

// ——— 3. Timp de reacție ———

export function ReactionChart({ categories }: { categories: CategoryProgress[] }) {
  const animate = !prefersReducedMotion();
  const data = categories
    .filter((item) => item.avgReactionSec !== null)
    .map((item) => ({ name: `${item.category.icon} ${item.category.title}`, seconds: item.avgReactionSec ?? 0 }))
    // o bară vizibilă și pentru răspunsurile foarte rapide
    .map((item) => ({ ...item, bar: Math.max(item.seconds, 0.4) }));
  const summary = data.length ? data.map((item) => `${item.name}: ${item.seconds} secunde în medie`).join('. ') : 'Niciun răspuns corect încă.';

  return (
    <ChartCard id="grafic-reactie" icon="⚡" title="Timp de reacție"
      hint="Cât de repede răspunzi corect, în medie (cel mai bun timp la fiecare scenariu). Mai puțin = mai bine." summary={summary}>
      {data.length === 0 ? (
        <EmptyChart text="Rezolvă corect un scenariu ca să-ți vezi timpul de reacție." action="Exersează" to="/exerseaza" />
      ) : (
        <div style={{ height: Math.max(140, data.length * 56) }} aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 52, bottom: 0, left: 0 }} barCategoryGap={14}>
              <XAxis type="number" domain={[0, (max: number) => Math.max(max, 10)]} hide />
              <YAxis type="category" dataKey="name" width={150} tick={TICK} tickLine={false} axisLine={false} />
              <Bar dataKey="bar" radius={[0, 10, 10, 0]} isAnimationActive={animate} animationDuration={1000}>
                {data.map((item) => <Cell key={item.name} fill={item.seconds < 5 ? GREEN : item.seconds < 12 ? NAVY : ACCENT} />)}
                <LabelList dataKey="seconds" position="right" formatter={(value: number) => (value < 1 ? 'sub 1 s' : `${String(value).replace('.', ',')} s`)} fill={NAVY} fontSize={13} fontWeight={700} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
