import MatchesExplorer from '../components/match/MatchesExplorer.jsx';

function MatchesPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 animate-fade-in-up">
      <MatchesExplorer
        eyebrow="All Fixtures & Live Action"
        heading="Cricket Matches Directory"
        HeadingTag="h1"
      />
    </main>
  );
}

export default MatchesPage;
