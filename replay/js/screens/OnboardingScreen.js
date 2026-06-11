import { ScreenRouter } from '../engine/ScreenRouter.js';
import { GameState } from '../engine/GameState.js';
import { SaveManager } from '../engine/SaveManager.js';

const AVATARS = ['🎓', '🧑‍💻', '🧑‍🎨', '🧑‍💼', '🧑‍🔬', '🧑‍⚕️'];

export const OnboardingScreen = {
  _selectedAvatar: '🎓',

  onEnter() {
    this._selectedAvatar = '🎓';
    this._render();
  },

  _render() {
    const el = document.getElementById('screen-onboarding');
    el.innerHTML = `
      <div class="screen-center">
        <div class="card card-lg narrow" style="max-width:480px;width:100%">
          <div class="text-center mb-6">
            <div style="font-size:3rem;margin-bottom:var(--sp-3)">🎮</div>
            <h1 style="font-size:var(--text-3xl);margin-bottom:var(--sp-2)">Welcome to Replay</h1>
            <p class="text-muted">Experience multiple careers before choosing one.</p>
          </div>

          <div class="input-group">
            <label class="input-label">What's your name?</label>
            <input id="player-name" class="input" type="text" placeholder="Enter your name..." maxlength="30" autocomplete="off">
          </div>

          <div class="mb-6">
            <label class="input-label" style="margin-bottom:var(--sp-3);display:block">Pick an avatar</label>
            <div class="flex gap-3" style="flex-wrap:wrap">
              ${AVATARS.map(a => `
                <button class="avatar-btn ${a === this._selectedAvatar ? 'selected' : ''}"
                  data-avatar="${a}"
                  style="font-size:1.8rem;width:52px;height:52px;border-radius:50%;
                         background:var(--color-bg-card);border:2px solid var(--color-border);
                         cursor:pointer;transition:all var(--transition)">
                  ${a}
                </button>
              `).join('')}
            </div>
          </div>

          <button id="btn-start-journey" class="btn btn-primary btn-lg w-full">
            Start My Journey →
          </button>
        </div>
      </div>
    `;

    document.getElementById('player-name').addEventListener('keydown', e => {
      if (e.key === 'Enter') this._proceed();
    });

    el.querySelectorAll('.avatar-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this._selectedAvatar = btn.dataset.avatar;
        el.querySelectorAll('.avatar-btn').forEach(b => b.style.borderColor = 'var(--color-border)');
        btn.style.borderColor = 'var(--color-primary)';
        btn.style.background = 'var(--color-primary-dim)';
      });
    });

    document.getElementById('btn-start-journey').addEventListener('click', () => this._proceed());
  },

  _proceed() {
    const name = document.getElementById('player-name')?.value.trim();
    if (!name) {
      document.getElementById('player-name')?.focus();
      return;
    }
    GameState.update(s => {
      s.meta.playerName = name;
      s.meta.avatar = this._selectedAvatar;
      s.meta.createdAt = Date.now();
    });
    SaveManager.save();
    ScreenRouter.go('assessment');
  },
};
