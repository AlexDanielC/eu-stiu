/**
 * Calea completă a unei imagini din conținut: „ilustratii/bucatarie.svg” → „/eu-stiu/ilustratii/bucatarie.svg”
 * pe site-ul publicat. Adresele complete (https://…) rămân neschimbate.
 */
export function assetUrl(path: string): string {
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path;
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}
