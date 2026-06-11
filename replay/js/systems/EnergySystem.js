import { GameState } from '../engine/GameState.js';
import { EventBus } from '../engine/EventBus.js';

export const EnergySystem = {
  spend(amount) {
    const state = GameState.get();
    if (state.player.energy < amount) return false;

    GameState.update(s => { s.player.energy = Math.max(0, s.player.energy - amount); });
    EventBus.emit('energy:changed', { energy: GameState.get().player.energy });

    if (GameState.get().player.energy === 0) {
      GameState.update(s => { s.player.burnoutCount++; });
      EventBus.emit('energy:depleted', {});
    }
    return true;
  },

  restore(amount) {
    GameState.update(s => {
      s.player.energy = Math.min(s.player.maxEnergy, s.player.energy + amount);
    });
    EventBus.emit('energy:changed', { energy: GameState.get().player.energy });
  },

  restoreFull() {
    this.restore(GameState.get().player.maxEnergy);
  },

  canAfford(amount) {
    return GameState.get().player.energy >= amount;
  },

  applyOfflineRegen() {
    const lastSaved = GameState.get().meta.energyLastSaved;
    if (!lastSaved) return;
    const ticks = Math.floor((Date.now() - lastSaved) / 600_000);
    if (ticks > 0) this.restore(ticks);
  },
};
