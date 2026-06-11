import { ScreenRouter } from '../engine/ScreenRouter.js';
import { GameState } from '../engine/GameState.js';
import { CAREERS } from '../data/careers.js';
import { SKILLS } from '../data/skills.js';
import { COMPANIES } from '../data/companies.js';

export const FutureVisionScreen = {
  onEnter() {
    this._render();
  },

  _render() {
    const state = GameState.get();
    const recommendations = this._buildRecommendations(state);
    const suggestedMajors = this._getMajors(recommendations);
    const skillGaps = this._getSkillGaps(state);
    const workEnvs = this._getWorkEnvs(recommendations);

    const el = document.getElementById('screen-future-vision');
    el.innerHTML = `
      <div class="screen-inner">
        <div class="fvr-header">
          <h1>Your Future Vision</h1>
          <p class="fvr-subtitle">Based on your assessments, internship performance, and skills developed — here's your personalised career report.</p>
        </div>

        <!-- Career recommendations -->
        <div class="fvr-section">
          <div class="fvr-section-title">Best-Fit Career Paths</div>
          <div class="career-rec-cards">
            ${recommendations.slice(0,4).map((career, i) => `
              <div class="career-rec-card ${i === 0 ? 'top-pick' : ''}">
                <div class="career-rec-rank">${i === 0 ? '⭐ Best Match' : `#${i+1}`}</div>
                <div style="font-size:2rem;margin-bottom:var(--sp-2)">${career.icon}</div>
                <div class="career-rec-title">${career.title}</div>
                <div class="career-rec-match">${career.matchScore}% match</div>
                <div class="match-bar"><div class="match-bar-fill" style="width:${career.matchScore}%"></div></div>
                <div class="career-rec-tags">
                  ${career.keySkills.slice(0,2).map(s => `<span class="skill-chip">${s}</span>`).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Work environments -->
        <div class="fvr-section">
          <div class="fvr-section-title">Ideal Work Environments</div>
          <div class="fvr-work-env-grid">
            ${workEnvs.map(env => `<div class="fvr-env-tag">🏢 ${env}</div>`).join('')}
          </div>
        </div>

        <!-- Suggested majors -->
        <div class="fvr-section">
          <div class="fvr-section-title">University Pathways to Consider</div>
          <div class="fvr-major-list">
            ${suggestedMajors.map(m => `<div class="fvr-major-tag">🎓 ${m}</div>`).join('')}
          </div>
        </div>

        <!-- Skill gaps -->
        ${skillGaps.length ? `
          <div class="fvr-section">
            <div class="fvr-section-title">Skills to Develop Next</div>
            <div class="flex-col gap-2">
              ${skillGaps.map(s => `
                <div class="fvr-skill-gap">
                  <div class="fvr-skill-gap-icon">${SKILLS[s]?.icon ?? '📌'}</div>
                  <div>
                    <div style="font-weight:600;font-size:var(--text-sm)">${SKILLS[s]?.label ?? s}</div>
                    <div class="text-muted text-xs">Key skill for your top career matches</div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div class="fvr-actions">
          <button onclick="window.print()" class="btn btn-secondary">🖨️ Export as PDF</button>
          <button id="btn-back-city" class="btn btn-primary">← Back to Career City</button>
        </div>
      </div>
    `;

    document.getElementById('btn-back-city').addEventListener('click', () => ScreenRouter.go('city'));
  },

  _buildRecommendations(state) {
    const { riasecScores, recommendedCareers } = state.assessment;
    const completedCompanyIds = Object.entries(state.companies)
      .filter(([, c]) => c.status === 'completed')
      .map(([id]) => id);

    return CAREERS
      .map(career => {
        let score = career.matchScore ?? 0;

        // Base from assessment
        const assessmentMatch = recommendedCareers.find(r => r.id === career.id);
        if (assessmentMatch) score = assessmentMatch.matchScore;

        // Boost if player completed companies in same industry
        const industryBoost = completedCompanyIds.filter(id => {
          const def = COMPANIES.find(c => c.id === id);
          return def?.industry === career.industry;
        }).length * 5;

        // Boost from skill levels
        const skillBoost = career.keySkills.reduce((sum, skillId) => {
          return sum + (state.skills[skillId]?.level ?? 1) * 2;
        }, 0);

        return { ...career, matchScore: Math.min(100, score + industryBoost + skillBoost) };
      })
      .sort((a,b) => b.matchScore - a.matchScore);
  },

  _getMajors(recommendations) {
    const seen = new Set();
    return recommendations.slice(0, 3).flatMap(c => c.suggestedMajors)
      .filter(m => { if (seen.has(m)) return false; seen.add(m); return true; })
      .slice(0, 6);
  },

  _getSkillGaps(state) {
    return Object.entries(SKILLS)
      .filter(([id]) => (state.skills[id]?.level ?? 1) < 2)
      .slice(0, 4)
      .map(([id]) => id);
  },

  _getWorkEnvs(recommendations) {
    const seen = new Set();
    return recommendations.slice(0, 3).flatMap(c => c.workEnvironments)
      .filter(e => { if (seen.has(e)) return false; seen.add(e); return true; })
      .slice(0, 6);
  },
};
