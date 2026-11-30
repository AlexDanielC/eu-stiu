import { Link } from 'react-router-dom';

/**
 * Logo-ul „Eu Știu!”: mâna ridicată (gestul elevului care spune „Eu știu!”) pe un pătrat portocaliu,
 * plus textul „Eu Știu!” cu fontul Plus Jakarta Sans 800. Culorile și proporțiile vin din BRANDING.md
 * (din kit se aplică doar logo-ul, favicon-ul și fontul logo-ului — vezi eustiu.md, decizia 22).
 * SVG-ul e inline, ca logo-ul să nu depindă de imagini externe.
 */
type Variant = 'dark' | 'light';
type Size = 'sm' | 'md' | 'lg';

const SIZES: Record<Size, { icon: string; text: string; gap: string }> = {
  sm: { icon: 'h-8 w-8', text: 'text-lg', gap: 'gap-2.5' },
  md: { icon: 'h-10 w-10', text: 'text-xl', gap: 'gap-3' },
  lg: { icon: 'h-14 w-14', text: 'text-3xl', gap: 'gap-3' },
};

// „Eu” / „Știu!” pe fundal închis (dark) sau deschis (light)
const COLORS: Record<Variant, { eu: string; stiu: string }> = {
  dark: { eu: '#FFFFFF', stiu: '#F0954F' },
  light: { eu: '#12203F', stiu: '#C2611D' },
};

/** Doar iconița: pătratul portocaliu cu mâna albă (din src/assets/brand/logo-icon.svg). */
export function LogoMark({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="17" fill="#E8823A" />
      <g transform="translate(5.6 5.6) scale(0.82)">
        <g transform="translate(1 1)" stroke="#FFFFFF" strokeLinecap="round">
          <line x1="24" y1="36" x2="24" y2="16.5" strokeWidth="7" />
          <line x1="32.5" y1="36" x2="32.5" y2="10.5" strokeWidth="7" />
          <line x1="41" y1="36" x2="41" y2="13" strokeWidth="7" />
          <line x1="48.75" y1="38" x2="48.75" y2="20" strokeWidth="6" />
          <line x1="22" y1="43" x2="13.5" y2="32" strokeWidth="7.5" />
        </g>
        <rect x="21.5" y="31" width="31.5" height="22" rx="10" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

interface LogoProps {
  variant?: Variant;
  size?: Size;
  /** Logo-ul duce la pagina principală (implicit da). */
  link?: boolean;
}

export function Logo({ variant = 'dark', size = 'md', link = true }: LogoProps) {
  const s = SIZES[size];
  const c = COLORS[variant];
  const content = (
    <>
      <LogoMark className={s.icon} />
      <span className={`font-brand ${s.text} leading-none`} aria-hidden={link ? true : undefined}>
        <span style={{ color: c.eu }}>Eu</span> <span style={{ color: c.stiu }}>Știu!</span>
      </span>
    </>
  );

  if (!link) {
    return (
      <span className={`inline-flex items-center ${s.gap}`} role="img" aria-label="Eu Știu!">
        {content}
      </span>
    );
  }
  return (
    <Link to="/" className={`inline-flex items-center ${s.gap} rounded-lg`} aria-label="Eu Știu! — pagina principală" data-testid="logo">
      {content}
    </Link>
  );
}
