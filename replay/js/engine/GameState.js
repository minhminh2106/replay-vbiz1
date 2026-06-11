import { EventBus } from './EventBus.js';

const SKILL_IDS = [
  'dataAnalysis', 'writing', 'coding', 'graphicDesign', 'finance',
  'marketing', 'projectManagement', 'research',
  'communication', 'leadership', 'teamwork', 'adaptability',
  'timeManagement', 'criticalThinking', 'negotiation',
];

function buildSkills() {
  return Object.fromEntries(SKILL_IDS.map(id => [id, { xp: 0, level: 1 }]));
}

function freshState() {
  return {
    meta: {
      playerName: '',
      avatar: '🎓',
      createdAt: null,
      lastPlayedAt: null,
      energyLastSaved: null,
    },
    assessment: {
      completed: false,
      riasecScores: { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 },
      personalityProfile: {},
      skillsInventory: {},
      hollandCode: '',
      recommendedCareers: [],
    },
    player: {
      globalXP: 0,
      globalLevel: 1,
      energy: 100,
      maxEnergy: 100,
      burnoutCount: 0,
      powerUps: [],
      appearance: {
        skin:      '#f4c68d',
        hair:      '#4a3520',
        shirt:     '#3b82f6',
        pants:     '#2d3a4a',
        accessory: 'none',
      },
    },
    skills: buildSkills(),
    companies: {},
    passport: {
      certificates: [],
      industryBadges: [],
      achievements: [],
    },
  };
}

let _state = freshState();

export const GameState = {
  get() {
    return _state;
  },

  update(fn) {
    fn(_state);
    EventBus.emit('state:changed', _state);
  },

  reset() {
    _state = freshState();
    EventBus.emit('state:reset', _state);
  },

  initCompany(companyId) {
    if (!_state.companies[companyId]) {
      _state.companies[companyId] = {
        status: 'available',
        reputation: 50,
        currentLevel: 1,
        levelsCompleted: [],
        tasksCompleted: [],
        certificate: null,
        hasSeenIntro: false,
      };
    }
  },

  getCompany(companyId) {
    return _state.companies[companyId];
  },

  getSkill(skillId) {
    return _state.skills[skillId] ?? { xp: 0, level: 1 };
  },

  getAppearance() {
    return _state.player.appearance ?? {
      skin: '#f4c68d', hair: '#4a3520', shirt: '#3b82f6', pants: '#2d3a4a', accessory: 'none',
    };
  },
};
