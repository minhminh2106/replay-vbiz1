import { EventBus } from './EventBus.js';
import { GameState } from './GameState.js';
import { EVENTS } from '../data/events.js';

const TRIGGER_CHANCE = 0.15;

export const RandomEvents = {
  init() {
    EventBus.on('task:completed', () => {
      if (Math.random() < TRIGGER_CHANCE) {
        const pool = EVENTS.filter(e => this._isEligible(e));
        if (pool.length) {
          const event = pool[Math.floor(Math.random() * pool.length)];
          EventBus.emit('random-event:triggered', event);
        }
      }
    });
  },

  _isEligible(event) {
    const state = GameState.get();
    if (event.requiresLevel && state.player.globalLevel < event.requiresLevel) return false;
    return true;
  },
};
