export const EVENTS = [
  // ── POSITIVE ─────────────────────────────────────────────────────────────
  {
    id: 'mentor-praise',
    type: 'positive',
    title: 'Mentor Recognition',
    description: 'Your manager noticed your recent work and gave you a shout-out in the team meeting. The whole team is impressed.',
    choices: [
      {
        label: 'Thank them publicly',
        effect: { reputation: +10, energy: +5 },
        feedback: 'Your gracious response strengthens team culture.',
      },
      {
        label: 'Stay humble, get back to work',
        effect: { reputation: +5, energy: +15 },
        feedback: 'Quiet dedication — your work speaks for itself.',
      },
    ],
  },
  {
    id: 'budget-bonus',
    type: 'positive',
    title: 'Discretionary Budget',
    description: 'The company is doing well and your team has been given a £500 discretionary budget. How do you propose using it?',
    choices: [
      {
        label: 'Organise a team lunch',
        effect: { reputation: +12, skillXP: { teamwork: 15 } },
        feedback: 'The team loves it — morale shoots up.',
      },
      {
        label: 'Buy learning resources for the team',
        effect: { reputation: +8, skillXP: { adaptability: 20 } },
        feedback: 'Investing in growth is always a smart call.',
      },
    ],
  },
  {
    id: 'media-feature',
    type: 'positive',
    title: 'Press Feature',
    description: 'A journalist wants to interview your company. Your manager asks if you\'d like to represent the intern perspective.',
    choices: [
      {
        label: 'Volunteer for the interview',
        effect: { reputation: +15, skillXP: { communication: 20 } },
        feedback: 'Your confident voice impresses the whole company.',
      },
      {
        label: 'Decline — let the seniors handle it',
        effect: { energy: +10 },
        feedback: 'You saved your energy for what matters most.',
      },
    ],
  },
  {
    id: 'client-compliment',
    type: 'positive',
    title: 'Client Feedback',
    description: 'A client specifically mentioned your work as "excellent" in their review. Your manager shares it with you.',
    choices: [
      {
        label: 'Use it as motivation',
        effect: { reputation: +8, energy: +20 },
        feedback: 'Positive feedback fuels your next sprint.',
      },
      {
        label: 'Ask the client for a deeper conversation',
        effect: { reputation: +12, skillXP: { communication: 15 } },
        feedback: 'Building a direct relationship with the client pays dividends.',
      },
    ],
  },
  {
    id: 'fast-track',
    type: 'positive',
    title: 'Fast Track Offer',
    description: 'Based on your performance, HR has offered you the chance to skip a routine admin task this week.',
    choices: [
      {
        label: 'Accept the skip',
        effect: { energy: +25 },
        feedback: 'A welcome break — you come back refreshed.',
      },
      {
        label: 'Decline and do the task anyway',
        effect: { reputation: +10, skillXP: { adaptability: 10 } },
        feedback: 'Your commitment earns quiet respect.',
      },
    ],
  },
  {
    id: 'networking-event',
    type: 'positive',
    title: 'Industry Mixer',
    description: 'There\'s a free networking event after work. You can attend or rest up.',
    choices: [
      {
        label: 'Attend the event',
        effect: { reputation: +10, skillXP: { communication: 15 } },
        feedback: 'You make two valuable connections.',
      },
      {
        label: 'Rest and recharge',
        effect: { energy: +30 },
        feedback: 'Good self-care — you\'ll perform better tomorrow.',
      },
    ],
  },
  {
    id: 'tool-discovery',
    type: 'positive',
    title: 'New Tool',
    description: 'You discover a productivity tool that could save your team hours each week. Do you share it?',
    choices: [
      {
        label: 'Share with the team immediately',
        effect: { reputation: +12, skillXP: { teamwork: 15 } },
        feedback: 'Your initiative impresses everyone.',
      },
      {
        label: 'Use it yourself first',
        effect: { energy: +15, skillXP: { adaptability: 10 } },
        feedback: 'Smart — you master it before evangelising.',
      },
    ],
  },
  {
    id: 'early-finish',
    type: 'positive',
    title: 'Early Finish Friday',
    description: 'The whole team is getting out early today. You can use the time to get ahead or relax.',
    choices: [
      {
        label: 'Get ahead on next week\'s tasks',
        effect: { reputation: +8, skillXP: { timeManagement: 15 } },
        feedback: 'Starting the week ahead feels great.',
      },
      {
        label: 'Fully switch off',
        effect: { energy: +35 },
        feedback: 'Proper rest improves your next week\'s performance.',
      },
    ],
  },
  {
    id: 'idea-accepted',
    type: 'positive',
    title: 'Idea Greenlit',
    description: 'A suggestion you made last week has been approved and will be implemented next sprint.',
    choices: [
      {
        label: 'Volunteer to lead the implementation',
        effect: { reputation: +15, skillXP: { leadership: 20 } },
        feedback: 'Ownership of your idea builds credibility.',
      },
      {
        label: 'Support whoever leads it',
        effect: { reputation: +8, skillXP: { teamwork: 15 } },
        feedback: 'Good teamwork is always noticed.',
      },
    ],
  },
  {
    id: 'skill-workshop',
    type: 'positive',
    title: 'Free Workshop',
    description: 'The company is hosting a free skills workshop during lunch. Attend or use the break?',
    choices: [
      {
        label: 'Attend the workshop',
        effect: { skillXP: { adaptability: 25 }, reputation: +5 },
        feedback: 'You pick up a useful technique.',
      },
      {
        label: 'Take a proper lunch break',
        effect: { energy: +20 },
        feedback: 'Recharging properly matters.',
      },
    ],
  },

  // ── NEGATIVE ─────────────────────────────────────────────────────────────
  {
    id: 'misunderstanding',
    type: 'negative',
    title: 'Communication Breakdown',
    description: 'You and a colleague have conflicting understandings of a project brief. Tension is building.',
    choices: [
      {
        label: 'Request a meeting to clarify',
        effect: { energy: -10, skillXP: { communication: 20 } },
        feedback: 'Proactive resolution — respected by everyone.',
      },
      {
        label: 'Press on with your interpretation',
        effect: { reputation: -8 },
        feedback: 'The confusion worsens before it resolves.',
      },
    ],
  },
  {
    id: 'missed-deadline',
    type: 'negative',
    title: 'Missed Deadline',
    description: 'You\'re behind on a task and your manager asks for an update. The deadline passed two hours ago.',
    choices: [
      {
        label: 'Be honest and give a new ETA',
        effect: { reputation: -5, skillXP: { communication: 15 } },
        feedback: 'Honesty preserves trust even when things go wrong.',
      },
      {
        label: 'Say it\'s nearly done',
        effect: { reputation: -15 },
        feedback: 'The exaggeration backfires when they see it\'s not done.',
      },
    ],
  },
  {
    id: 'budget-cut',
    type: 'negative',
    title: 'Budget Cut',
    description: 'Due to company cost pressures, your team\'s budget has been cut by 20%. Some projects must be paused.',
    choices: [
      {
        label: 'Reprioritise and adapt',
        effect: { energy: -10, skillXP: { adaptability: 20 } },
        feedback: 'Your flexibility in adversity impresses leadership.',
      },
      {
        label: 'Escalate concerns to your manager',
        effect: { reputation: -5, skillXP: { communication: 15 } },
        feedback: 'Valid concerns, but the timing wasn\'t ideal.',
      },
    ],
  },
  {
    id: 'colleague-conflict',
    type: 'negative',
    title: 'Team Friction',
    description: 'A colleague takes credit for a piece of work you contributed significantly to in the team meeting.',
    choices: [
      {
        label: 'Speak up in the moment',
        effect: { reputation: +5, energy: -15 },
        feedback: 'Assertiveness earns respect — courage pays off.',
      },
      {
        label: 'Address it privately with them later',
        effect: { skillXP: { communication: 20 }, energy: -5 },
        feedback: 'A mature resolution that preserves the relationship.',
      },
    ],
  },
  {
    id: 'technical-failure',
    type: 'negative',
    title: 'System Crash',
    description: 'A tool you were relying on crashes mid-task. You\'ve lost some work and are running out of time.',
    choices: [
      {
        label: 'Rebuild quickly and submit what you have',
        effect: { reputation: -5, energy: -20, skillXP: { adaptability: 15 } },
        feedback: 'Imperfect but delivered — better than nothing.',
      },
      {
        label: 'Request a deadline extension',
        effect: { reputation: -8, skillXP: { communication: 10 } },
        feedback: 'Your manager is understanding but notes the pattern.',
      },
    ],
  },
  {
    id: 'overworked',
    type: 'negative',
    title: 'Overloaded Sprint',
    description: 'Your manager assigns you three urgent tasks due today. You can only realistically finish two.',
    choices: [
      {
        label: 'Say so and negotiate priorities',
        effect: { reputation: -3, skillXP: { negotiation: 20 } },
        feedback: 'Knowing your limits is a professional skill.',
      },
      {
        label: 'Attempt all three at reduced quality',
        effect: { reputation: -10, energy: -20 },
        feedback: 'Three mediocre results hurt more than two good ones.',
      },
    ],
  },
  {
    id: 'rumour-mill',
    type: 'negative',
    title: 'Office Rumour',
    description: 'Someone in the team is spreading inaccurate gossip about a project you\'re leading.',
    choices: [
      {
        label: 'Address it directly with the person',
        effect: { energy: -10, skillXP: { leadership: 15 } },
        feedback: 'Dealing with it head-on stops the spread.',
      },
      {
        label: 'Ignore it and let your work speak',
        effect: { reputation: -5 },
        feedback: 'The rumour lingers longer than expected.',
      },
    ],
  },
  {
    id: 'presentation-stumble',
    type: 'negative',
    title: 'Presentation Hiccup',
    description: 'You stumble over your words during a key presentation to senior stakeholders.',
    choices: [
      {
        label: 'Pause, compose yourself, and continue',
        effect: { reputation: -5, skillXP: { communication: 20 } },
        feedback: 'Recovering gracefully shows maturity.',
      },
      {
        label: 'Rush to finish and apologise',
        effect: { reputation: -12 },
        feedback: 'The apology draws more attention to the stumble.',
      },
    ],
  },
  {
    id: 'scope-creep',
    type: 'negative',
    title: 'Scope Creep',
    description: 'A client keeps adding new requirements to a project that is almost done.',
    choices: [
      {
        label: 'Set a clear boundary and document changes',
        effect: { energy: -5, skillXP: { projectManagement: 20, negotiation: 10 } },
        feedback: 'Professional boundary-setting protects the timeline.',
      },
      {
        label: 'Absorb the changes without flagging it',
        effect: { energy: -25, reputation: -5 },
        feedback: 'You burned through energy and set a bad precedent.',
      },
    ],
  },
  {
    id: 'sick-day',
    type: 'negative',
    title: 'Under the Weather',
    description: 'You\'re feeling unwell but there\'s a key deliverable due today.',
    choices: [
      {
        label: 'Take a sick day and rest',
        effect: { energy: +30, reputation: -5 },
        feedback: 'Your health matters. You come back stronger.',
      },
      {
        label: 'Push through and deliver',
        effect: { reputation: +5, energy: -25 },
        feedback: 'The dedication is noted — but your health took a hit.',
      },
    ],
  },
];
