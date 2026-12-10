import { PASSWORD_MIN_LENGTH } from '../utils/validation';

/** Parole des întâlnite (și variații evidente): oricât de lungi, sunt ghicite primele. */
const COMMON = ['parola', 'password', 'qwerty', 'azerty', '123456', '12345678', '123456789', '111111', 'abc123',
  'iloveyou', 'eustiu', 'romania', 'admin', 'letmein', 'welcome', 'parolamea'];

interface Strength {
  /** 0 = prea scurtă, 1–4 = slabă → foarte bună */
  level: 0 | 1 | 2 | 3 | 4;
  label: string;
  tip: string | null;
}

export function passwordStrength(password: string): Strength {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return { level: 0, label: 'Prea scurtă', tip: `Încă ${PASSWORD_MIN_LENGTH - password.length} caractere, cel puțin.` };
  }
  const simple = password.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (COMMON.some((word) => simple.includes(word)) || /^(.)\1+$/.test(password)) {
    return { level: 1, label: 'Slabă', tip: 'E o parolă des folosită: e printre primele încercate. Alege alta.' };
  }
  const kinds = [/[a-zăâîșț]/, /[A-ZĂÂÎȘȚ]/, /\d/, /[^\p{L}\d]/u].filter((pattern) => pattern.test(password)).length;
  let points = (password.length >= 8 ? 1 : 0) + (password.length >= 12 ? 1 : 0) + (password.length >= 16 ? 1 : 0) + kinds;
  if (kinds === 1) points = Math.min(points, 2);
  const level = points <= 2 ? 1 : points <= 3 ? 2 : points <= 5 ? 3 : 4;

  const tips = [
    password.length < 12 && 'Mai lungă e mai sigură: încearcă 12+ caractere, de ex. trei cuvinte fără legătură.',
    !/\d/.test(password) && 'Adaugă o cifră.',
    !/[A-ZĂÂÎȘȚ]/.test(password) && 'Adaugă o literă mare.',
    !/[^\p{L}\d]/u.test(password) && 'Adaugă un simbol (ex. ! sau -).',
  ].filter((tip): tip is string => Boolean(tip));

  const labels = ['', 'Slabă', 'Acceptabilă', 'Bună', 'Foarte bună'] as const;
  return { level: level as Strength['level'], label: labels[level], tip: level === 4 ? null : tips[0] ?? null };
}

const COLORS = ['bg-navy-200', 'bg-rose-500', 'bg-amber-500', 'bg-lime-500', 'bg-emerald-500'];
const TEXT = ['text-navy-700', 'text-rose-700', 'text-amber-700', 'text-lime-700', 'text-emerald-700'];

/** Bara de putere a parolei: 4 segmente care se umplu pe măsură ce scrii. */
export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const { level, label, tip } = passwordStrength(password);
  return (
    <div className="mt-2" data-testid="password-strength" data-level={level}>
      <div className="flex gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((segment) => (
          <span key={segment} className="h-1.5 flex-1 overflow-hidden rounded-full bg-navy-100">
            <span className={`block h-full rounded-full ${COLORS[level]} origin-left transition-transform duration-500 ease-out motion-reduce:transition-none ${
              segment <= level ? 'scale-x-100' : 'scale-x-0'}`} />
          </span>
        ))}
      </div>
      <p className="mt-1.5 text-sm" aria-live="polite">
        <span className={`font-semibold ${TEXT[level]}`}>
          {level === 4 ? '💪 ' : ''}Parolă: {label.toLowerCase()}
        </span>
        {tip && <span className="text-navy-700"> · {tip}</span>}
      </p>
    </div>
  );
}
