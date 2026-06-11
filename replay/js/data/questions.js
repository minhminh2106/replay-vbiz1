// RIASEC Holland Code assessment questions (5 per dimension = 30 total)
export const RIASEC_QUESTIONS = [
  // Realistic
  { id: 'r1', dimension: 'R', text: 'I enjoy building or fixing things with my hands.' },
  { id: 'r2', dimension: 'R', text: 'I like working with tools, machines, or technology.' },
  { id: 'r3', dimension: 'R', text: 'I prefer practical, hands-on tasks to abstract ones.' },
  { id: 'r4', dimension: 'R', text: 'I enjoy outdoor activities or working in physical environments.' },
  { id: 'r5', dimension: 'R', text: 'I find satisfaction in making or assembling things.' },

  // Investigative
  { id: 'i1', dimension: 'I', text: 'I enjoy researching and analysing complex problems.' },
  { id: 'i2', dimension: 'I', text: 'I like conducting experiments or testing hypotheses.' },
  { id: 'i3', dimension: 'I', text: 'I am drawn to science, maths, or data.' },
  { id: 'i4', dimension: 'I', text: 'I prefer to understand how and why things work.' },
  { id: 'i5', dimension: 'I', text: 'I enjoy reading academic articles or technical books.' },

  // Artistic
  { id: 'a1', dimension: 'A', text: 'I enjoy creative writing, music, or visual arts.' },
  { id: 'a2', dimension: 'A', text: 'I like designing, decorating, or expressing ideas visually.' },
  { id: 'a3', dimension: 'A', text: 'I value original thinking and dislike following strict rules.' },
  { id: 'a4', dimension: 'A', text: 'I am imaginative and like to think outside the box.' },
  { id: 'a5', dimension: 'A', text: 'I enjoy performing, presenting, or storytelling.' },

  // Social
  { id: 's1', dimension: 'S', text: 'I enjoy helping and supporting others.' },
  { id: 's2', dimension: 'S', text: 'I like working in teams or group settings.' },
  { id: 's3', dimension: 'S', text: 'I find it rewarding to teach or mentor people.' },
  { id: 's4', dimension: 'S', text: 'I am empathetic and attentive to people\'s feelings.' },
  { id: 's5', dimension: 'S', text: 'I enjoy community work or volunteering.' },

  // Enterprising
  { id: 'e1', dimension: 'E', text: 'I like leading teams and making decisions.' },
  { id: 'e2', dimension: 'E', text: 'I enjoy persuading or motivating others.' },
  { id: 'e3', dimension: 'E', text: 'I am comfortable taking risks to achieve goals.' },
  { id: 'e4', dimension: 'E', text: 'I like selling ideas, products, or services.' },
  { id: 'e5', dimension: 'E', text: 'I enjoy starting and managing projects.' },

  // Conventional
  { id: 'c1', dimension: 'C', text: 'I prefer organised, structured environments.' },
  { id: 'c2', dimension: 'C', text: 'I like working with data, spreadsheets, or records.' },
  { id: 'c3', dimension: 'C', text: 'I enjoy following clear procedures and guidelines.' },
  { id: 'c4', dimension: 'C', text: 'I am detail-oriented and careful about accuracy.' },
  { id: 'c5', dimension: 'C', text: 'I find satisfaction in completing tasks systematically.' },
];

// Likert scale: 1 = Strongly Disagree → 5 = Strongly Agree
export const LIKERT_OPTIONS = [
  { value: 1, label: 'Strongly Disagree' },
  { value: 2, label: 'Disagree' },
  { value: 3, label: 'Neutral' },
  { value: 4, label: 'Agree' },
  { value: 5, label: 'Strongly Agree' },
];
