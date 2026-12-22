import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/matches', label: 'Matches' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/community', label: 'Community' },
];

function getNavLinkClass({ isActive }) {
  return `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-emerald-500/15 text-emerald-300'
      : 'text-slate-300 hover:bg-navy-800 hover:text-white'
  }`;
}

function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMenu = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-navy-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        {/* Brand Logo */}
        <Link
          to="/"
          onClick={closeMenu}
          className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-white"
        >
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

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={getNavLinkClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Login / Profile / Admin Entry */}
        <div className="hidden items-center gap-2 md:flex">
          <NavLink to="/profile" className={getNavLinkClass}>
            Profile
          </NavLink>
          <NavLink to="/admin" className={getNavLinkClass}>
            Admin
          </NavLink>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-navy-950"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="4" />
              <path strokeLinecap="round" d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
            </svg>
            Login
          </Link>
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
          aria-label="Toggle navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-navy-900 text-slate-200 transition hover:border-emerald-500/40 hover:text-emerald-300 md:hidden"
        >
          {mobileOpen ? (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          ) : (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div id="mobile-menu" className="border-t border-slate-800/80 bg-navy-900/95 px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={closeMenu}
                className={getNavLinkClass}
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink to="/profile" onClick={closeMenu} className={getNavLinkClass}>
              Profile
            </NavLink>
            <NavLink to="/admin" onClick={closeMenu} className={getNavLinkClass}>
              Admin Dashboard
            </NavLink>
            <Link
              to="/login"
              onClick={closeMenu}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-navy-950"
            >
              Login / Signup
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

export default Navbar;
