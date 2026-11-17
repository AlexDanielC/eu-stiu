/**
 * Hash pentru parole: SHA-256(salt + parolă), cu Web Crypto API.
 * Limitare cunoscută: aplicația rulează doar în browser (fără server), deci
 * protecția este educațională, nu de nivel producție.
 */

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  return toHex(await crypto.subtle.digest('SHA-256', data));
}

export function generateSalt(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return toHex(bytes.buffer);
}

export function hashPassword(password: string, salt: string): Promise<string> {
  return sha256Hex(salt + password);
}

export function generateId(): string {
  return crypto.randomUUID();
}
