import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { extractApiErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { getInitials } from '../../utils/matchAdapter.js';
import UserAvatar from '../ui/UserAvatar.jsx';

const MAX_MESSAGE_LENGTH = 300;

function formatTimestamp(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

function FanChatPanel({ matchId, matchTitle, incomingMessage }) {
  const { user, isAuthenticated } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');

  const loadMessages = useCallback(async () => {
    if (!matchId) return;
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.get(`/matches/${matchId}/chat`, { params: { limit: 50 } });
      setMessages(res.data?.data?.messages || []);
    } catch (err) {
      setLoadError(extractApiErrorMessage(err, 'Unable to load fan chat messages.'));
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    if (!incomingMessage || !incomingMessage.id) return;
    setMessages((prev) => {
      if (prev.some((m) => String(m.id || m._id) === String(incomingMessage.id))) {
        return prev;
      }
      return [...prev, incomingMessage].slice(-100);
    });
  }, [incomingMessage]);

  async function handleSend(event) {
    event.preventDefault();
    if (!isAuthenticated) {
      setSendError('Please sign in to send chat messages.');
      return;
    }

    const trimmed = draft.trim();
    if (!trimmed) {
      setSendError('Please enter a message before sending.');
      return;
    }
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setSendError(`Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    setSending(true);
    setSendError('');
    try {
      const res = await api.post(`/matches/${matchId}/chat`, { text: trimmed });
      const created = res.data?.message || res.data?.data?.message;
      if (created) {
        setMessages((prev) => {
          if (prev.some((m) => String(m.id || m._id) === String(created.id || created._id))) {
            return prev;
          }
          return [...prev, created].slice(-100);
        });
      }
      setDraft('');
    } catch (err) {
      setSendError(extractApiErrorMessage(err, 'Unable to send message.'));
    } finally {
      setSending(false);
    }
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
          <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
            Moderated • Live WS
          </span>
        </div>

        {matchTitle && (
          <p className="mt-1.5 text-xs text-slate-400">
            Live room for <strong className="text-slate-200">{matchTitle}</strong> (max 5 msgs / 10s)
          </p>
        )}
      </div>

      {/* Scrollable Messages */}
      <div className="max-h-80 min-h-[14rem] space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
        {loading ? (
          <div className="flex h-44 items-center justify-center text-xs text-slate-400">
            Loading chat messages...
          </div>
        ) : loadError ? (
          <div className="flex h-44 flex-col items-center justify-center gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-center">
            <p className="text-xs text-rose-200">{loadError}</p>
            <button
              type="button"
              onClick={loadMessages}
              className="rounded-lg border border-rose-400/50 bg-navy-900 px-3 py-1.5 text-xs font-bold text-rose-200"
            >
              Retry
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-400">
            No messages yet. Say hello to start the conversation!
          </div>
        ) : (
          messages.map((item) => {
            const msgId = item.id || item._id;
            const isMine = user && String(item.userId) === String(user.id);
            return (
              <div
                key={msgId}
                className={`flex items-start gap-3 rounded-xl border p-3 ${
                  isMine
                    ? 'border-emerald-500/35 bg-emerald-500/[0.08]'
                    : 'border-slate-800/80 bg-navy-900/70'
                }`}
              >
                <UserAvatar
                  initials={getInitials(item.username)}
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
                    <span className="text-[11px] tabular-nums text-slate-500">
                      {formatTimestamp(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 break-words text-xs leading-relaxed text-slate-200 sm:text-sm">
                    {item.text || item.message}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Input Area */}
      {isAuthenticated ? (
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
              disabled={sending}
              onChange={(event) => {
                setDraft(event.target.value);
                if (sendError) setSendError('');
              }}
              maxLength={MAX_MESSAGE_LENGTH + 20}
              placeholder="Share your match reaction..."
              className="w-full rounded-xl border border-slate-700/80 bg-navy-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 transition focus:border-emerald-400 focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-navy-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              {sending ? 'Sending...' : 'Send'}
            </button>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>
              Signed in as <strong className="text-slate-200">{user?.name}</strong>
            </span>
            <span className={draft.trim().length > MAX_MESSAGE_LENGTH ? 'text-rose-300' : ''}>
              {draft.trim().length}/{MAX_MESSAGE_LENGTH}
            </span>
          </div>

          {sendError && (
            <p role="alert" className="text-xs font-medium text-rose-300">
              {sendError}
            </p>
          )}
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 bg-navy-900/50 p-4 text-xs text-slate-300">
          <span>Want to join the live fan chat?</span>
          <Link
            to="/login"
            className="rounded-xl bg-emerald-500 px-3.5 py-2 font-bold text-navy-950 transition hover:bg-emerald-400"
          >
            Login to Chat
          </Link>
        </div>
      )}
    </section>
  );
}

export default FanChatPanel;
