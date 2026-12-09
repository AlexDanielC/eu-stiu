import { useSyncExternalStore } from 'react';
import { contentStore } from '../repositories/contentStore';

/** Crește când se schimbă conținutul publicat din editor — de pus în dependențele calculelor memorate. */
export function useContentVersion(): number {
  return useSyncExternalStore(contentStore.subscribe, contentStore.version);
}
