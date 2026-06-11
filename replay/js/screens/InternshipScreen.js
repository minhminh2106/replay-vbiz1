import { ScreenRouter } from '../engine/ScreenRouter.js';
import { GameState } from '../engine/GameState.js';
import { COMPANIES } from '../data/companies.js';
import { TASKS } from '../data/tasks.js';
import { SKILLS } from '../data/skills.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { SaveManager } from '../engine/SaveManager.js';
import { showToast } from '../engine/Toast.js';

export const InternshipScreen = {
  _companyId: null,

  onEnter({ companyId }) {
    this._companyId = companyId;
    this._render();
  },

  _render() {
    const company = COMPANIES.find(c => c.id === this._companyId);
    if (!company) { ScreenRouter.go('city'); return; }

    const state = GameState.get();
    const cs = state.companies[this._companyId];
    const currentLevel = cs?.currentLevel ?? 1;
    const levelDef = company.levels[currentLevel];
    const totalLevels = Object.keys(company.levels).length;

    const levelTasks = TASKS.filter(t =>
      t.companyId === this._companyId && t.level === currentLevel
    );

    const el = document.getElementById('screen-internship');
    el.innerHTML = `
      <div class="screen-inner">
        <div class="internship-header">
          <div class="internship-company-icon ${company.industry}">${company.icon}</div>
          <div>
            <h1 class="internship-title">${company.name}</h1>
            <div class="internship-subtitle">${company.managerName} · ${company.managerTitle}</div>
          </div>
          <button id="btn-back-lobby" class="btn btn-ghost btn-sm" style="margin-left:auto">
            ← Leave
          </button>
        </div>

        <!-- Level tabs -->
        <div class="level-tabs">
          ${Object.entries(company.levels).map(([num, lvl]) => {
            const n = parseInt(num);
            const done = cs?.levelsCompleted?.includes(n);
            const isCurrent = n === currentLevel;
            const isLocked = n > currentLevel;
            return `
              <button class="level-tab ${isCurrent ? 'active' : ''} ${done ? 'completed' : ''}"
                ${isLocked ? 'disabled' : ''}
                data-level="${n}">
                ${done ? '✅' : `L${n}`} ${lvl.label}
              </button>
            `;
          }).join('')}
        </div>

        <!-- Stats row -->
        <div class="flex gap-4 mb-6" style="flex-wrap:wrap">
          <div class="card card-sm flex-1" style="min-width:120px">
            <div class="text-xs text-muted mb-1">Energy</div>
            <div class="progress-track">
              <div class="progress-fill energy" id="internship-energy-bar"
                style="width:${state.player.energy}%"></div>
            </div>
            <div class="text-xs text-muted mt-1" id="internship-energy-val">
              ${state.player.energy} / ${state.player.maxEnergy}
            </div>
          </div>
          <div class="card card-sm flex-1" style="min-width:120px">
            <div class="text-xs text-muted mb-1">Reputation</div>
            <div class="progress-track">
              <div class="progress-fill rep" id="internship-rep-bar"
                style="width:${cs?.reputation ?? 50}%"></div>
            </div>
            <div class="text-xs text-muted mt-1" id="internship-rep-val">
              ${cs?.reputation ?? 50} / 100
            </div>
          </div>
          <div class="card card-sm" style="min-width:120px">
            <div class="text-xs text-muted mb-1">Tasks Required</div>
            <div style="font-weight:700;font-size:var(--text-lg)">
              ${cs?.tasksCompleted?.filter(id => id.startsWith(`${this._companyId}-l${currentLevel}`)).length ?? 0}
              / ${levelDef.tasksRequired}
            </div>
          </div>
          ${levelDef.reputationRequired > 0 ? `
            <div class="card card-sm" style="min-width:120px">
              <div class="text-xs text-muted mb-1">Rep Required</div>
              <div style="font-weight:700;font-size:var(--text-lg)">${levelDef.reputationRequired}</div>
            </div>
          ` : ''}
        </div>

        <!-- Task list -->
        <h2 class="section-title">Level ${currentLevel}: ${levelDef.label}</h2>
        <div class="task-list">
          ${levelTasks.map((task, i) => {
            const isDone = cs?.tasksCompleted?.includes(task.id);
            return `
              <div class="task-row ${isDone ? 'completed' : ''}"
                data-task-id="${task.id}">
                <div class="task-row-icon">${this._taskTypeIcon(task.type)}</div>
                <div class="task-row-info">
                  <div class="task-row-title">${task.title}</div>
                  <div class="task-row-meta">
                    <span>⚡ ${task.energyCost} energy</span>
                    <span>${this._taskTypeLabel(task.type)}</span>
                  </div>
                </div>
                <div class="task-row-grade">
                  ${isDone ? '<span class="badge badge-gold">Done ✓</span>' : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        ${this._canAdvance(cs, currentLevel, levelDef) ? `
          <div class="card mt-6" style="border-color:var(--color-success);background:rgba(34,197,94,0.08)">
            <div class="flex items-center gap-4">
              <span style="font-size:2rem">🎉</span>
              <div style="flex:1">
                <div style="font-weight:700;margin-bottom:var(--sp-1)">Level ${currentLevel} Complete!</div>
                <div class="text-muted text-sm">You've met all requirements. Ready to advance?</div>
              </div>
              <button id="btn-advance-level" class="btn btn-success">
                ${currentLevel >= totalLevels ? 'Claim Certificate 🏆' : 'Next Level →'}
              </button>
            </div>
          </div>
        ` : ''}
      </div>
    `;

    document.getElementById('btn-back-lobby')?.addEventListener('click', () => {
      ScreenRouter.go('company-lobby', { companyId: this._companyId });
    });

    el.querySelectorAll('.task-row:not(.completed)').forEach(row => {
      row.addEventListener('click', () => {
        ScreenRouter.go('task', { taskId: row.dataset.taskId, companyId: this._companyId });
      });
    });

    document.getElementById('btn-advance-level')?.addEventListener('click', () => {
      this._advanceLevel(currentLevel, Object.keys(company.levels).length);
    });
  },

  _canAdvance(cs, level, levelDef) {
    if (!cs) return false;
    const doneTasks = cs.tasksCompleted?.filter(id =>
      id.startsWith(`${this._companyId}-l${level}`)
    ).length ?? 0;
    return doneTasks >= levelDef.tasksRequired && cs.reputation >= levelDef.reputationRequired;
  },

  _advanceLevel(currentLevel, totalLevels) {
    ProgressionSystem.advanceLevel(this._companyId);
    SaveManager.save();

    const cs = GameState.getCompany(this._companyId);
    if (cs.status === 'completed') {
      ScreenRouter.go('city');
      showToast('🏆 Internship complete! Certificate earned!', 'success');
    } else {
      this._render();
      showToast(`Level ${currentLevel} complete! Moving to Level ${currentLevel + 1}`, 'success');
    }
  },

  _taskTypeIcon(type) {
    const icons = { multiChoice: '❓', slider: '🎚️', prioritization: '📝', writtenResponse: '✍️', timedQuiz: '⏱️' };
    return icons[type] ?? '📌';
  },

  _taskTypeLabel(type) {
    const labels = { multiChoice: 'Multiple Choice', slider: 'Slider', prioritization: 'Prioritisation', writtenResponse: 'Written Response', timedQuiz: 'Timed Quiz' };
    return labels[type] ?? type;
  },
};
