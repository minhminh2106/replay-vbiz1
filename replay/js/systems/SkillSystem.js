import { GameState } from '../engine/GameState.js';
import { EventBus } from '../engine/EventBus.js';

const XP_PER_LEVEL = 100;

export const SkillSystem = {
  addXP(skillId, amount) {
    GameState.update(state => {
      const skill = state.skills[skillId];
      if (!skill) return;

      skill.xp += amount;
      const newLevel = Math.floor(skill.xp / XP_PER_LEVEL) + 1;

      if (newLevel > skill.level) {
        skill.level = newLevel;
        EventBus.emit('skill:levelup', { skillId, level: newLevel });
      }
    });

    EventBus.emit('skill:xp-gained', { skillId, amount });
  },

  getLevelProgress(skillId) {
    const skill = GameState.getSkill(skillId);
    const xpIntoLevel = skill.xp % XP_PER_LEVEL;
    return { current: xpIntoLevel, needed: XP_PER_LEVEL, pct: xpIntoLevel / XP_PER_LEVEL };
  },

  addGlobalXP(amount) {
    GameState.update(state => {
      state.player.globalXP += amount;
      const newLevel = Math.floor(state.player.globalXP / 500) + 1;
      if (newLevel > state.player.globalLevel) {
        state.player.globalLevel = newLevel;
        EventBus.emit('player:levelup', { level: newLevel });
      }
    });
  },
};
