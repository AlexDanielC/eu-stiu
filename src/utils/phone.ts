/**
 * Numere de telefon pentru contactele din plan.
 * Acceptate: românești (07xx xxx xxx, 02x / 03x fix, sau cu +40) și din străinătate, cu prefixul țării (+49… sau 0049…).
 */

/** Filtrul din câmp: păstrează doar cifre, spații și „+” la început (orice altceva tastat sau lipit dispare). */
export function sanitizePhone(input: string): string {
  const trimmedStart = input.replace(/^\s+/, '');
  const plus = trimmedStart.startsWith('+') ? '+' : '';
  const rest = trimmedStart.slice(plus.length).replace(/[^\d ]/g, '').replace(/ {2,}/g, ' ');
  return (plus + rest).slice(0, 22);
}

const digitsOf = (phone: string) => phone.replace(/\D/g, '');

export type PhoneKind = 'ro' | 'international';

/** null = număr valid; altfel mesajul de eroare, în română. */
export function validatePhone(phone: string): string | null {
  const value = phone.trim();
  const digits = digitsOf(value);
  if (!value) return 'Scrie numărul de telefon.';
  if (value.startsWith('+')) {
    // + prefixul țării + număr: în total 8–15 cifre (standardul internațional)
    if (digits.startsWith('40')) return digits.length === 11 ? null : 'Un număr românesc cu +40 are 9 cifre după prefix (ex. +40 722 123 456).';
    return digits.length >= 8 && digits.length <= 15 ? null : 'Numărul din străinătate pare incomplet (ex. +49 151 2345 6789).';
  }
  if (value.startsWith('00')) {
    return digits.length >= 10 && digits.length <= 17 ? null : 'Numărul din străinătate pare incomplet (ex. 0049 151 2345 6789).';
  }
  if (value.startsWith('0')) {
    return digits.length === 10 ? null : 'Un număr românesc are 10 cifre (ex. 0722 123 456).';
  }
  return 'Scrie numărul complet: 07xx xxx xxx, sau cu prefixul țării pentru străinătate (ex. +49…).';
}

/** Aranjează cifrele frumos: 0722 123 456, +40 722 123 456; numerele străine rămân cum au fost scrise. */
export function formatPhone(phone: string): string {
  const value = phone.trim();
  const digits = digitsOf(value);
  if (/^0\d{9}$/.test(digits) && !value.startsWith('+')) return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  if (value.startsWith('+') && /^40\d{9}$/.test(digits)) return `+40 ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  return value.replace(/\s+/g, ' ');
}

/** Pentru linkul „tel:” (apel cu o atingere): doar cifre și „+”; „00” devine „+”. */
export function telHref(phone: string): string {
  const value = phone.trim();
  const digits = digitsOf(value);
  if (value.startsWith('+')) return `tel:+${digits}`;
  if (value.startsWith('00')) return `tel:+${digits.slice(2)}`;
  return `tel:${digits}`;
}
