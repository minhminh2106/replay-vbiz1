import { EventBus } from './EventBus.js';

const screens = {};
const hud = document.getElementById('hud');

const HUD_SCREENS = new Set(['city', 'company-interior', 'customise', 'task', 'scoring', 'passport', 'future-vision']);

export const ScreenRouter = {
  register(id, screenObj) {
    screens[id] = screenObj;
  },

  go(id, params = {}) {
    const prev = this._current;
    if (prev && screens[prev]) {
      const el = document.getElementById(`screen-${prev}`);
      if (el) el.classList.remove('active');
      screens[prev].onLeave?.();
    }

    this._current = id;
    const el = document.getElementById(`screen-${id}`);
    if (el) {
      el.classList.add('active');
      el.scrollTop = 0;
    }

    if (HUD_SCREENS.has(id)) {
      hud?.classList.add('visible');
    } else {
      hud?.classList.remove('visible');
    }

    screens[id]?.onEnter?.(params);
    EventBus.emit('screen:changed', { id, params, prev });
  },

  current() {
    return this._current;
  },
};
