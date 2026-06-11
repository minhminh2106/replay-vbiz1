import { ScreenRouter } from '../engine/ScreenRouter.js';
import { GameState } from '../engine/GameState.js';
import { TASKS } from '../data/tasks.js';
import { COMPANIES } from '../data/companies.js';
import { ScoringEngine, GRADES } from '../systems/ScoringEngine.js';
import { EnergySystem } from '../systems/EnergySystem.js';
import { ReputationSystem } from '../systems/ReputationSystem.js';
import { SkillSystem } from '../systems/SkillSystem.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { SaveManager } from '../engine/SaveManager.js';
import { showToast } from '../engine/Toast.js';

export const TaskScreen = {
  _task: null,
  _companyId: null,
  _answer: null,
  _priorityOrder: [],
  _timerInterval: null,
  _elapsed: 0,

  onEnter({ taskId, companyId }) {
    clearInterval(this._timerInterval);
    this._task = TASKS.find(t => t.id === taskId);
    this._companyId = companyId;
    this._answer = null;
    this._elapsed = 0;
    if (!this._task) { ScreenRouter.go('company-interior', { companyId }); return; }
    this._render();
  },

  onLeave() {
    clearInterval(this._timerInterval);
  },

  _render() {
    const task = this._task;
    const company = COMPANIES.find(c => c.id === this._companyId);
    const state = GameState.get();
    const canAfford = EnergySystem.canAfford(task.energyCost);

    const el = document.getElementById('screen-task');
    el.innerHTML = `
      <div class="task-screen-layout">
        <div class="task-screen-header">
          <button class="task-back-btn" id="task-back">←</button>
          <div class="task-title-area">
            <h2>${task.title}</h2>
            <div class="meta">
              <span>${company?.name ?? ''}</span>
              <span>Level ${task.level}</span>
              <span class="task-energy-cost">⚡ ${task.energyCost} energy</span>
            </div>
          </div>
        </div>

        <div class="task-body">
          ${task.npcLine ? `
            <div class="task-npc-row">
              <div class="task-npc-avatar">${company?.managerEmoji ?? '👤'}</div>
              <div class="speech-bubble">${task.npcLine}</div>
            </div>
          ` : ''}

          <p class="task-desc">${task.description}</p>

          <div id="task-work-area">
            ${this._renderTaskType(task)}
          </div>
        </div>

        <div class="task-footer">
          <div>
            ${!canAfford ? `<span class="text-sm" style="color:var(--color-danger)">⚡ Not enough energy!</span>` : ''}
          </div>
          <button id="btn-submit" class="btn btn-primary btn-lg" ${!canAfford ? 'disabled' : ''}>
            Submit Answer
          </button>
        </div>
      </div>
    `;

    document.getElementById('task-back').addEventListener('click', () => {
      ScreenRouter.go('company-interior', { companyId: this._companyId });
    });

    document.getElementById('btn-submit').addEventListener('click', () => this._submit());

    this._bindInteractions(task);
  },

  _renderTaskType(task) {
    switch (task.type) {
      case 'multiChoice':     return this._renderMultiChoice(task);
      case 'slider':          return this._renderSlider(task);
      case 'prioritization':  return this._renderPrioritization(task);
      case 'writtenResponse': return this._renderWritten(task);
      case 'timedQuiz':       return this._renderTimedQuiz(task);
      default:                return '<p>Unknown task type.</p>';
    }
  },

  _renderMultiChoice(task) {
    const letters = ['A','B','C','D'];
    return `<div class="mc-options">
      ${task.content.options.map((opt, i) => `
        <button class="mc-option" data-index="${i}">
          <span class="mc-option-letter">${letters[i]}</span>
          <span>${opt.text}</span>
        </button>
      `).join('')}
    </div>`;
  },

  _renderSlider(task) {
    const { min, max, label, unit } = task.content;
    const mid = Math.round((min + max) / 2);
    return `
      <div class="slider-task-wrap">
        <div class="slider-value-display" id="slider-display">${mid}<span> ${unit}</span></div>
        <div class="slider-labels">
          <span>${min}${unit}</span>
          <span>${max}${unit}</span>
        </div>
        <input type="range" class="slider" id="task-slider"
          min="${min}" max="${max}" value="${mid}" step="1">
        <div class="text-center text-sm text-muted mt-3">${label}</div>
        ${task.content.hint ? `<div class="mc-feedback mt-4" style="border-left-color:var(--color-reputation)">💡 ${task.content.hint}</div>` : ''}
      </div>
    `;
  },

  _renderPrioritization(task) {
    this._priorityOrder = task.content.items.map(i => i.id);
    return `
      <div class="priority-list" id="priority-list">
        ${task.content.items.map((item, i) => `
          <div class="priority-item" data-id="${item.id}">
            <div class="priority-item-rank">${i+1}</div>
            <div class="priority-item-text">${item.text}</div>
            <div class="priority-controls">
              <button class="priority-btn" data-action="up" data-id="${item.id}">▲</button>
              <button class="priority-btn" data-action="down" data-id="${item.id}">▼</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  },

  _renderWritten(task) {
    return `
      <div class="written-task-wrap">
        <textarea class="written-textarea" id="written-answer"
          placeholder="${task.content.placeholder}" rows="6"></textarea>
        <div class="mt-4">
          <div class="rubric-title">Self-Assessment Rubric</div>
          <p class="text-xs text-muted mb-3">Tick each criterion your response meets:</p>
          <div class="rubric-checks">
            ${task.content.rubricItems.map(item => `
              <label class="rubric-check">
                <input type="checkbox" id="rubric-${item.id}" data-rubric-id="${item.id}">
                <span>${item.text}</span>
              </label>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  _renderTimedQuiz(task) {
    return `
      <div>
        <div class="timed-quiz-timer" id="quiz-timer">${task.timeLimit}</div>
        ${this._renderMultiChoice(task)}
      </div>
    `;
  },

  _bindInteractions(task) {
    const area = document.getElementById('task-work-area');
    if (!area) return;

    if (task.type === 'multiChoice' || task.type === 'timedQuiz') {
      area.querySelectorAll('.mc-option').forEach(btn => {
        btn.addEventListener('click', () => {
          area.querySelectorAll('.mc-option').forEach(b => b.classList.remove('selected'));
          btn.classList.add('selected');
          this._answer = parseInt(btn.dataset.index);
        });
      });

      if (task.type === 'timedQuiz') {
        this._startTimer(task.timeLimit);
      }
    }

    if (task.type === 'slider') {
      const slider = document.getElementById('task-slider');
      const display = document.getElementById('slider-display');
      this._answer = parseInt(slider.value);
      slider?.addEventListener('input', () => {
        this._answer = parseInt(slider.value);
        display.innerHTML = `${slider.value}<span> ${task.content.unit}</span>`;
      });
    }

    if (task.type === 'prioritization') {
      area.querySelectorAll('.priority-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.id;
          const action = btn.dataset.action;
          const idx = this._priorityOrder.indexOf(id);
          if (action === 'up' && idx > 0) {
            [this._priorityOrder[idx], this._priorityOrder[idx-1]] = [this._priorityOrder[idx-1], this._priorityOrder[idx]];
          } else if (action === 'down' && idx < this._priorityOrder.length - 1) {
            [this._priorityOrder[idx], this._priorityOrder[idx+1]] = [this._priorityOrder[idx+1], this._priorityOrder[idx]];
          }
          this._refreshPriorityList(task);
        });
      });
    }
  },

  _refreshPriorityList(task) {
    const list = document.getElementById('priority-list');
    if (!list) return;
    list.innerHTML = this._priorityOrder.map((id, i) => {
      const item = task.content.items.find(it => it.id === id);
      return `
        <div class="priority-item" data-id="${id}">
          <div class="priority-item-rank">${i+1}</div>
          <div class="priority-item-text">${item.text}</div>
          <div class="priority-controls">
            <button class="priority-btn" data-action="up" data-id="${id}">▲</button>
            <button class="priority-btn" data-action="down" data-id="${id}">▼</button>
          </div>
        </div>
      `;
    }).join('');
    list.querySelectorAll('.priority-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const action = btn.dataset.action;
        const idx = this._priorityOrder.indexOf(id);
        if (action === 'up' && idx > 0) {
          [this._priorityOrder[idx], this._priorityOrder[idx-1]] = [this._priorityOrder[idx-1], this._priorityOrder[idx]];
        } else if (action === 'down' && idx < this._priorityOrder.length - 1) {
          [this._priorityOrder[idx], this._priorityOrder[idx+1]] = [this._priorityOrder[idx+1], this._priorityOrder[idx]];
        }
        this._refreshPriorityList(task);
      });
    });
  },

  _startTimer(seconds) {
    let remaining = seconds;
    const el = document.getElementById('quiz-timer');
    this._timerInterval = setInterval(() => {
      remaining--;
      this._elapsed++;
      if (el) {
        el.textContent = remaining;
        if (remaining <= 5) el.classList.add('warning');
      }
      if (remaining <= 0) {
        clearInterval(this._timerInterval);
        this._submit();
      }
    }, 1000);
  },

  _submit() {
    clearInterval(this._timerInterval);
    const task = this._task;
    let score = 0;
    let feedback = '';

    switch (task.type) {
      case 'multiChoice':
      case 'timedQuiz': {
        if (this._answer === null) {
          showToast('Please select an answer first.', 'warning');
          return;
        }
        score = task.type === 'timedQuiz'
          ? ScoringEngine.scoreTimedQuiz(task, [this._answer], this._elapsed)
          : ScoringEngine.scoreMultiChoice(task, this._answer);
        feedback = task.content.options[this._answer]?.feedback ?? '';
        break;
      }
      case 'slider': {
        if (this._answer === null) {
          const slider = document.getElementById('task-slider');
          this._answer = parseInt(slider?.value ?? task.content.min);
        }
        score = ScoringEngine.scoreSlider(task, this._answer);
        feedback = task.content.hint ?? '';
        break;
      }
      case 'prioritization': {
        score = ScoringEngine.scorePrioritization(task, this._priorityOrder);
        feedback = task.content.feedback ?? '';
        break;
      }
      case 'writtenResponse': {
        const rubricItems = document.querySelectorAll('[data-rubric-id]');
        let checkedCount = 0;
        rubricItems.forEach(cb => { if (cb.checked) checkedCount++; });
        score = ScoringEngine.scoreWrittenResponse(task, checkedCount);
        feedback = `You met ${checkedCount} of ${task.content.rubricItems.length} rubric criteria.`;
        break;
      }
    }

    const grade = ScoringEngine.grade(score);
    EnergySystem.spend(task.energyCost);

    const repDelta = ScoringEngine.repDeltaForScore(score, task.reputationBase ?? 10);
    ReputationSystem.change(this._companyId, repDelta);

    const xpGained = {};
    Object.entries(task.skillsAwarded ?? {}).forEach(([skillId, { xp }]) => {
      const gained = ScoringEngine.xpForScore(score, xp);
      SkillSystem.addXP(skillId, gained);
      xpGained[skillId] = gained;
    });
    SkillSystem.addGlobalXP(ScoringEngine.xpForScore(score, 30));

    ProgressionSystem.completeTask(this._companyId, task.id);
    SaveManager.save();

    ScreenRouter.go('scoring', {
      taskId: task.id,
      companyId: this._companyId,
      score,
      grade,
      feedback,
      xpGained,
      repDelta,
    });
  },
};
