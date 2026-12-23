import { useParams } from 'react-router-dom';
import LiveMatchCentreView from '../components/match/LiveMatchCentreView.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

function MatchCentrePage() {
  const { matchId } = useParams();

  if (!matchId) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <EmptyState
          title="No match selected"
          description="Pick a match from the Home dashboard to view its live scoreboard and commentary."
          actionLabel="← Back to All Matches"
          actionTo="/"
        />
      </main>
    );
  }

  return <LiveMatchCentreView matchId={matchId} />;
}

export default MatchCentrePage;
