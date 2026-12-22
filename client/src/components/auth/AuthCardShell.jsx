import { Link } from 'react-router-dom';

function AuthCardShell({ title, subtitle, footerText, footerLinkLabel, footerLinkTo, children }) {
  return (
    <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-10 sm:px-6 sm:py-16 animate-fade-in-up">
      <div className="relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-b from-navy-850 to-navy-900 p-6 shadow-glow sm:p-8">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-emerald-500/10 blur-3xl"
          aria-hidden="true"
        />

        {/* Krikbuzz Live Brand Header */}
        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-2.5 text-lg font-extrabold text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M7.5 6.5c2.5 2.5 2.5 8.5 0 11M16.5 6.5c-2.5 2.5-2.5 8.5 0 11" />
              </svg>
            </span>
            <span>
              Krikbuzz <span className="text-emerald-400">Live</span>
            </span>
          </Link>

          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-white">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-400">{subtitle}</p>
        </div>

        {/* Form Body */}
        <div className="relative mt-6">{children}</div>

        {/* Switch Route Footer */}
        <p className="relative mt-6 border-t border-slate-800/80 pt-5 text-center text-sm text-slate-400">
          {footerText}{' '}
          <Link
            to={footerLinkTo}
            className="font-semibold text-emerald-400 transition hover:text-emerald-300"
          >
            {footerLinkLabel}
          </Link>
        </p>
      </div>
    </main>
  );
}

export default AuthCardShell;
