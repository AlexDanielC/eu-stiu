import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { prefersReducedMotion } from '../utils/motion';

/**
 * Linkurile cu ancoră (ex. /progres#insigne, /categorii/cutremur#scenarii): Layout urcă pagina sus la fiecare
 * schimbare de pagină, deci coborâm la ancoră după afișare.
 */
export function useScrollToHash(): void {
  const { hash, pathname } = useLocation();
  useEffect(() => {
    if (!hash) return undefined;
    // după efectul din Layout (care rulează după cel al paginii și urcă sus)
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      target?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, pathname]);
}
