import { LessonRepository } from '../../repositories/LessonRepository';
import { LogoMark } from '../Logo';

/**
 * Ilustrația din bannerul paginii principale: mâna ridicată din logo în centru, iar în jurul ei,
 * pe o „orbită”, temele platformei (iconițele categoriilor), care plutesc ușor.
 * Doar HTML/CSS/SVG (fără imagini sau video); mișcarea se oprește la „mișcare redusă”.
 */

// Pozițiile celor 6 teme pe cerc (procente din pătratul ilustrației): sus, dreapta-sus, dreapta-jos, jos, stânga-jos, stânga-sus
const POSITIONS = [
  { left: 50, top: 9 },
  { left: 86, top: 30 },
  { left: 86, top: 70 },
  { left: 50, top: 91 },
  { left: 14, top: 70 },
  { left: 14, top: 30 },
];

export function HeroIllustration() {
  const categories = LessonRepository.getCategories().slice(0, POSITIONS.length);

  return (
    <div className="mx-auto w-full max-w-[19rem] sm:max-w-sm lg:max-w-md" aria-hidden="true" data-testid="hero-illustration">
      <div className="relative aspect-square">
        {/* lumina caldă din spatele mâinii */}
        <div className="absolute left-1/2 top-1/2 h-3/5 w-3/5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-500/25 blur-3xl" />

        {/* orbitele */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
          <circle cx="50" cy="50" r="41" fill="none" stroke="var(--color-navy-700)" strokeWidth="0.5" strokeDasharray="1.5 2" />
          <circle cx="50" cy="50" r="27" fill="none" stroke="var(--color-navy-700)" strokeWidth="0.5" />
          {/* mici „scântei” pe orbite */}
          <circle cx="79" cy="21" r="0.9" fill="var(--color-accent-400)" />
          <circle cx="21" cy="79" r="0.9" fill="var(--color-accent-400)" />
          <circle cx="23" cy="50" r="0.7" fill="var(--color-navy-300)" />
          <circle cx="77" cy="50" r="0.7" fill="var(--color-navy-300)" />
        </svg>

        {/* mâna ridicată, în centru */}
        <div className="absolute left-1/2 top-1/2 w-[34%] -translate-x-1/2 -translate-y-1/2">
          <div className="rounded-[27%] shadow-2xl shadow-accent-500/30 ring-8 ring-accent-500/15">
            <LogoMark className="h-full w-full" />
          </div>
        </div>

        {/* temele, pe orbită */}
        {categories.map((category, index) => {
          const position = POSITIONS[index];
          if (!position) return null;
          return (
            <div
              key={category.id}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${position.left}%`, top: `${position.top}%` }}
            >
              <div className="flex flex-col items-center gap-1.5 motion-safe:animate-float" style={{ animationDelay: `${index * -1.1}s` }}>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-navy-700 bg-navy-800 text-2xl shadow-lg shadow-navy-950/40 sm:h-14 sm:w-14 sm:text-3xl">
                  {category.icon}
                </span>
                <span className="hidden whitespace-nowrap rounded-full bg-navy-800/80 px-2 py-0.5 text-[11px] font-semibold text-navy-100 sm:block">
                  {shortTitle(category.title)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Titlu scurt pentru etichetele din ilustrație. */
function shortTitle(title: string): string {
  const short: Record<string, string> = {
    'Incendii și casă': 'Incendii',
    'Accidente auto': 'Accidente',
    'Siguranță digitală și financiară': 'Siguranță online',
    'Conflict în public': 'Conflicte',
    'Situații sociale dificile': 'Situații sociale',
  };
  return short[title] ?? title;
}
