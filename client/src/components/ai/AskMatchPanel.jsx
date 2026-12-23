import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { extractApiErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const MAX_QUESTION_LENGTH = 300;

const SUGGESTED_AI_QUESTIONS = [
  'Summarize the current match.',
  'Who is the top scorer?',
  'What is the required run rate?',
  'Who took the most wickets?',
];

function AskMatchPanel({ matchId, matchTitle }) {
  const { isAuthenticated } = useAuth();
  const [question, setQuestion] = useState('');
  const [lastAsked, setLastAsked] = useState('');
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setQuestion('');
    setLastAsked('');
    setResult(null);
    setIsLoading(false);
    setError('');
  }, [matchId]);

  async function submitQuestion(rawQuestion) {
    if (!isAuthenticated) {
      setError('Please sign in to ask questions about this match.');
      return;
    }

    const trimmed = String(rawQuestion || '').trim();
    if (!trimmed) {
      setError('Please type a question or pick one of the suggested prompts.');
      return;
    }
    if (trimmed.length > MAX_QUESTION_LENGTH) {
      setError(`Question must be ${MAX_QUESTION_LENGTH} characters or fewer.`);
      return;
    }

    setError('');
    setLastAsked(trimmed);
    setIsLoading(true);
    setResult(null);

    try {
      const res = await api.post(`/matches/${matchId}/ask`, { question: trimmed });
      const data = res.data?.data || {};
      setResult({
        answer: res.data?.answer || data.answer || 'No answer returned.',
        status: data.status || 'ok',
        model: data.model || null,
      });
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to get an answer right now.'));
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    submitQuestion(question);
  }

  return (
    <section
      aria-labelledby="ask-match-heading"
      className="flex flex-col space-y-4 rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-navy-850 via-navy-900 to-navy-950 p-5 shadow-card sm:p-6"
    >
      {/* Branding & Heading */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-400/35 bg-indigo-500/15 text-indigo-300"
            aria-hidden="true"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3Z"
              />
            </svg>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-300">
              Grounded Match AI
            </p>
            <h2 id="ask-match-heading" className="text-lg font-bold text-white">
              Ask the Match
            </h2>
          </div>
        </div>

        {matchTitle && (
          <span className="rounded-lg border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-200">
            {matchTitle}
          </span>
        )}
      </div>

      {/* Suggested Questions */}
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Suggested Questions
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_AI_QUESTIONS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isLoading}
              onClick={() => {
                setQuestion(prompt);
                submitQuestion(prompt);
              }}
              className="rounded-xl border border-indigo-400/25 bg-indigo-500/10 px-3 py-1.5 text-left text-xs font-medium text-indigo-100 transition hover:border-indigo-400/50 hover:bg-indigo-500/20 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Auth Gate or Form */}
      {!isAuthenticated ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-navy-900/75 p-4 text-xs text-slate-300">
          <span>Sign in to ask grounded questions from live match statistics.</span>
          <Link
            to="/login"
            className="rounded-xl bg-indigo-500 px-3.5 py-2 font-bold text-white transition hover:bg-indigo-400"
          >
            Login to Ask AI
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2" noValidate>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="ask-match-input" className="sr-only">
              Ask a question about this match
            </label>
            <input
              id="ask-match-input"
              type="text"
              value={question}
              disabled={isLoading}
              onChange={(event) => {
                setQuestion(event.target.value);
                if (error) setError('');
              }}
              placeholder="Ask about top scorer, run rate, or match situation..."
              className="w-full rounded-xl border border-slate-700/80 bg-navy-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 transition focus:border-indigo-400 focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              {isLoading ? 'Thinking...' : 'Ask AI'}
            </button>
          </div>
        </form>
      )}

      {/* Response / Loading / Error Area */}
      <div aria-live="polite" className="space-y-3">
        {isLoading && (
          <div className="flex items-center gap-3 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-xs text-indigo-200">
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-300 border-t-transparent"
              aria-hidden="true"
            />
            <span>Checking stored match stats for &ldquo;{lastAsked}&rdquo;...</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/45 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200"
          >
            <span>{error}</span>
            {lastAsked && (
              <button
                type="button"
                onClick={() => submitQuestion(lastAsked)}
                className="rounded-lg border border-rose-400/50 bg-navy-900 px-3 py-1 font-bold text-rose-200"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {result && !isLoading && (
          <div
            className={`space-y-2 rounded-xl border p-4 ${
              result.status === 'refused'
                ? 'border-amber-500/35 bg-amber-500/10'
                : 'border-indigo-400/30 bg-navy-900/80'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                Q: {lastAsked}
              </p>
              <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                {result.status === 'refused'
                  ? 'Out of Scope'
                  : result.status === 'fallback'
                    ? 'Verified Stats'
                    : 'Grounded Gemini Answer'}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-100">{result.answer}</p>
          </div>
        )}
      </div>
    </section>
  );
}

export default AskMatchPanel;
