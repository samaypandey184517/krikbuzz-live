/**
 * Structured mock data for Phase 2D (Predictions, Leaderboard, Fan Chat, Ask the Match AI).
 * Strictly simulated demo data — no live backend API or WebSocket calls yet.
 */

export const CURRENT_DEMO_USER = {
  id: 'demo-user-you',
  name: 'Aarav Mehta (You)',
  initials: 'AM',
  accent: '#10b981',
};

export const MOCK_OVER_PREDICTIONS = {
  'ind-vs-aus-1st-t20i': {
    upcomingOver: 18,
    deadlineLabel: 'Locks before 17.1 begins (Simulated)',
    canPredict: true,
    runOptions: [
      { id: '0-5', label: '0–5 Runs', value: 4 },
      { id: '6-10', label: '6–10 Runs', value: 8 },
      { id: '11-15', label: '11–15 Runs', value: 13 },
      { id: '16+', label: '16+ Runs', value: 18 },
    ],
    wicketOptions: [
      { id: '0', label: '0 Wickets', value: 0 },
      { id: '1', label: '1 Wicket', value: 1 },
      { id: '2+', label: '2+ Wickets', value: 2 },
    ],
    history: [
      {
        id: 'pred-1',
        over: 16,
        selection: '11–15 Runs • 1 Wicket • Boundary: Yes',
        actual: '13 runs • 1 wkt • 6',
        status: 'Demo Settled',
      },
      {
        id: 'pred-2',
        over: 15,
        selection: '6–10 Runs • 0 Wickets • Boundary: Yes',
        actual: '8 runs • 0 wkt • 4',
        status: 'Demo Settled',
      },
    ],
  },
  'eng-vs-sa-2nd-odi': {
    upcomingOver: 35,
    deadlineLabel: 'Locks before 34.1 begins (Simulated)',
    canPredict: true,
    runOptions: [
      { id: '0-4', label: '0–4 Runs', value: 3 },
      { id: '5-8', label: '5–8 Runs', value: 6 },
      { id: '9-12', label: '9–12 Runs', value: 10 },
      { id: '13+', label: '13+ Runs', value: 15 },
    ],
    wicketOptions: [
      { id: '0', label: '0 Wickets', value: 0 },
      { id: '1', label: '1 Wicket', value: 1 },
      { id: '2+', label: '2+ Wickets', value: 2 },
    ],
    history: [
      {
        id: 'pred-es-1',
        over: 33,
        selection: '5–8 Runs • 0 Wickets • Boundary: No',
        actual: '4 runs • 0 wkt • None',
        status: 'Demo Settled',
      },
    ],
  },
};

export const MOCK_LEADERBOARD = [
  {
    rank: 1,
    userId: 'u-1',
    name: 'Rohan Sharma',
    initials: 'RS',
    accent: '#facc15',
    totalPoints: 148,
    correctPredictions: 11,
    totalPredictions: 14,
    accuracy: 79,
    isCurrentUser: false,
  },
  {
    rank: 2,
    userId: 'u-2',
    name: 'Priya Nair',
    initials: 'PN',
    accent: '#cbd5e1',
    totalPoints: 134,
    correctPredictions: 10,
    totalPredictions: 14,
    accuracy: 71,
    isCurrentUser: false,
  },
  {
    rank: 3,
    userId: 'u-3',
    name: 'Kabir Verma',
    initials: 'KV',
    accent: '#fb923c',
    totalPoints: 121,
    correctPredictions: 9,
    totalPredictions: 13,
    accuracy: 69,
    isCurrentUser: false,
  },
  {
    rank: 4,
    userId: CURRENT_DEMO_USER.id,
    name: CURRENT_DEMO_USER.name,
    initials: CURRENT_DEMO_USER.initials,
    accent: CURRENT_DEMO_USER.accent,
    totalPoints: 106,
    correctPredictions: 8,
    totalPredictions: 13,
    accuracy: 62,
    isCurrentUser: true,
  },
  {
    rank: 5,
    userId: 'u-5',
    name: 'Ananya Patel',
    initials: 'AP',
    accent: '#38bdf8',
    totalPoints: 94,
    correctPredictions: 7,
    totalPredictions: 12,
    accuracy: 58,
    isCurrentUser: false,
  },
  {
    rank: 6,
    userId: 'u-6',
    name: 'Devansh Gill',
    initials: 'DG',
    accent: '#a78bfa',
    totalPoints: 82,
    correctPredictions: 6,
    totalPredictions: 12,
    accuracy: 50,
    isCurrentUser: false,
  },
];

