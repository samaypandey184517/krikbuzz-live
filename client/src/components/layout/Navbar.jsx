import { Link } from 'react-router-dom';

function Navbar() {
  return (
    <header className="border-b border-emerald-900/60 bg-pitch-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-white">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400" aria-hidden="true" />
          Krikbuzz <span className="text-emerald-400">Live</span>
        </Link>

        <nav className="flex items-center gap-4 text-sm text-slate-300">
          <Link to="/" className="transition hover:text-emerald-300">
            Home
          </Link>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
