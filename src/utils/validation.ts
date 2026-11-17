export const PASSWORD_MIN_LENGTH = 6;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateName(name: string): string | null {
  const value = name.trim();
  if (value.length === 0) return 'Scrie-ți numele.';
  if (value.length < 2) return 'Numele trebuie să aibă cel puțin 2 caractere.';
  if (value.length > 60) return 'Numele poate avea cel mult 60 de caractere.';
  return null;
}

export function validateEmail(email: string): string | null {
  const value = email.trim();
  if (value.length === 0) return 'Scrie adresa de email.';
  if (!EMAIL_PATTERN.test(value)) return 'Adresa de email nu pare corectă (ex. nume@exemplu.ro).';
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length === 0) return 'Alege o parolă.';
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Parola trebuie să aibă cel puțin ${PASSWORD_MIN_LENGTH} caractere.`;
  }
  return null;
}

export function validatePasswordConfirm(password: string, confirm: string): string | null {
  if (confirm.length === 0) return 'Scrie parola încă o dată.';
  if (password !== confirm) return 'Parolele nu coincid.';
  return null;
}
