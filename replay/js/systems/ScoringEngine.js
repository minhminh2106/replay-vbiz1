export const GRADES = {
  outstanding: { label: 'Outstanding', emoji: '🌟', color: 'outstanding', min: 90 },
  gold:        { label: 'Gold',        emoji: '🥇', color: 'gold',        min: 75 },
  silver:      { label: 'Silver',      emoji: '🥈', color: 'silver',      min: 50 },
  bronze:      { label: 'Bronze',      emoji: '🥉', color: 'bronze',      min: 0  },
};

export const ScoringEngine = {
  grade(score) {
    if (score >= GRADES.outstanding.min) return GRADES.outstanding;
    if (score >= GRADES.gold.min)        return GRADES.gold;
    if (score >= GRADES.silver.min)      return GRADES.silver;
    return GRADES.bronze;
  },

  scoreMultiChoice(task, selectedIndex) {
    const opts = task.content.options;
    return opts[selectedIndex]?.score ?? 0;
  },

  scoreSlider(task, value) {
    const { target, tolerance } = task.content;
    const diff = Math.abs(value - target);
    if (diff <= tolerance * 0.1) return 100;
    if (diff <= tolerance * 0.3) return 80;
    if (diff <= tolerance * 0.6) return 60;
    if (diff <= tolerance) return 40;
    return 20;
  },

  scorePrioritization(task, order) {
    const correct = task.content.correctOrder;
    let pts = 0;
    order.forEach((id, i) => { if (id === correct[i]) pts++; });
    return Math.round((pts / correct.length) * 100);
  },

  scoreWrittenResponse(task, checkedCount) {
    const total = task.content.rubricItems.length;
    return Math.round((checkedCount / total) * 100);
  },

  scoreTimedQuiz(task, answers, elapsed) {
    const opts = task.content.options;
    const base = opts[answers[0]]?.score ?? 0;
    const timePct = elapsed / task.timeLimit;
    const speedBonus = timePct < 0.5 ? 10 : 0;
    return Math.min(100, base + speedBonus);
  },

  xpForScore(score, baseXP = 20) {
    return Math.round(baseXP * (score / 100) * 1.5);
  },

  repDeltaForScore(score, baseRep = 10) {
    if (score >= 90) return baseRep * 2;
    if (score >= 75) return baseRep;
    if (score >= 50) return Math.round(baseRep * 0.5);
    return -Math.round(baseRep * 0.5);
  },
};
