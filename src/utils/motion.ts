/** true dacă utilizatorul a cerut „mișcare redusă” din setările sistemului: fără animații. */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}
