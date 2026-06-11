import { ScreenRouter } from '../engine/ScreenRouter.js';
import { SaveManager } from '../engine/SaveManager.js';
import { GameState } from '../engine/GameState.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { EnergySystem } from '../systems/EnergySystem.js';

export const BootScreen = {
  onEnter() {
    const hasSave = SaveManager.hasSave();
    const cont = document.getElementById('boot-continue');
    if (cont) cont.style.display = hasSave ? 'flex' : 'none';

    document.getElementById('btn-new-game')?.addEventListener('click', () => this.handleNewGame(), { once: true });
    document.getElementById('boot-continue')?.addEventListener('click', () => this.handleContinue(), { once: true });
  },

  onLeave() {},

  handleNewGame() {
    GameState.reset();
    SaveManager.clear();
    ScreenRouter.go('onboarding');
  },

  handleContinue() {
    const loaded = SaveManager.load();
    if (!loaded) {
      this.handleNewGame();
      return;
    }
    EnergySystem.applyOfflineRegen();
    ProgressionSystem.unlockCompanies();
    const state = GameState.get();
    if (!state.assessment.completed) {
      ScreenRouter.go('assessment');
    } else {
      ScreenRouter.go('city');
    }
  },
};
