export const NPC_DIALOGUE = {

  'pixel-studios': {
    manager: {
      greeting: [
        "Hey! Welcome to Pixel Studios. I'm Alex Chen, founding designer.",
        "We build mobile apps and digital products — fast, scrappy, always iterating.",
        "You're going to learn a lot here. Let's start with the basics.",
      ],
      returning: ["Good to have you back! Pick up where we left off."],
      levelIntros: {
        1: ["Level 1 is all about learning the ropes. Here's what I need from you:"],
        2: ["Nice work on the basics. Now I need execution — tighter, faster. Tasks:"],
        3: ["This is the final stretch. I'm putting real pressure on you. Show me what you've got:"],
      },
      levelComplete: {
        1: ["Solid Level 1 work. You're ready for the next challenge. Advancing you to Level 2."],
        2: ["Excellent execution. One final challenge before I sign off on your certificate."],
        3: ["You crushed it. I'm signing your certificate right now. Well done."],
      },
      noTasksRepLow: [
        "You've finished the tasks, but your reputation score needs to be higher.",
        "Keep showing up, doing quality work, and being reliable. I'll advance you when you're ready.",
      ],
    },
    colleague: [
      "Quick tip: consistency beats perfection in early-stage startups.",
      "When you get feedback, apply it immediately — don't wait for the next sprint.",
      "Good design is invisible. If people notice the UI, something's wrong.",
    ],
    hr: (cs, levelDef, level) => [
      `Here's your current status at Level ${level}:`,
      `Tasks completed: ${(cs.tasksCompleted ?? []).filter(id => id.includes(`-l${level}`)).length} / ${levelDef.tasksRequired} required`,
      `Reputation: ${cs.reputation ?? 50} / 100 (minimum ${levelDef.reputationRequired} to advance)`,
    ],
  },

  'growfast-marketing': {
    manager: {
      greeting: [
        "Welcome to GrowFast! I'm Jordan Blake — Account Director.",
        "We're a boutique digital agency. Every client is different, every campaign is a puzzle.",
        "Marketing is part science, part storytelling. Let's see which one you lean into.",
      ],
      returning: ["Back again! Good. Momentum matters in this industry."],
      levelIntros: {
        1: ["Let's start with fundamentals. Marketing basics — here's your first batch:"],
        2: ["You know the theory. Now let's see you execute a real campaign. Tasks:"],
        3: ["Final round. Client's watching. No room for mistakes. Here's what I need:"],
      },
      levelComplete: {
        1: ["Great foundation. You understand the basics — moving you to Level 2."],
        2: ["Strong execution. One more push and the certificate is yours."],
        3: ["That's what I call a closer. Certificate earned. Proud of you."],
      },
      noTasksRepLow: [
        "Tasks are done, but I need more consistent quality before I can advance you.",
        "Focus on delivering work that makes clients come back. See you soon.",
      ],
    },
    colleague: [
      "Clients don't buy products. They buy outcomes. Always lead with the benefit.",
      "Data should inform creative, not replace it. Never forget the human behind the click.",
      "A B-test that fails is still valuable — you learned what NOT to do.",
    ],
    hr: (cs, levelDef, level) => [
      `Your Level ${level} progress at GrowFast Marketing:`,
      `Tasks completed: ${(cs.tasksCompleted ?? []).filter(id => id.includes(`-l${level}`)).length} / ${levelDef.tasksRequired} required`,
      `Reputation: ${cs.reputation ?? 50} / 100 (minimum ${levelDef.reputationRequired} to advance)`,
    ],
  },

  'coinwise': {
    manager: {
      greeting: [
        "Hi! I'm Priya Sharma, Head of Product at CoinWise.",
        "We're building financial tools for people who were never taught how money works.",
        "Empathy and accuracy matter equally here. Let me show you the ropes.",
      ],
      returning: ["Welcome back! Ready to make finance make sense?"],
      levelIntros: {
        1: ["Let's start with the foundation — financial literacy and data basics:"],
        2: ["You've got the fundamentals. Now let's work with real numbers. Tasks:"],
        3: ["Final level. Sophisticated problems, real stakes. You ready? Here's what I need:"],
      },
      levelComplete: {
        1: ["Strong start. You understand the mission. Moving you to Level 2."],
        2: ["Clean work. You handled the data well. Final level awaits."],
        3: ["Outstanding. CoinWise certificate is yours — you've earned it."],
      },
      noTasksRepLow: [
        "You've completed the tasks, but I need to see more reliability before advancing.",
        "Financial tools demand precision. Keep building that reputation.",
      ],
    },
    colleague: [
      "In fintech, trust is the product. Every bug, every unclear label erodes it.",
      "The best financial education is the one people actually finish. Keep it simple.",
      "If you can't explain it to a 20-year-old, you don't understand it yet.",
    ],
    hr: (cs, levelDef, level) => [
      `CoinWise Level ${level} — your current standing:`,
      `Tasks completed: ${(cs.tasksCompleted ?? []).filter(id => id.includes(`-l${level}`)).length} / ${levelDef.tasksRequired} required`,
      `Reputation: ${cs.reputation ?? 50} / 100 (minimum ${levelDef.reputationRequired} to advance)`,
    ],
  },

  'novatech': {
    manager: {
      greeting: [
        "Marcus Williams, Engineering Manager. Welcome to NovaTech.",
        "We're 200 people, so process matters here. You'll work in sprints, attend standups, and write documentation.",
        "The bar is higher than an easy-tier company. I expect initiative and clear communication.",
      ],
      returning: ["Good timing. There's plenty to work through."],
      levelIntros: {
        1: ["Orientation phase. Learn our systems and ways of working:"],
        2: ["You're past orientation. I need deliverables. Here's your sprint backlog:"],
        3: ["Final quarter. You're representing NovaTech to stakeholders. Perform. Tasks:"],
      },
      levelComplete: {
        1: ["Orientation complete. You fit the culture. Level 2 unlocked."],
        2: ["Clean sprint. I'm impressed. One final push."],
        3: ["Certificate signed. You have what it takes for enterprise engineering."],
      },
      noTasksRepLow: [
        "Technical tasks are done, but your stakeholder reputation needs work.",
        "Communication and reliability are engineering skills too. Don't forget that.",
      ],
    },
    colleague: [
      "Write code for the engineer who inherits it in 6 months. Be that kind of person.",
      "The feature isn't done when it ships — it's done when it's monitored and stable.",
      "Ask dumb questions early. Everyone prefers that to a dumb bug in production.",
    ],
    hr: (cs, levelDef, level) => [
      `NovaTech Level ${level} status:`,
      `Tasks completed: ${(cs.tasksCompleted ?? []).filter(id => id.includes(`-l${level}`)).length} / ${levelDef.tasksRequired} required`,
      `Reputation: ${cs.reputation ?? 50} / 100 (minimum ${levelDef.reputationRequired} to advance)`,
    ],
  },

  'blaze-media': {
    manager: {
      greeting: [
        "Simone Torres, Creative Director. You're at Blaze Media now.",
        "We run campaigns for national brands. The creative here is bold — and it has to convert.",
        "We move fast and expect you to keep up. Can you handle that?",
      ],
      returning: ["Back in the studio. Good. We've got briefs to crack."],
      levelIntros: {
        1: ["Learn the Blaze voice and process. Here's your first set of tasks:"],
        2: ["You've got the style. Now handle real client pressure. Tasks:"],
        3: ["This is the campaign that defines your placement. Make it count:"],
      },
      levelComplete: {
        1: ["You found your feet. Level 2 — bigger briefs, tighter deadlines."],
        2: ["Clients loved it. One more round and you're certified."],
        3: ["That campaign was exceptional. Certificate signed. Come back any time."],
      },
      noTasksRepLow: [
        "Creative's done, but your client reputation isn't where I need it.",
        "In agency work, relationships are half the job. Work on it.",
      ],
    },
    colleague: [
      "The brief is a starting point, not a ceiling. Push it further every time.",
      "Never present work you wouldn't be proud to have your name on.",
      "Silence in a client presentation means they're either confused or unimpressed. Read the room.",
    ],
    hr: (cs, levelDef, level) => [
      `Blaze Media Level ${level} — your internship status:`,
      `Tasks completed: ${(cs.tasksCompleted ?? []).filter(id => id.includes(`-l${level}`)).length} / ${levelDef.tasksRequired} required`,
      `Reputation: ${cs.reputation ?? 50} / 100 (minimum ${levelDef.reputationRequired} to advance)`,
    ],
  },

  'meridian-finance': {
    manager: {
      greeting: [
        "David Okoye, Senior Analyst at Meridian Finance. Welcome.",
        "We handle real money for real clients. Accuracy is non-negotiable.",
        "You'll be supporting analysis work, building models, and learning our processes.",
      ],
      returning: ["Good. Let's keep the momentum going."],
      levelIntros: {
        1: ["Start with the fundamentals of financial analysis. Tasks:"],
        2: ["Now we move to client-facing work. Precision and clarity matter most here:"],
        3: ["Final level. You'll be taking on the work our senior analysts do. Ready?"],
      },
      levelComplete: {
        1: ["Solid foundational work. Moving to client-facing Level 2."],
        2: ["Excellent analysis. One final sprint to the certificate."],
        3: ["You've handled it all with professionalism. Certificate earned."],
      },
      noTasksRepLow: [
        "Tasks complete, but your professional reputation in the team needs to be stronger.",
        "Finance is built on trust. Keep showing up and delivering quality.",
      ],
    },
    colleague: [
      "Double-check your formulas before you share anything. Every time.",
      "A model is only as good as its assumptions. Always document them.",
      "Clients don't want to hear about problems — they want to hear about solutions with timelines.",
    ],
    hr: (cs, levelDef, level) => [
      `Meridian Finance Level ${level} progress:`,
      `Tasks completed: ${(cs.tasksCompleted ?? []).filter(id => id.includes(`-l${level}`)).length} / ${levelDef.tasksRequired} required`,
      `Reputation: ${cs.reputation ?? 50} / 100 (minimum ${levelDef.reputationRequired} to advance)`,
    ],
  },

  'apex-corp': {
    manager: {
      greeting: [
        "Rachel Kim, VP Engineering at Apex. I'll be direct — the bar here is very high.",
        "You'll manage multiple stakeholders, contribute to large-scale systems, and represent yourself with senior leadership.",
        "If you've come from NovaTech, you know process. Here, you'll own outcomes. Ready?",
      ],
      returning: ["Good. No time to waste at Apex. Let's keep moving."],
      levelIntros: {
        1: ["Initial calibration. Show me how you operate. Tasks:"],
        2: ["You've passed calibration. Now I need cross-functional output. Tasks:"],
        3: ["This is executive-level work. The kind of stuff that goes in board decks. Perform:"],
      },
      levelComplete: {
        1: ["You've calibrated well. Advancing to Level 2."],
        2: ["Strong cross-functional work. Final round."],
        3: ["That's Apex quality. Certificate signed. You have a future in big tech."],
      },
      noTasksRepLow: [
        "Tasks done, but your reputation with stakeholders needs to be stronger.",
        "At this level, relationships ARE the work. Don't forget it.",
      ],
    },
    colleague: [
      "Own your dependencies. If someone is blocking you, raise it before it's a problem.",
      "Write every important decision in writing, even if you discussed it verbally.",
      "At Apex, visibility matters. Don't do great work no one knows about.",
    ],
    hr: (cs, levelDef, level) => [
      `Apex Corporation Level ${level} — your current standing:`,
      `Tasks completed: ${(cs.tasksCompleted ?? []).filter(id => id.includes(`-l${level}`)).length} / ${levelDef.tasksRequired} required`,
      `Reputation: ${cs.reputation ?? 50} / 100 (minimum ${levelDef.reputationRequired} to advance)`,
    ],
  },

  'summit-partners': {
    manager: {
      greeting: [
        "Thomas Grant, Engagement Manager at Summit & Partners.",
        "This is one of the most demanding internships available. Every project is a new industry, a new problem.",
        "We expect structured thinking, clear communication, and the ability to work under pressure. Let's begin.",
      ],
      returning: ["Good timing. The client brief just changed. That's consulting."],
      levelIntros: {
        1: ["Foundation: frameworks, case structure, and client communication. Tasks:"],
        2: ["Live client work. Everything you write could end up in a presentation. Tasks:"],
        3: ["You're presenting directly to the client in this level. No safety net:"],
      },
      levelComplete: {
        1: ["Frameworks solid. Moving to live client work. Level 2."],
        2: ["The client was impressed. Final level — you're presenting solo."],
        3: ["Exceptional. Summit & Partners certificate. You have a future in consulting."],
      },
      noTasksRepLow: [
        "Work is done, but your standing with the client team needs to improve.",
        "Consulting is perception as much as performance. Work on both.",
      ],
    },
    colleague: [
      "Structure every answer. Situation → Complication → Resolution. Every time.",
      "Never say 'I don't know' without following it with 'but I'll find out by tomorrow'.",
      "Consultants solve problems they've never seen before. Get comfortable with ambiguity.",
    ],
    hr: (cs, levelDef, level) => [
      `Summit & Partners Level ${level} — status check:`,
      `Tasks completed: ${(cs.tasksCompleted ?? []).filter(id => id.includes(`-l${level}`)).length} / ${levelDef.tasksRequired} required`,
      `Reputation: ${cs.reputation ?? 50} / 100 (minimum ${levelDef.reputationRequired} to advance)`,
    ],
  },

  'vanguard-bank': {
    manager: {
      greeting: [
        "Sophia Laurent, Managing Director at Vanguard Bank.",
        "We operate at the intersection of capital markets, M&A, and global strategy. Stakes are high.",
        "Precision, composure under pressure, and elite communication are mandatory here. Welcome.",
      ],
      returning: ["Good. The markets move fast. So do we."],
      levelIntros: {
        1: ["Start with the fundamentals of investment banking. No shortcuts:"],
        2: ["Deal work. Real transactions. Here's what's on the table:"],
        3: ["This is the final stretch. Board-level work. Show me you belong here:"],
      },
      levelComplete: {
        1: ["Fundamentals strong. Moving to deal work. Level 2."],
        2: ["You held your own in the deal room. Final level."],
        3: ["Certificate signed. You've proven yourself at the highest level. Vanguard quality."],
      },
      noTasksRepLow: [
        "Technical work is done. But your standing in the team needs to be stronger.",
        "In investment banking, your reputation is your deal flow. Guard it carefully.",
      ],
    },
    colleague: [
      "Never send a model without a stress-test scenario. Partners always ask for the downside.",
      "In a pitch, the first slide and the last slide are the ones that get remembered.",
      "Relationship banking is still banking. Don't neglect the human side of the deal.",
    ],
    hr: (cs, levelDef, level) => [
      `Vanguard Bank Level ${level} — your standing:`,
      `Tasks completed: ${(cs.tasksCompleted ?? []).filter(id => id.includes(`-l${level}`)).length} / ${levelDef.tasksRequired} required`,
      `Reputation: ${cs.reputation ?? 50} / 100 (minimum ${levelDef.reputationRequired} to advance)`,
    ],
  },
};
