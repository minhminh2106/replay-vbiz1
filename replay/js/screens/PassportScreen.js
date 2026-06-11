import { ScreenRouter } from '../engine/ScreenRouter.js';
import { GameState } from '../engine/GameState.js';
import { SKILLS } from '../data/skills.js';
import { COMPANIES } from '../data/companies.js';

export const PassportScreen = {
  _activeTab: 'overview',

  onEnter() {
    this._activeTab = 'overview';
    this._render();
  },

  _render() {
    const state = GameState.get();
    const el = document.getElementById('screen-passport');
    const completedCount = Object.values(state.companies).filter(c => c.status === 'completed').length;
    const totalXP = state.player.globalXP;

    el.innerHTML = `
      <div class="screen-inner">
        <button class="btn btn-ghost btn-sm mb-6" id="passport-back">← Back to City</button>

        <div class="passport-header">
          <div class="passport-avatar">${state.meta.avatar ?? '🎓'}</div>
          <div class="passport-info">
            <h1>${state.meta.playerName || 'Player'}</h1>
            <p>Career Explorer · Level ${state.player.globalLevel}</p>
            <div class="passport-stats">
              <div class="passport-stat">
                <div class="passport-stat-value">${completedCount}</div>
                <div class="passport-stat-label">Companies</div>
              </div>
              <div class="passport-stat">
                <div class="passport-stat-value">${state.passport.certificates.length}</div>
                <div class="passport-stat-label">Certificates</div>
              </div>
              <div class="passport-stat">
                <div class="passport-stat-value">${totalXP}</div>
                <div class="passport-stat-label">Total XP</div>
              </div>
              <div class="passport-stat">
                <div class="passport-stat-value">${state.passport.industryBadges.length}</div>
                <div class="passport-stat-label">Badges</div>
              </div>
            </div>
          </div>
        </div>

        <div class="tabs">
          ${['overview','skills','companies','achievements'].map(tab => `
            <button class="tab-btn ${this._activeTab === tab ? 'active' : ''}" data-tab="${tab}">
              ${{ overview:'📊 Overview', skills:'💡 Skills', companies:'🏢 Companies', achievements:'🏆 Achievements'}[tab]}
            </button>
          `).join('')}
        </div>

        <div id="tab-content"></div>

        ${completedCount >= 5 ? `
          <div class="card mt-6" style="border-color:var(--color-primary);text-align:center">
            <div style="font-size:2rem;margin-bottom:var(--sp-3)">🌟</div>
            <h3 style="margin-bottom:var(--sp-2)">Future Vision Unlocked!</h3>
            <p class="text-muted mb-4">You've completed 5 companies. Your personalised career report is ready.</p>
            <button id="btn-future-vision" class="btn btn-primary">View Future Vision Report →</button>
          </div>
        ` : ''}
      </div>
    `;

    this._renderTab(state);

    el.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this._activeTab = btn.dataset.tab;
        el.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this._renderTab(state);
      });
    });

    document.getElementById('passport-back').addEventListener('click', () => ScreenRouter.go('city'));
    document.getElementById('btn-future-vision')?.addEventListener('click', () => ScreenRouter.go('future-vision'));
  },

  _renderTab(state) {
    const content = document.getElementById('tab-content');
    if (!content) return;

    switch (this._activeTab) {
      case 'overview':   content.innerHTML = this._renderOverview(state); break;
      case 'skills':     content.innerHTML = this._renderSkills(state); break;
      case 'companies':  content.innerHTML = this._renderCompanies(state); break;
      case 'achievements': content.innerHTML = this._renderAchievements(state); break;
    }
  },

  _renderOverview(state) {
    const top5 = Object.entries(state.skills)
      .map(([id, s]) => ({ id, ...s }))
      .sort((a,b) => b.xp - a.xp)
      .slice(0, 5);

    return `
      <div>
        <h3 style="margin-bottom:var(--sp-4)">Top Skills</h3>
        <div class="skills-grid">
          ${top5.map(s => {
            const pct = Math.min(100, Math.round((s.xp % 100)));
            return `
              <div class="skill-row">
                <div class="skill-icon">${SKILLS[s.id]?.icon ?? '•'}</div>
                <div class="skill-name">${SKILLS[s.id]?.label ?? s.id}</div>
                <div class="skill-bar-wrap">
                  <div class="skill-bar-fill" style="width:${pct}%"></div>
                </div>
                <div class="skill-level-badge">Lv ${s.level}</div>
              </div>
            `;
          }).join('')}
        </div>

        <hr class="divider">
        <h3 style="margin-bottom:var(--sp-4)">Holland Code</h3>
        <div class="card card-sm" style="display:inline-block">
          <span style="font-size:var(--text-2xl);font-weight:700;color:var(--color-primary)">
            ${state.assessment.hollandCode || '–'}
          </span>
        </div>
      </div>
    `;
  },

  _renderSkills(state) {
    const hard = Object.entries(SKILLS).filter(([,s]) => s.type === 'hard');
    const soft = Object.entries(SKILLS).filter(([,s]) => s.type === 'soft');

    const renderGroup = (group, title) => `
      <h3 style="margin-bottom:var(--sp-4);margin-top:var(--sp-6)">${title}</h3>
      <div class="skills-grid">
        ${group.map(([id]) => {
          const s = state.skills[id] ?? { xp: 0, level: 1 };
          const pct = Math.min(100, Math.round(((s.xp % 100) / 100) * 100));
          return `
            <div class="skill-row">
              <div class="skill-icon">${SKILLS[id].icon}</div>
              <div class="skill-name">${SKILLS[id].label}</div>
              <div class="skill-bar-wrap">
                <div class="skill-bar-fill" style="width:${pct}%"></div>
              </div>
              <div class="skill-level-badge">Lv ${s.level}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    return renderGroup(hard, '💼 Hard Skills') + renderGroup(soft, '🤝 Soft Skills');
  },

  _renderCompanies(state) {
    const active = COMPANIES.filter(c => ['active','completed'].includes(state.companies[c.id]?.status));
    if (!active.length) return '<div class="empty-state"><div class="empty-icon">🏙️</div><h3>No companies started yet</h3><p>Head to Career City to begin your first internship.</p></div>';

    return `
      <div class="timeline">
        ${active.map(company => {
          const cs = state.companies[company.id];
          return `
            <div class="timeline-item">
              <div class="timeline-dot ${cs.status === 'completed' ? 'completed' : ''}"></div>
              <div class="timeline-card">
                <div class="timeline-card-header">
                  <span style="font-size:1.4rem">${company.icon}</span>
                  <div>
                    <h3>${company.name}</h3>
                    <p>${company.tier} · ${company.industry}</p>
                  </div>
                  ${cs.status === 'completed' ? '<span class="badge badge-easy">✅ Complete</span>' : '<span class="badge badge-medium">In Progress</span>'}
                </div>
                <div class="timeline-card-skills">
                  ${company.rewardSkills.map(s => `<span class="skill-chip">${SKILLS[s]?.icon ?? ''} ${SKILLS[s]?.label ?? s}</span>`).join('')}
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  _renderAchievements(state) {
    const achievements = [
      { id: 'first-task',    icon: '🎯', name: 'First Task',      desc: 'Complete your first task',           unlocked: Object.values(state.companies).some(c => c.tasksCompleted?.length > 0) },
      { id: 'first-cert',   icon: '📜', name: 'First Certificate', desc: 'Complete your first internship',   unlocked: state.passport.certificates.length >= 1 },
      { id: 'three-certs',  icon: '🥉', name: 'Hat Trick',        desc: 'Complete 3 internships',            unlocked: state.passport.certificates.length >= 3 },
      { id: 'five-certs',   icon: '🏆', name: 'Veteran',          desc: 'Complete 5 internships',            unlocked: state.passport.certificates.length >= 5 },
      { id: 'industry',     icon: '🌟', name: 'Industry Expert',  desc: 'Earn an industry badge',            unlocked: state.passport.industryBadges.length >= 1 },
      { id: 'level10',      icon: '⬆️', name: 'Rising Star',     desc: 'Reach Level 10',                    unlocked: state.player.globalLevel >= 10 },
      { id: 'hard-comp',    icon: '💎', name: 'Elite',            desc: 'Complete a Hard-tier company',      unlocked: COMPANIES.filter(c => c.tier === 'hard').some(c => state.companies[c.id]?.status === 'completed') },
    ];

    return `
      <div class="achievements-grid">
        ${achievements.map(a => `
          <div class="achievement-card ${a.unlocked ? '' : 'locked'}">
            <div class="achievement-icon">${a.icon}</div>
            <div class="achievement-name">${a.name}</div>
            <div class="achievement-desc">${a.desc}</div>
          </div>
        `).join('')}
      </div>
    `;
  },
};
