import { GameState } from '../engine/GameState.js';
import { EventBus } from '../engine/EventBus.js';
import { COMPANIES } from '../data/companies.js';

export const ProgressionSystem = {
  completeTask(companyId, taskId) {
    GameState.update(s => {
      const c = s.companies[companyId];
      if (c && !c.tasksCompleted.includes(taskId)) {
        c.tasksCompleted.push(taskId);
      }
    });
    EventBus.emit('task:completed', { companyId, taskId });
  },

  checkLevelComplete(companyId) {
    const state = GameState.get();
    const company = state.companies[companyId];
    const def = COMPANIES.find(c => c.id === companyId);
    if (!company || !def) return false;

    const level = company.currentLevel;
    const levelDef = def.levels[level];
    if (!levelDef) return false;

    const completedThisLevel = company.tasksCompleted.filter(
      id => id.startsWith(`${companyId}-l${level}`)
    );

    if (completedThisLevel.length >= levelDef.tasksRequired &&
        company.reputation >= levelDef.reputationRequired) {
      return true;
    }
    return false;
  },

  advanceLevel(companyId) {
    const def = COMPANIES.find(c => c.id === companyId);
    GameState.update(s => {
      const company = s.companies[companyId];
      const maxLevel = Object.keys(def.levels).length;
      company.levelsCompleted.push(company.currentLevel);

      if (company.currentLevel >= maxLevel) {
        company.status = 'completed';
        company.certificate = { grade: 'completed', earnedAt: Date.now() };
        s.passport.certificates.push({ companyId, earnedAt: Date.now() });
      } else {
        company.currentLevel++;
      }
    });

    const company = GameState.getCompany(companyId);
    if (company.status === 'completed') {
      EventBus.emit('company:completed', { companyId });
      this._checkIndustryBadge(companyId);
    } else {
      EventBus.emit('level:completed', { companyId, level: company.currentLevel - 1 });
    }
  },

  _checkIndustryBadge(companyId) {
    const def = COMPANIES.find(c => c.id === companyId);
    const state = GameState.get();
    const sameIndustry = COMPANIES.filter(c => c.industry === def.industry).map(c => c.id);
    const allDone = sameIndustry.every(id => state.companies[id]?.status === 'completed');

    if (allDone && !state.passport.industryBadges.find(b => b.industry === def.industry)) {
      GameState.update(s => {
        s.passport.industryBadges.push({ industry: def.industry, earnedAt: Date.now() });
      });
      EventBus.emit('badge:earned', { type: 'industry', industry: def.industry });
    }
  },

  unlockCompanies() {
    const state = GameState.get();
    const completedIds = Object.entries(state.companies)
      .filter(([, c]) => c.status === 'completed')
      .map(([id]) => id);

    COMPANIES.forEach(def => {
      const req = def.unlockRequires ?? [];
      const shouldUnlock = req.every(r => completedIds.includes(r));

      if (!state.companies[def.id]) {
        GameState.initCompany(def.id);
        if (!shouldUnlock) {
          GameState.update(s => { s.companies[def.id].status = 'locked'; });
        }
      } else {
        const c = state.companies[def.id];
        if (c.status === 'locked' && shouldUnlock) {
          GameState.update(s => { s.companies[def.id].status = 'available'; });
        }
      }
    });
  },
};