export const MOCK_CHAT_MESSAGES = {
  'ind-vs-aus-1st-t20i': [
    {
      id: 'msg-1',
      username: 'Rohan Sharma',
      initials: 'RS',
      role: 'fan',
      message: 'Suryakumar is timing everything cleanly tonight! 37 off 22 is very gettable.',
      timestamp: '19:42',
    },
    {
      id: 'msg-2',
      username: 'Match Admin',
      initials: 'MA',
      role: 'admin',
      message: 'Reminder: Over 18 demo predictions lock before the first ball of the over.',
      timestamp: '19:43',
    },
    {
      id: 'msg-3',
      username: 'Priya Nair',
      initials: 'PN',
      role: 'fan',
      message: 'Starc vs Pandya in the death overs is going to decide this match.',
      timestamp: '19:44',
    },
  ],
  'eng-vs-sa-2nd-odi': [
    {
      id: 'msg-es-1',
      username: 'Kabir Verma',
      initials: 'KV',
      role: 'fan',
      message: 'Markram playing a super calm anchor knock at Lords.',
      timestamp: '16:10',
    },
  ],
};

export const SUGGESTED_AI_QUESTIONS = [
  'Summarize the current match.',
  'Who is the current top scorer?',
  'What is the required run rate?',
  'Explain the current match situation.',
];

export const MOCK_AI_RESPONSES = {
  'ind-vs-aus-1st-t20i': {
    'Summarize the current match.':
      'Demo Summary: Australia posted 178/6 in 20 overs. In reply, India are 142/4 after 16.2 overs, led by S. Yadav (58* off 31) and H. Pandya (22* off 14).',
    'Who is the current top scorer?':
      'Demo Stat: S. Yadav is the current top scorer for India with 58 runs off 31 balls (6 fours, 3 sixes, SR 187.1).',
    'What is the required run rate?':
      'Demo Rate: India need 37 runs from 22 balls, which puts the Required Run Rate (RRR) at 10.09 runs per over (Current Run Rate: 8.69).',
    'Explain the current match situation.':
      'Demo Analysis: Slightly balanced toward India with 6 wickets in hand and set batters at the crease, though M. Starc (2/31) and Australia still have key death overs left.',
  },
  'eng-vs-sa-2nd-odi': {
    'Summarize the current match.':
      'Demo Summary: England scored 264/8 in 50 overs. South Africa are 191/4 after 33.4 overs, needing 74 runs from 98 balls.',
    'Who is the current top scorer?':
      'Demo Stat: A. Markram leads South Africa’s chase with 74* off 68 balls (8 fours, 1 six).',
    'What is the required run rate?':
      'Demo Rate: South Africa’s Required Run Rate is 4.53 runs per over, comfortably below their Current Run Rate of 5.67.',
    'Explain the current match situation.':
      'Demo Analysis: South Africa are firmly in control with 6 wickets remaining and A. Markram + H. Klaasen building a steady partnership.',
  },
};

export function getMockAiReply(match, question) {
  const matchMap = MOCK_AI_RESPONSES[match?.id];
  if (matchMap && matchMap[question]) {
    return matchMap[question];
  }

  if (!match) {
    return 'Demo AI: Select an active match from the dashboard to view simulated match-grounded answers.';
  }

  if (match.status === 'upcoming') {
    return `Demo AI: ${match.title} has not started yet (${match.scheduledDate} at ${match.startTime}). No live stats are available yet.`;
  }

  const lower = question.toLowerCase();
  if (lower.includes('rate') || lower.includes('rrr') || lower.includes('crr')) {
    return `Demo AI: Current Run Rate is ${match.crr ?? 'N/A'}${
      match.rrr ? ` and Required Run Rate is ${match.rrr}` : ''
    } for ${match.title}.`;
  }

  if (lower.includes('target') || lower.includes('need') || lower.includes('score')) {
    return `Demo AI: ${match.teams.home.shortName} (${match.teams.home.score}) vs ${match.teams.away.shortName} (${match.teams.away.score}). ${match.statusNote}.`;
  }

  return `Demo AI (Simulated): ${match.title} — ${match.statusNote}. Full Gemini grounding on MongoDB match state will be connected in Phase 8.`;
}
