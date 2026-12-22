import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api.js';

function Footer() {
  const [apiOnline, setApiOnline] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/health')
      .then((res) => {
        if (active) setApiOnline(res.data?.status === 'ok');
      })
      .catch(() => {
        if (active) setApiOnline(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <footer className="mt-16 border-t border-slate-800/80 bg-navy-950/90">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-3">
            <Link to="/" className="text-lg font-extrabold tracking-tight text-white">
              Krikbuzz <span className="text-emerald-400">Live</span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              A modern real-time cricket match centre featuring live scores, ball-by-ball
              commentary, over predictions, and fan community tools.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-300">
              Navigation
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>
                <Link to="/" className="transition hover:text-emerald-300">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/matches" className="transition hover:text-emerald-300">
                  Matches
                </Link>
              </li>
              <li>
                <Link to="/leaderboard" className="transition hover:text-emerald-300">
                  Leaderboard
                </Link>
              </li>
              <li>
                <Link to="/community" className="transition hover:text-emerald-300">
                  Community
                </Link>
              </li>
            </ul>
          </div>

          {/* About & Contact */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-300">
              About &amp; Contact
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>Simulated Demo Dashboard (Phase 2B)</li>
              <li>Email: contact@krikbuzz-live.example</li>
              <li>Built with React, Vite &amp; Tailwind CSS</li>
            </ul>
          </div>

          {/* Social & System Status */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-300">
              Connect
            </h3>
            <div className="mt-3 flex items-center gap-2.5">
              {['X', 'IG', 'YT', 'GH'].map((label) => (
                <span
                  key={label}
                  title={`${label} social placeholder`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-navy-900 text-xs font-bold text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
                >
                  {label}
                </span>
              ))}
            </div>

            {apiOnline !== null && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-800 bg-navy-900 px-3 py-1 text-[11px] text-slate-300">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    apiOnline ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                  aria-hidden="true"
                />
                {apiOnline ? 'Backend API Connected' : 'Demo Mode (API Offline)'}
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Krikbuzz Live. All rights reserved.</p>
          <p>Demo scores shown on this dashboard are simulated for UI preview.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
