import { useMemo } from 'react';
import { MOCK_MATCHES } from '../data/mockMatches.js';
import { MOCK_CHAT_MESSAGES } from '../data/mockCommunity.js';
import FanChatPanel from '../components/chat/FanChatPanel.jsx';
import AskMatchPanel from '../components/ai/AskMatchPanel.jsx';

function CommunityPage() {
  const featuredMatch = useMemo(
    () => MOCK_MATCHES.find((match) => match.isFeatured) || MOCK_MATCHES[0],
    []
  );

  const initialMessages = MOCK_CHAT_MESSAGES[featuredMatch.id] || [];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10 animate-fade-in-up">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
          Match Community (Demo)
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
          Fan Chat &amp; Match AI Assistant
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Connected to featured demo match: <strong className="text-slate-200">{featuredMatch.title}</strong>
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <FanChatPanel matchTitle={featuredMatch.title} initialMessages={initialMessages} />
        <AskMatchPanel match={featuredMatch} />
      </div>
    </main>
  );
}

export default CommunityPage;
