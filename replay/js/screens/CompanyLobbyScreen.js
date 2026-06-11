import { ScreenRouter } from '../engine/ScreenRouter.js';
import { GameState } from '../engine/GameState.js';
import { COMPANIES } from '../data/companies.js';
import { SKILLS } from '../data/skills.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { SaveManager } from '../engine/SaveManager.js';

export const CompanyLobbyScreen = {
  _companyId: null,

  onEnter({ companyId }) {
    this._companyId = companyId;
    this._render();
  },

  _render() {
    const company = COMPANIES.find(c => c.id === this._companyId);
    if (!company) { ScreenRouter.go('city'); return; }

    const state = GameState.get();
    const cs = state.companies[this._companyId] ?? { status: 'available', reputation: 50 };
    const isActive    = cs.status === 'active';
    const isCompleted = cs.status === 'completed';

    const el = document.getElementById('screen-company-lobby');
    el.innerHTML = `
      <div class="screen-inner" style="padding-top:var(--sp-8)">
        <button id="btn-back-city" class="btn btn-ghost btn-sm mb-6">← Back to City</button>

        <div class="lobby-header">
          <div class="lobby-icon ${company.industry}">${company.icon}</div>
          <div class="lobby-meta">
            <h1>${company.name}</h1>
            <div class="lobby-badges">
              <span class="badge badge-${company.tier}">${company.tier.toUpperCase()}</span>
              <span class="badge badge-${company.industry}">${company.industry}</span>
            </div>
            <p class="text-muted text-sm">${company.tagline}</p>
          </div>
        </div>

        <p class="lobby-description">${company.description}</p>

        <!-- Manager intro -->
        <div class="manager-intro mb-6">
          <div class="manager-info">
            <div class="manager-avatar">${company.managerEmoji}</div>
            <div>
              <div class="manager-name">${company.managerName}</div>
              <div class="manager-title">${company.managerTitle}</div>
            </div>
          </div>
          <div class="speech-bubble">
            ${this._getManagerQuote(company, cs.status)}
          </div>
        </div>

        <!-- Levels overview -->
        <div class="card mb-6">
          <h3 style="margin-bottom:var(--sp-4)">Internship Structure</h3>
          <div class="flex gap-4" style="flex-wrap:wrap">
            ${Object.entries(company.levels).map(([num, level]) => {
              const done = cs.levelsCompleted?.includes(parseInt(num));
              return `
                <div class="card card-sm flex-1" style="min-width:120px;border-color:${done ? 'var(--color-success)' : 'var(--color-border)'}">
                  <div style="font-weight:700;margin-bottom:var(--sp-1)">Level ${num}</div>
                  <div class="text-muted text-xs">${level.label}</div>
                  <div class="text-xs mt-2" style="color:${done ? 'var(--color-success)' : 'var(--color-text-muted)'}">
                    ${done ? '✅ Completed' : `${level.tasksRequired} tasks`}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Skills you'll earn -->
        <div class="lobby-requirements mb-6">
          <h3>Skills You'll Develop</h3>
          <div class="lobby-skills-grid mt-4">
            ${company.rewardSkills.map(s => `
              <span class="skill-chip" style="padding:var(--sp-2) var(--sp-3);font-size:var(--text-sm)">
                ${SKILLS[s]?.icon ?? ''} ${SKILLS[s]?.label ?? s}
              </span>
            `).join('')}
          </div>
        </div>

        <div class="lobby-actions">
          ${isCompleted ? `
            <div class="flex items-center gap-3">
              <span style="font-size:1.5rem">🏆</span>
              <div>
                <div style="font-weight:700">Internship Complete!</div>
                <div class="text-muted text-sm">You've earned this company's certificate.</div>
              </div>
            </div>
          ` : `
            <button id="btn-start-internship" class="btn btn-primary btn-lg">
              ${isActive ? '▶ Continue Internship' : '🎯 Start Internship'}
            </button>
          `}
        </div>
      </div>
    `;

    document.getElementById('btn-back-city').addEventListener('click', () => ScreenRouter.go('city'));

    document.getElementById('btn-start-internship')?.addEventListener('click', () => {
      GameState.update(s => {
        if (!s.companies[this._companyId]) {
          GameState.initCompany(this._companyId);
        }
        s.companies[this._companyId].status = 'active';
      });
      ProgressionSystem.unlockCompanies();
      SaveManager.save();
      ScreenRouter.go('internship', { companyId: this._companyId });
    });
  },

  _getManagerQuote(company, status) {
    if (status === 'completed') {
      return `"It was a pleasure having you. You grew enormously during this internship."`;
    }
    if (status === 'active') {
      return `"Welcome back! Pick up where you left off — we need you on the team."`;
    }
    return `"Hi! I'm ${company.managerName}. We're looking for interns who are eager to learn and not afraid of hard work. Ready to give it your best shot?"`;
  },
};
