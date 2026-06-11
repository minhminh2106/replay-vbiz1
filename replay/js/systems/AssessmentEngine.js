import { GameState } from '../engine/GameState.js';
import { EventBus } from '../engine/EventBus.js';
import { CAREERS } from '../data/careers.js';

export const AssessmentEngine = {
  computeRIASEC(answers) {
    const scores = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
    answers.forEach(({ dimension, value }) => {
      scores[dimension] = (scores[dimension] ?? 0) + value;
    });
    return scores;
  },

  hollandCode(riasecScores) {
    return Object.entries(riasecScores)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([k]) => k)
      .join('');
  },

  matchCareers(riasecScores) {
    const total = Object.values(riasecScores).reduce((a, b) => a + b, 1);
    const normalised = Object.fromEntries(
      Object.entries(riasecScores).map(([k, v]) => [k, v / total])
    );

    return CAREERS
      .map(career => {
        const score = Object.entries(career.riasecWeights)
          .reduce((sum, [dim, w]) => sum + w * (normalised[dim] ?? 0), 0);
        return { ...career, matchScore: Math.round(score * 100) };
      })
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 4);
  },

  finalise(riasecAnswers) {
    const riasecScores = this.computeRIASEC(riasecAnswers);
    const hollandCode  = this.hollandCode(riasecScores);
    const recommended  = this.matchCareers(riasecScores);

    GameState.update(s => {
      s.assessment.riasecScores      = riasecScores;
      s.assessment.hollandCode       = hollandCode;
      s.assessment.recommendedCareers = recommended;
      s.assessment.completed         = true;
    });

    EventBus.emit('assessment:completed', { hollandCode, recommended });
  },
};
