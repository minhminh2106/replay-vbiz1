import { ScreenRouter } from '../engine/ScreenRouter.js';
import { GameState } from '../engine/GameState.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { SaveManager } from '../engine/SaveManager.js';
import { SKILLS } from '../data/skills.js';

const RIASEC_LABELS = {
  R: { label: 'Realistic',      emoji: '🔧', desc: 'Practical, hands-on, mechanical' },
  I: { label: 'Investigative',  emoji: '🔬', desc: 'Analytical, intellectual, curious' },
  A: { label: 'Artistic',       emoji: '🎨', desc: 'Creative, expressive, imaginative' },
  S: { label: 'Social',         emoji: '🤝', desc: 'Helpful, empathetic, people-focused' },
  E: { label: 'Enterprising',   emoji: '🚀', desc: 'Persuasive, ambitious, leadership-driven' },
  C: { label: 'Conventional',   emoji: '📋', desc: 'Organised, structured, detail-oriented' },
};

export const DNAProfileScreen = {
  _chart: null,

  onEnter() {
    const state = GameState.get();
    const { riasecScores, hollandCode, recommendedCareers } = state.assessment;
    this._render(riasecScores, hollandCode, recommendedCareers);
  },

  _render(riasecScores, hollandCode, careers) {
    const el = document.getElementById('screen-dna-profile');
    const maxScore = Math.max(...Object.values(riasecScores), 1);

    el.innerHTML = `
      <div class="screen-inner">
        <div class="text-center mb-6" style="padding-top:var(--sp-6)">
          <div style="font-size:3rem;margin-bottom:var(--sp-3)">🧬</div>
          <h1 style="font-size:var(--text-3xl);margin-bottom:var(--sp-2)">Your Career DNA</h1>
          <p class="text-muted">Based on your responses, here's your unique career personality profile.</p>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--sp-6);margin-bottom:var(--sp-8)">
          <!-- Holland Code -->
          <div class="card card-lg text-center">
            <h3 class="text-muted text-sm" style="text-transform:uppercase;letter-spacing:0.08em;margin-bottom:var(--sp-3)">Holland Code</h3>
            <div style="font-size:var(--text-4xl);font-weight:700;font-family:var(--font-heading);color:var(--color-primary);letter-spacing:0.1em;margin-bottom:var(--sp-3)">${hollandCode}</div>
            <div class="flex gap-2" style="justify-content:center;flex-wrap:wrap">
              ${hollandCode.split('').map(l => `
                <span class="badge badge-easy" style="background:rgba(59,130,246,0.15);color:var(--color-primary)">
                  ${RIASEC_LABELS[l]?.emoji} ${RIASEC_LABELS[l]?.label}
                </span>
              `).join('')}
            </div>
          </div>

          <!-- Score breakdown -->
          <div class="card card-lg">
            <h3 class="text-muted text-sm" style="text-transform:uppercase;letter-spacing:0.08em;margin-bottom:var(--sp-4)">Score Breakdown</h3>
            ${Object.entries(riasecScores)
              .sort(([,a],[,b]) => b - a)
              .map(([dim, score]) => `
                <div style="margin-bottom:var(--sp-3)">
                  <div class="flex justify-between text-sm mb-1">
                    <span>${RIASEC_LABELS[dim].emoji} ${RIASEC_LABELS[dim].label}</span>
                    <span class="text-muted">${score}</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${Math.round((score/maxScore)*100)}%"></div>
                  </div>
                </div>
              `).join('')}
          </div>
        </div>

        <!-- Career recommendations -->
        <div class="mb-8">
          <h2 class="section-title">Your Top Career Matches</h2>
          <div class="career-rec-cards">
            ${careers.map((career, i) => `
              <div class="career-rec-card ${i === 0 ? 'top-pick' : ''}">
                <div class="career-rec-rank">${i === 0 ? '⭐ Best Match' : `#${i+1} Match`}</div>
                <div style="font-size:2rem;margin-bottom:var(--sp-2)">${career.icon}</div>
                <div class="career-rec-title">${career.title}</div>
                <div class="career-rec-match">${career.matchScore}% match</div>
                <div class="match-bar">
                  <div class="match-bar-fill" style="width:${career.matchScore}%"></div>
                </div>
                <div class="career-rec-tags">
                  ${career.keySkills.slice(0,2).map(s => `
                    <span class="skill-chip">${s}</span>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="text-center" style="padding-bottom:var(--sp-8)">
          <p class="text-muted mb-6">Ready to experience these careers first-hand? First, create your character — then step into Career City.</p>
          <button id="btn-enter-city" class="btn btn-primary btn-lg">Create Your Character →</button>
        </div>
      </div>
    `;

    document.getElementById('btn-enter-city').addEventListener('click', () => {
      ProgressionSystem.unlockCompanies();
      SaveManager.save();
      ScreenRouter.go('customise', { from: 'city' });
    });
  },
};
