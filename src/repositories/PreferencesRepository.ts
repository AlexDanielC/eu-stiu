import { readJson, writeJson } from '../utils/storage';

/** Preferințe ale browserului curent (nu ale contului). */
const KEYS = { vibration: 'prefs.vibration' } as const;

export const PreferencesRepository = {
  getVibration(): boolean {
    return readJson<boolean>(KEYS.vibration, true);
  },

  setVibration(enabled: boolean): void {
    writeJson(KEYS.vibration, enabled);
  },
};
