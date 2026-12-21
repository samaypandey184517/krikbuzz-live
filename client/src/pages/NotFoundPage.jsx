import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-emerald-400">404</p>
      <h1 className="mt-2 text-3xl font-bold text-white">Page not found</h1>
      <p className="mt-3 text-slate-400">
        The page you are looking for does not exist in Krikbuzz Live.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
      >
        Back to Home
      </Link>
    </main>
  );
}

export default NotFoundPage;
