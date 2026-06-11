import { ScreenRouter } from '../engine/ScreenRouter.js';
import { AssessmentEngine } from '../systems/AssessmentEngine.js';
import { RIASEC_QUESTIONS, LIKERT_OPTIONS } from '../data/questions.js';
import { SaveManager } from '../engine/SaveManager.js';

export const AssessmentScreen = {
  _answers: {},
  _currentIndex: 0,
  _questions: [],

  onEnter() {
    this._answers = {};
    this._currentIndex = 0;
    this._questions = [...RIASEC_QUESTIONS];
    this._render();
  },

  _render() {
    const el = document.getElementById('screen-assessment');
    const total = this._questions.length;
    const pct = Math.round((this._currentIndex / total) * 100);

    el.innerHTML = `
      <div class="screen-inner narrow" style="display:flex;flex-direction:column;min-height:100%">
        <div style="margin-bottom:var(--sp-8)">
          <div class="flex items-center justify-between mb-4">
            <h2 style="font-size:var(--text-xl);font-family:var(--font-heading)">Career Assessment</h2>
            <span class="text-muted text-sm">${this._currentIndex + 1} / ${total}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
        </div>

        <div id="q-area" style="flex:1"></div>

        <div class="flex gap-3 mt-6" style="justify-content:flex-end;padding-bottom:var(--sp-8)">
          ${this._currentIndex > 0 ? `<button id="btn-back" class="btn btn-secondary">← Back</button>` : ''}
          <button id="btn-next" class="btn btn-primary" disabled>
            ${this._currentIndex === total - 1 ? 'See My Results →' : 'Next →'}
          </button>
        </div>
      </div>
    `;

    this._renderQuestion();

    el.querySelector('#btn-next')?.addEventListener('click', () => this._next());
    el.querySelector('#btn-back')?.addEventListener('click', () => this._prev());
  },

  _renderQuestion() {
    const q = this._questions[this._currentIndex];
    const saved = this._answers[q.id];
    const area = document.getElementById('q-area');

    area.innerHTML = `
      <div class="card card-lg" style="margin-bottom:var(--sp-4)">
        <p style="font-size:var(--text-lg);line-height:1.6;margin-bottom:var(--sp-6)">${q.text}</p>
        <div class="flex gap-2" style="flex-wrap:wrap">
          ${LIKERT_OPTIONS.map(opt => `
            <button class="likert-btn ${saved === opt.value ? 'active' : ''}"
              data-value="${opt.value}"
              style="flex:1;min-width:80px;padding:var(--sp-3);
                     background:var(--color-bg-card);border:2px solid ${saved === opt.value ? 'var(--color-primary)' : 'var(--color-border)'};
                     border-radius:var(--radius-lg);cursor:pointer;font-size:var(--text-xs);
                     font-weight:600;font-family:inherit;color:var(--color-text);
                     transition:all var(--transition)">
              <div style="font-size:1.4rem;margin-bottom:var(--sp-1)">${['😕','😐','🤔','😊','🤩'][opt.value-1]}</div>
              ${opt.label}
            </button>
          `).join('')}
        </div>
      </div>
    `;

    area.querySelectorAll('.likert-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = parseInt(btn.dataset.value);
        this._answers[q.id] = val;
        area.querySelectorAll('.likert-btn').forEach(b => {
          b.style.borderColor = 'var(--color-border)';
          b.style.background = 'var(--color-bg-card)';
        });
        btn.style.borderColor = 'var(--color-primary)';
        btn.style.background = 'var(--color-primary-dim)';
        document.getElementById('btn-next').disabled = false;
      });
    });
  },

  _next() {
    const q = this._questions[this._currentIndex];
    if (!this._answers[q.id]) return;

    if (this._currentIndex === this._questions.length - 1) {
      this._finalise();
    } else {
      this._currentIndex++;
      this._render();
    }
  },

  _prev() {
    if (this._currentIndex > 0) {
      this._currentIndex--;
      this._render();
    }
  },

  _finalise() {
    const riasecAnswers = RIASEC_QUESTIONS.map(q => ({
      dimension: q.dimension,
      value: this._answers[q.id] ?? 3,
    }));

    AssessmentEngine.finalise(riasecAnswers);
    SaveManager.save();
    ScreenRouter.go('dna-profile');
  },
};
