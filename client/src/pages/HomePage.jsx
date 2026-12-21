import { useEffect, useState } from 'react';
import api from '../services/api.js';

function HomePage() {
  const [health, setHealth] = useState({ state: 'checking', message: 'Checking API...' });

  useEffect(() => {
    let active = true;

    async function checkHealth() {
      try {
        const response = await api.get('/health');
        if (!active) return;

        if (response.data?.status === 'ok') {
          setHealth({ state: 'ok', message: 'API Online ({ status: "ok" })' });
        } else {
          setHealth({ state: 'error', message: 'Unexpected health response' });
        }
      } catch {
        if (!active) return;
        setHealth({ state: 'offline', message: 'Backend API unreachable' });
      }
    }

    checkHealth();
    return () => {
      active = false;
    };
  }, []);

  const badgeStyles = {
    checking: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    ok: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    offline: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
    error: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-16">
      <section className="rounded-2xl border border-emerald-900/70 bg-gradient-to-br from-pitch-900 via-slate-900 to-slate-950 p-8 shadow-xl">
        <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-300">
          Phase 1 Initialized
        </span>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
          Krikbuzz Live
        </h1>
        <p className="mt-3 max-w-2xl text-base text-slate-300 sm:text-lg">
          Real-time cricket match centre foundation powered by React, Vite, Tailwind CSS,
          Express, MongoDB, WebSocket replay, and Gemini AI.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <div
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium ${badgeStyles[health.state]}`}
          >
            <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
            <span>{health.message}</span>
          </div>
        </div>
      </section>
    </main>
  );
}

export default HomePage;
