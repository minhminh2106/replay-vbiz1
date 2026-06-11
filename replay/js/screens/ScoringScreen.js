import { ScreenRouter } from '../engine/ScreenRouter.js';
import { GameState } from '../engine/GameState.js';
import { SKILLS } from '../data/skills.js';

export const ScoringScreen = {
  _params: null,

  onEnter(params) {
    this._params = params;
    this._render();
  },

  _render() {
    const { score, grade, feedback, xpGained, repDelta, companyId, taskId } = this._params;
    const state = GameState.get();
    const cs = state.companies[companyId];

    const el = document.getElementById('screen-scoring');
    el.innerHTML = `
      <div class="screen-center">
        <div style="max-width:520px;width:100%">
          <div class="score-reveal">
            <div class="score-grade">${grade.emoji}</div>
            <div class="score-label ${grade.color}">${grade.label}</div>
            <div class="score-feedback">${feedback}</div>

            <!-- Score breakdown -->
            <div class="score-breakdown w-full">
              <div class="score-row">
                <span>Score</span>
                <span class="font-bold">${score} / 100</span>
              </div>
              <div class="score-row">
                <span>Reputation</span>
                <span style="color:${repDelta >= 0 ? 'var(--color-success)' : 'var(--color-danger)'}">
                  ${repDelta >= 0 ? '+' : ''}${repDelta}
                </span>
              </div>
              ${Object.entries(xpGained).map(([skillId, xp]) => `
                <div class="score-row">
                  <span>${SKILLS[skillId]?.icon ?? ''} ${SKILLS[skillId]?.label ?? skillId}</span>
                  <span class="score-xp-gained">+${xp} XP</span>
                </div>
              `).join('')}
              <div class="score-row">
                <span>Global XP</span>
                <span class="score-xp-gained">+${Math.round(score * 0.45)}</span>
              </div>
            </div>

            <!-- Current stats -->
            <div class="score-breakdown w-full">
              <div class="score-row">
                <span>Energy remaining</span>
                <span style="color:var(--color-energy)">⚡ ${state.player.energy} / ${state.player.maxEnergy}</span>
              </div>
              <div class="score-row">
                <span>Company reputation</span>
                <span style="color:var(--color-reputation)">🔷 ${cs?.reputation ?? '–'}</span>
              </div>
            </div>

            <div class="flex gap-3 w-full" style="justify-content:center;flex-wrap:wrap">
              <button id="btn-back-internship" class="btn btn-primary btn-lg">
                Return to Office →
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-back-internship').addEventListener('click', () => {
      ScreenRouter.go('company-interior', { companyId, fromTask: true });
    });
  },
};
