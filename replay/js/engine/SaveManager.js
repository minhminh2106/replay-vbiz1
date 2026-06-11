import { GameState } from './GameState.js';

const KEY_SAVE    = 'replay-save';
const KEY_PENDING = 'replay-pending';

export const SaveManager = {
  save() {
    GameState.update(s => { s.meta.energyLastSaved = Date.now(); });
    const json = JSON.stringify(GameState.get());
    try {
      localStorage.setItem(KEY_PENDING, json);
      localStorage.setItem(KEY_SAVE, json);
      localStorage.removeItem(KEY_PENDING);
    } catch (e) {
      console.warn('Save failed', e);
    }
  },

  load() {
    const raw = localStorage.getItem(KEY_SAVE) ?? localStorage.getItem(KEY_PENDING);
    if (!raw) return false;
    try {
      const data = JSON.parse(raw);
      GameState.update(state => Object.assign(state, data));
      return true;
    } catch (e) {
      console.warn('Save corrupt, starting fresh', e);
      return false;
    }
  },

  hasSave() {
    return !!(localStorage.getItem(KEY_SAVE) || localStorage.getItem(KEY_PENDING));
  },

  clear() {
    localStorage.removeItem(KEY_SAVE);
    localStorage.removeItem(KEY_PENDING);
  },
};
