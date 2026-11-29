import { useCallback, useState } from 'react';
import { PreferencesRepository } from '../repositories/PreferencesRepository';

/**
 * Vibrații pentru avertizările cronometrului. Merg doar unde browserul le permite
 * (Android); iPhone (Safari) nu oferă vibrații site-urilor — acolo rămân doar culorile.
 */
export function useVibration() {
  const supported = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  const [enabled, setEnabled] = useState(() => PreferencesRepository.getVibration());

  const toggle = useCallback(() => {
    PreferencesRepository.setVibration(!enabled);
    setEnabled(!enabled);
  }, [enabled]);

  const vibrate = useCallback(
    (pattern: number | number[]) => {
      if (supported && enabled) navigator.vibrate(pattern);
    },
    [supported, enabled],
  );

  return { supported, enabled, toggle, vibrate };
}
