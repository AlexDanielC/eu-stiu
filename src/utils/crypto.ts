/** Id-uri unice (UUID v4), generate în browser. */
export function generateId(): string {
  return crypto.randomUUID();
}
