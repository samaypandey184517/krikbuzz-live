import { useCallback, useEffect, useState } from 'react';
import api, { extractApiErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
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

function MatchEngagementHub({
  matchId,
  matchDoc,
  match,
  latestChatEvent,
  latestSettlementEvent,
}) {
  const { user } = useAuth();
  const [mobileSection, setMobileSection] = useState('predictions');
  const [leaderboardEntries, setLeaderboardEntries] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [leaderboardError, setLeaderboardError] = useState('');

  const fetchLeaderboard = useCallback(async () => {
    if (!matchId) return;
    setLeaderboardLoading(true);
    setLeaderboardError('');
    try {
      const res = await api.get(`/matches/${matchId}/leaderboard`, { params: { limit: 25 } });
      setLeaderboardEntries(res.data?.data?.entries || []);
    } catch (err) {
      setLeaderboardError(extractApiErrorMessage(err, 'Unable to load match leaderboard.'));
    } finally {
      setLeaderboardLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    setMobileSection('predictions');
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  useEffect(() => {
    if (!latestSettlementEvent) return;
    if (Array.isArray(latestSettlementEvent.entries)) {
      setLeaderboardEntries(latestSettlementEvent.entries);
    } else {
      fetchLeaderboard();
    }
  }, [latestSettlementEvent, fetchLeaderboard]);

  return (
    <section aria-label="Match predictions, leaderboard, chat and AI" className="space-y-6 pt-4">
      <div className="flex flex-col gap-1 border-t border-slate-800/80 pt-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
          Interactive Fan Zone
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
            <OverPredictionPanel
              matchId={matchId}
              matchDoc={matchDoc}
              match={match}
              latestSettlementEvent={latestSettlementEvent}
              onLeaderboardRefresh={fetchLeaderboard}
            />
          )}
          {mobileSection === 'leaderboard' && (
            <LeaderboardTable
              entries={leaderboardEntries}
              loading={leaderboardLoading}
              error={leaderboardError}
              onRetry={fetchLeaderboard}
              currentUserId={user?.id}
            />
          )}
          {mobileSection === 'chat' && (
            <FanChatPanel
              matchId={matchId}
              matchTitle={match?.title}
              incomingMessage={latestChatEvent}
            />
          )}
          {mobileSection === 'ai' && (
            <AskMatchPanel matchId={matchId} matchTitle={match?.title} />
          )}
        </div>
      </div>

      {/* Desktop 2-Column Layout */}
      <div className="hidden lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <div className="space-y-6">
          <OverPredictionPanel
            matchId={matchId}
            matchDoc={matchDoc}
            match={match}
            latestSettlementEvent={latestSettlementEvent}
            onLeaderboardRefresh={fetchLeaderboard}
          />
          <LeaderboardTable
            entries={leaderboardEntries}
            loading={leaderboardLoading}
            error={leaderboardError}
            onRetry={fetchLeaderboard}
            currentUserId={user?.id}
          />
        </div>

        <div className="space-y-6">
          <FanChatPanel
            matchId={matchId}
            matchTitle={match?.title}
            incomingMessage={latestChatEvent}
          />
          <AskMatchPanel matchId={matchId} matchTitle={match?.title} />
        </div>
      </div>
    </section>
  );
}

export default MatchEngagementHub;
