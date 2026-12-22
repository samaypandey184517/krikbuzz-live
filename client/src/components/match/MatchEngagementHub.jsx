import { useEffect, useState } from 'react';
import {
  MOCK_CHAT_MESSAGES,
  MOCK_LEADERBOARD,
  MOCK_OVER_PREDICTIONS,
} from '../../data/mockCommunity.js';
import OverPredictionPanel from '../predictions/OverPredictionPanel.jsx';
import LeaderboardTable from '../predictions/LeaderboardTable.jsx';
import FanChatPanel from '../chat/FanChatPanel.jsx';
import AskMatchPanel from '../ai/AskMatchPanel.jsx';

const ENGAGEMENT_TABS = [
  { id: 'predictions', label: 'Predictions' },
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'chat', label: 'Fan Chat' },
  { id: 'ai', label: 'Ask AI' },
];

function MatchEngagementHub({ match }) {
  const [mobileSection, setMobileSection] = useState('predictions');

  useEffect(() => {
    setMobileSection('predictions');
  }, [match.id]);

  const predictionConfig = MOCK_OVER_PREDICTIONS[match.id] || null;
  const chatMessages = MOCK_CHAT_MESSAGES[match.id] || [];

  return (
    <section aria-label="Match predictions, leaderboard, chat and AI" className="space-y-6 pt-4">
      <div className="flex flex-col gap-1 border-t border-slate-800/80 pt-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
          Interactive Fan Zone (Demo)
        </p>
        <h2 className="text-xl font-bold text-white sm:text-2xl">
          Predictions, Leaderboard &amp; Match Community
        </h2>
      </div>

      {/* Mobile & Tablet Tab Switcher */}
      <div className="lg:hidden">
        <div
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-2"
          role="tablist"
          aria-label="Fan engagement sections"
        >
          {ENGAGEMENT_TABS.map((tab) => {
            const active = mobileSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobileSection(tab.id)}
                className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                  active
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 bg-navy-900/75 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4">
          {mobileSection === 'predictions' && (
            <OverPredictionPanel match={match} config={predictionConfig} />
          )}
          {mobileSection === 'leaderboard' && <LeaderboardTable entries={MOCK_LEADERBOARD} />}
          {mobileSection === 'chat' && (
            <FanChatPanel matchTitle={match.title} initialMessages={chatMessages} />
          )}
          {mobileSection === 'ai' && <AskMatchPanel match={match} />}
        </div>
      </div>

      {/* Desktop 2-Column Layout */}
      <div className="hidden lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <div className="space-y-6">
          <OverPredictionPanel match={match} config={predictionConfig} />
          <LeaderboardTable entries={MOCK_LEADERBOARD} />
        </div>

        <div className="space-y-6">
          <FanChatPanel matchTitle={match.title} initialMessages={chatMessages} />
          <AskMatchPanel match={match} />
        </div>
      </div>
    </section>
  );
}

export default MatchEngagementHub;
