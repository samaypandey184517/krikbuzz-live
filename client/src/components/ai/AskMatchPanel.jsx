import { useEffect, useRef, useState } from 'react';
import { getMockAiReply, SUGGESTED_AI_QUESTIONS } from '../../data/mockCommunity.js';

const MAX_QUESTION_LENGTH = 300;

function AskMatchPanel({ match }) {
  const [question, setQuestion] = useState('');
  const [lastAsked, setLastAsked] = useState('');
  const [answer, setAnswer] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const timerRef = useRef(null);

  useEffect(() => {
    setQuestion('');
    setLastAsked('');
    setAnswer('');
    setIsLoading(false);
    setError('');

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [match?.id]);

  function runDemoQuery(rawQuestion, forceError = false) {
    const trimmed = rawQuestion.trim();

    if (!trimmed) {
      setError('Please type a question or pick one of the suggested prompts.');
      return;
    }

    if (trimmed.length > MAX_QUESTION_LENGTH) {
      setError(`Question must be ${MAX_QUESTION_LENGTH} characters or fewer.`);
      return;
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    setError('');
    setLastAsked(trimmed);
    setIsLoading(true);
    setAnswer('');

    timerRef.current = setTimeout(() => {
      if (forceError || trimmed.toLowerCase() === 'simulate error') {
        setIsLoading(false);
        setError(
          'Demo AI error preview: Unable to reach AI service right now. Please try again.'
        );
        return;
      }

      setAnswer(getMockAiReply(match, trimmed));
      setIsLoading(false);
    }, 350);
  }

  function handleSubmit(event) {
    event.preventDefault();
    runDemoQuery(question);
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
              AI Assistant • Mock Preview
            </p>
            <h2 id="ask-match-heading" className="text-lg font-bold text-white">
              Ask the Match
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={() => runDemoQuery('Check error handling', true)}
          className="rounded-lg border border-slate-700/80 bg-navy-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-rose-500/40 hover:text-rose-200"
        >
          Test Error State
        </button>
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
              onClick={() => {
                setQuestion(prompt);
                runDemoQuery(prompt);
              }}
              className="rounded-xl border border-indigo-400/25 bg-indigo-500/10 px-3 py-1.5 text-left text-xs font-medium text-indigo-100 transition hover:border-indigo-400/50 hover:bg-indigo-500/20"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Controlled Input Form */}
      <form onSubmit={handleSubmit} className="space-y-2" noValidate>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="ask-match-input" className="sr-only">
            Ask a question about this match
          </label>
          <input
            id="ask-match-input"
            type="text"
            value={question}
            onChange={(event) => {
              setQuestion(event.target.value);
              if (error) setError('');
            }}
            placeholder="Ask about score, run rate, or match situation..."
            className="w-full rounded-xl border border-slate-700/80 bg-navy-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 transition focus:border-indigo-400 focus:outline-none"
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

      {/* Response / Loading / Error Area */}
      <div aria-live="polite" className="space-y-2">
        {isLoading && (
          <div className="flex items-center gap-3 rounded-xl border border-indigo-400/30 bg-indigo-500/10 p-4 text-xs text-indigo-200">
            <span
              className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-indigo-300 border-t-transparent"
              aria-hidden="true"
            />
            <span>Generating simulated match-grounded response...</span>
          </div>
        )}

        {error && !isLoading && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/45 bg-rose-500/10 p-4 text-xs text-rose-200"
          >
            <p className="font-bold text-rose-300">Unable to Answer</p>
            <p className="mt-1">{error}</p>
          </div>
        )}

        {answer && !isLoading && !error && (
          <div className="rounded-xl border border-emerald-500/30 bg-navy-900/85 p-4 text-sm">
            {lastAsked && (
              <p className="text-xs font-semibold text-indigo-300">Q: {lastAsked}</p>
            )}
            <p className="mt-2 leading-relaxed text-slate-200">{answer}</p>
            <p className="mt-2 text-[11px] text-slate-500">
              Mock response only — Gemini API connects in Phase 8.
            </p>
          </div>
        )}

        {!answer && !isLoading && !error && (
          <div className="rounded-xl border border-dashed border-slate-800 bg-navy-900/40 p-4 text-xs text-slate-400">
            Click a suggested prompt above or type a question to preview Ask the Match AI.
          </div>
        )}
      </div>
    </section>
  );
}

export default AskMatchPanel;
