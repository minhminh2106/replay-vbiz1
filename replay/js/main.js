import { EventBus } from './engine/EventBus.js';
import { ScreenRouter } from './engine/ScreenRouter.js';
import { GameState } from './engine/GameState.js';
import { SaveManager } from './engine/SaveManager.js';
import { RandomEvents } from './engine/RandomEvents.js';
import { showToast } from './engine/Toast.js';
export { showToast };

import { SkillSystem } from './systems/SkillSystem.js';
import { EnergySystem } from './systems/EnergySystem.js';
import { ReputationSystem } from './systems/ReputationSystem.js';
import { ProgressionSystem } from './systems/ProgressionSystem.js';

import { BootScreen } from './screens/BootScreen.js';
import { OnboardingScreen } from './screens/OnboardingScreen.js';
import { AssessmentScreen } from './screens/AssessmentScreen.js';
import { DNAProfileScreen } from './screens/DNAProfileScreen.js';
import { CityScreen } from './screens/CityScreen.js';
import { CompanyInteriorScreen } from './screens/CompanyInteriorScreen.js';
import { CharacterCustomizationScreen } from './screens/CharacterCustomizationScreen.js';
import { TaskScreen } from './screens/TaskScreen.js';
import { ScoringScreen } from './screens/ScoringScreen.js';
import { PassportScreen } from './screens/PassportScreen.js';
import { FutureVisionScreen } from './screens/FutureVisionScreen.js';

// ── HUD updater ───────────────────────────────────────────────────────────
function updateHUD() {
  const state = GameState.get();
  const energyPct = (state.player.energy / state.player.maxEnergy) * 100;

  const energyBar = document.getElementById('hud-energy-bar');
  const energyVal = document.getElementById('hud-energy-val');
  if (energyBar) {
    energyBar.style.width = energyPct + '%';
    energyBar.classList.toggle('low', energyPct < 25);
  }
  if (energyVal) energyVal.textContent = state.player.energy;

  const levelEl = document.getElementById('hud-level');
  if (levelEl) levelEl.textContent = `Level ${state.player.globalLevel}`;
}

// ── Random event modal ────────────────────────────────────────────────────
function showEventModal(event) {
  const backdrop = document.getElementById('event-modal-backdrop');
  const modal = document.getElementById('event-modal');
  if (!backdrop || !modal) return;

  modal.innerHTML = `
    <div class="flex items-center gap-3 mb-4">
      <span style="font-size:2rem">${event.type === 'positive' ? '⚡' : '⚠️'}</span>
      <div>
        <h2 style="font-size:var(--text-xl)">${event.title}</h2>
        <span class="badge ${event.type === 'positive' ? 'badge-easy' : 'badge-hard'}">${event.type}</span>
      </div>
    </div>
    <p style="color:var(--color-text-muted);margin-bottom:var(--sp-6)">${event.description}</p>
    <div class="modal-actions" style="flex-direction:column;gap:var(--sp-3)">
      ${event.choices.map((choice, i) => `
        <button class="btn btn-secondary w-full event-choice-btn" data-index="${i}"
          style="text-align:left;justify-content:flex-start">
          ${choice.label}
        </button>
      `).join('')}
    </div>
  `;

  backdrop.classList.remove('hidden');

  modal.querySelectorAll('.event-choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const choice = event.choices[parseInt(btn.dataset.index)];
      applyEventEffect(choice.effect);
      backdrop.classList.add('hidden');
      showToast(choice.feedback);
      SaveManager.save();
    });
  });
}

function applyEventEffect(effect) {
  if (effect.energy > 0) EnergySystem.restore(effect.energy);
  if (effect.energy < 0) EnergySystem.spend(Math.abs(effect.energy));
  if (effect.reputation) {
    const state = GameState.get();
    const activeCompany = Object.entries(state.companies)
      .find(([, c]) => c.status === 'active')?.[0];
    if (activeCompany) ReputationSystem.change(activeCompany, effect.reputation);
  }
  if (effect.skillXP) {
    Object.entries(effect.skillXP).forEach(([skillId, xp]) => {
      SkillSystem.addXP(skillId, xp);
    });
  }
}

// ── Register screens ──────────────────────────────────────────────────────
function init() {
  ScreenRouter.register('boot',           BootScreen);
  ScreenRouter.register('onboarding',     OnboardingScreen);
  ScreenRouter.register('assessment',     AssessmentScreen);
  ScreenRouter.register('dna-profile',    DNAProfileScreen);
  ScreenRouter.register('city',             CityScreen);
  ScreenRouter.register('company-interior', CompanyInteriorScreen);
  ScreenRouter.register('customise',        CharacterCustomizationScreen);
  ScreenRouter.register('task',             TaskScreen);
  ScreenRouter.register('scoring',        ScoringScreen);
  ScreenRouter.register('passport',       PassportScreen);
  ScreenRouter.register('future-vision',  FutureVisionScreen);

  // Listen for state changes to keep HUD in sync
  EventBus.on('state:changed', updateHUD);
  EventBus.on('energy:changed', updateHUD);
  EventBus.on('skill:levelup', ({ skillId, level }) => {
    showToast(`🎉 ${skillId} reached Level ${level}!`, 'success');
  });
  EventBus.on('player:levelup', ({ level }) => {
    showToast(`⬆️ You reached Level ${level}!`, 'success');
  });
  EventBus.on('company:completed', () => {
    showToast('🏆 Internship certificate earned!', 'success');
  });
  EventBus.on('badge:earned', ({ industry }) => {
    showToast(`🌟 Industry Expert badge earned: ${industry}!`, 'success');
  });
  EventBus.on('random-event:triggered', event => {
    showEventModal(event);
  });

  RandomEvents.init();
  setInterval(() => EnergySystem.restore(1), 600_000);
  ScreenRouter.go('boot');
  updateHUD();
}

document.addEventListener('DOMContentLoaded', init);
