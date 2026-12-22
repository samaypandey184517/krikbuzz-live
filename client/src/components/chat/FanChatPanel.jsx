import { useEffect, useState } from 'react';
import { CURRENT_DEMO_USER } from '../../data/mockCommunity.js';
import UserAvatar from '../ui/UserAvatar.jsx';

const MAX_MESSAGE_LENGTH = 300;

function formatCurrentTime() {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

function FanChatPanel({ matchTitle, initialMessages = [] }) {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setMessages(initialMessages);
    setDraft('');
    setError('');
  }, [initialMessages]);

  function handleSend(event) {
    event.preventDefault();
    const trimmed = draft.trim();

    if (!trimmed) {
      setError('Please enter a message before sending.');
      return;
    }

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setError(`Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    const nextMessage = {
      id: `local-${Date.now()}`,
      username: CURRENT_DEMO_USER.name,
      initials: CURRENT_DEMO_USER.initials,
      role: 'fan',
      message: trimmed,
      timestamp: formatCurrentTime(),
      isLocal: true,
    };

    setMessages((prev) => [...prev, nextMessage]);
    setDraft('');
    setError('');
  }

  return (
    <section
      aria-labelledby="fan-chat-heading"
      className="flex flex-col rounded-2xl border border-slate-800/90 bg-navy-850/90 shadow-card"
    >
      {/* Header */}
      <div className="border-b border-slate-800/80 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Community Room
            </p>
            <h2 id="fan-chat-heading" className="mt-0.5 text-lg font-bold text-white">
              Fan Chat
            </h2>
          </div>
          <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
            Simulated Local Chat
          </span>
        </div>

        <p className="mt-2 rounded-lg border border-slate-800 bg-navy-900/75 px-3 py-1.5 text-[11px] text-slate-400">
          Demo mode{matchTitle ? ` for ${matchTitle}` : ''}: Messages are stored locally in React
          state and are not shared with real users.
        </p>
      </div>

      {/* Scrollable Messages */}
      <div className="max-h-80 min-h-[14rem] space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
        {messages.length === 0 ? (
          <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-400">
            No demo messages yet. Say hello to start the conversation!
          </div>
        ) : (
          messages.map((item) => (
            <div
              key={item.id}
              className={`flex items-start gap-3 rounded-xl border p-3 ${
                item.isLocal
                  ? 'border-emerald-500/30 bg-emerald-500/[0.08]'
                  : 'border-slate-800/80 bg-navy-900/70'
              }`}
            >
              <UserAvatar
                initials={item.initials}
                accent={item.role === 'admin' ? '#facc15' : '#38bdf8'}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-white">{item.username}</span>
                    {item.role === 'admin' && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                        Admin
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] tabular-nums text-slate-500">{item.timestamp}</span>
                </div>
                <p className="mt-1 break-words text-xs leading-relaxed text-slate-200 sm:text-sm">
                  {item.message}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Message Input */}
      <form
        onSubmit={handleSend}
        className="space-y-2 border-t border-slate-800/80 bg-navy-900/50 p-4"
        noValidate
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="fan-chat-input" className="sr-only">
            Type a fan chat message
          </label>
          <input
            id="fan-chat-input"
            type="text"
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              if (error) setError('');
            }}
            maxLength={MAX_MESSAGE_LENGTH + 20}
            placeholder="Share your match reaction (demo)..."
            className="w-full rounded-xl border border-slate-700/80 bg-navy-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 transition focus:border-emerald-400 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-navy-950 transition hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            Send
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px]">
          {error ? (
            <span role="alert" className="font-medium text-rose-300">
              {error}
            </span>
          ) : (
            <span className="text-slate-500">Max {MAX_MESSAGE_LENGTH} characters</span>
          )}
          <span
            className={`tabular-nums ${
              draft.trim().length > MAX_MESSAGE_LENGTH ? 'text-rose-300' : 'text-slate-400'
            }`}
          >
            {draft.length}/{MAX_MESSAGE_LENGTH}
          </span>
        </div>
      </form>
    </section>
  );
}

export default FanChatPanel;
