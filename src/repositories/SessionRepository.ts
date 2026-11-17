import type { Session } from '../types';
import { readJson, removeKey, writeJson } from '../utils/storage';

const KEY = 'session';

export const SessionRepository = {
  get(): Session | null {
    return readJson<Session | null>(KEY, null);
  },

  save(session: Session): void {
    writeJson(KEY, session);
  },

  clear(): void {
    removeKey(KEY);
  },
};
