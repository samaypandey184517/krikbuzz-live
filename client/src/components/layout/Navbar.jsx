import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { getInitials } from '../../utils/matchAdapter.js';
import UserAvatar from '../ui/UserAvatar.jsx';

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

function Navbar({ isOnline = true }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const closeMenu = () => setMobileOpen(false);

  function handleLogout() {
    logout();
    closeMenu();
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-navy-950/90 backdrop-blur-md">
      {!isOnline && (
        <div
          role="status"
          aria-live="assertive"
          className="border-b border-rose-500/40 bg-rose-500/15 px-4 py-1.5 text-center text-xs font-semibold text-rose-200"
        >
          Offline Mode — Waiting for internet connection. Missed balls will automatically replay
          when back online.
        </div>
      )}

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

        {/* Desktop Auth / Profile / Admin Entry */}
        <div className="hidden items-center gap-2 md:flex">
          {isAuthenticated ? (
            <>
              <NavLink to="/profile" className={getNavLinkClass}>
                <span className="inline-flex items-center gap-2">
                  <UserAvatar initials={getInitials(user.name)} size="sm" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                </span>
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={getNavLinkClass}>
                  Admin
                </NavLink>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-rose-500/50 hover:text-rose-200"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-200 transition hover:bg-navy-800 hover:text-white"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-navy-950"
              >
                Sign Up
              </Link>
            </>
          )}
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

            {isAuthenticated ? (
              <>
                <NavLink to="/profile" onClick={closeMenu} className={getNavLinkClass}>
                  Profile ({user.name})
                </NavLink>
                {isAdmin && (
                  <NavLink to="/admin" onClick={closeMenu} className={getNavLinkClass}>
                    Admin Dashboard
                  </NavLink>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-left text-sm font-semibold text-rose-200"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-center text-sm font-semibold text-slate-200"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  onClick={closeMenu}
                  className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-center text-sm font-semibold text-emerald-300"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

export default Navbar;
