import { GameState } from '../engine/GameState.js';
import { EventBus } from '../engine/EventBus.js';

const TERMINATION_THRESHOLD = 20;
const MAX_REPUTATION = 100;

export const ReputationSystem = {
  change(companyId, delta) {
    const company = GameState.getCompany(companyId);
    if (!company) return;

    const prev = company.reputation;
    GameState.update(s => {
      s.companies[companyId].reputation = Math.max(0, Math.min(MAX_REPUTATION, prev + delta));
    });

    const newRep = GameState.getCompany(companyId).reputation;
    EventBus.emit('reputation:changed', { companyId, prev, value: newRep });

    if (newRep <= TERMINATION_THRESHOLD && prev > TERMINATION_THRESHOLD) {
      EventBus.emit('reputation:critical', { companyId });
    }
  },

  isTerminated(companyId) {
    const c = GameState.getCompany(companyId);
    return c && c.reputation <= TERMINATION_THRESHOLD;
  },
};
