import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { extractApiErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  ALLOWED_PREDICTION_BUCKETS,
  computeLockedThroughOver,
} from '../../utils/matchAdapter.js';
import EmptyState from '../ui/EmptyState.jsx';

function formatPredictionBadge(prediction) {
  if (prediction.status === 'settled') {
    if (prediction.pointsAwarded === 10) {
      return {
        label: `+10 pts • Exact (${prediction.actualRuns} runs)`,
        classes: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300',
      };
    }
    if (prediction.pointsAwarded === 3) {
      return {
        label: `+3 pts • Close (${prediction.actualRuns} runs)`,
        classes: 'border-sky-500/45 bg-sky-500/15 text-sky-200',
      };
    }
    return {
      label: `0 pts • Actual ${prediction.actualRuns} (${prediction.actualBucket})`,
      classes: 'border-slate-700 bg-navy-900 text-slate-300',
    };
  }
  return {
    label: 'Pending Settlement',
    classes: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
  };
}

function OverPredictionPanel({
  matchId,
  matchDoc,
  match,
  latestSettlementEvent,
  onLeaderboardRefresh,
}) {
  const { isAuthenticated } = useAuth();
  const [selectedBucket, setSelectedBucket] = useState('');
  const [targetOver, setTargetOver] = useState(1);
  const [myPredictions, setMyPredictions] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');

  const currentInnings = matchDoc?.currentInnings || 1;
  const totalOvers = matchDoc?.totalOvers || 5;
  const matchCycle = matchDoc?.matchCycle || 1;
  const lockedThroughOver = useMemo(() => computeLockedThroughOver(matchDoc), [matchDoc]);
  const nextOpenOver = Math.min(totalOvers, lockedThroughOver + 1);

  const loadMyPredictions = useCallback(async () => {
    if (!isAuthenticated || !matchId) {
      setMyPredictions([]);
      setHistoryError('');
      return;
    }

    setLoadingHistory(true);
    setHistoryError('');
    try {
      const res = await api.get(`/matches/${matchId}/predictions/me`);
      setMyPredictions(res.data?.data?.predictions || []);
    } catch (err) {
      setHistoryError(extractApiErrorMessage(err, 'Unable to load your predictions.'));
    } finally {
      setLoadingHistory(false);
    }
  }, [isAuthenticated, matchId]);

  useEffect(() => {
    loadMyPredictions();
  }, [loadMyPredictions, matchCycle, latestSettlementEvent]);

  useEffect(() => {
    setTargetOver((prev) => {
      if (prev < 1 || prev > totalOvers || prev <= lockedThroughOver) {
        return nextOpenOver;
      }
      return prev;
    });
  }, [nextOpenOver, totalOvers, lockedThroughOver]);

  const cyclePredictions = useMemo(
    () => myPredictions.filter((p) => (p.matchCycle || 1) === matchCycle),
    [myPredictions, matchCycle]
  );

  const activePrediction = useMemo(
    () =>
      cyclePredictions.find(
        (p) => p.innings === currentInnings && p.over === targetOver
      ) || null,
    [cyclePredictions, currentInnings, targetOver]
  );

  const isCompleted = matchDoc?.status === 'completed';
  const isOverAlreadyLocked = isCompleted || targetOver <= lockedThroughOver;
  const isDisabled =
    !isAuthenticated || isOverAlreadyLocked || Boolean(activePrediction) || submitting;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!isAuthenticated) {
      setSubmitError('Please login before submitting an over prediction.');
      return;
    }
    if (!selectedBucket) {
      setSubmitError('Please choose a run bucket (0-5, 6-10, or 11+) first.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    setSubmitSuccess('');

    try {
      const res = await api.post(`/matches/${matchId}/predictions`, {
        innings: currentInnings,
        over: targetOver,
        bucket: selectedBucket,
      });

      const created = res.data?.prediction || res.data?.data?.prediction;
      if (created) {
        setMyPredictions((prev) => [created, ...prev]);
      } else {
        await loadMyPredictions();
      }
      setSelectedBucket('');
      setSubmitSuccess(`Prediction locked in for Innings ${currentInnings}, Over ${targetOver}!`);
      onLeaderboardRefresh?.();
    } catch (err) {
      setSubmitError(extractApiErrorMessage(err, 'Failed to submit prediction.'));
      await loadMyPredictions();
    } finally {
      setSubmitting(false);
    }
  }

  if (!match) {
    return (
      <section className="rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 sm:p-6">
        <EmptyState
          title="Predictions unavailable"
          description="Select an active match to view and submit over predictions."
        />
      </section>
    );
  }

  const overNumbers = Array.from({ length: totalOvers }, (_, idx) => idx + 1);

  return (
    <section
      aria-labelledby="predictions-heading"
      className="space-y-5 rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 shadow-card sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Over Prediction Engine • Innings {currentInnings}
          </p>
          <h2 id="predictions-heading" className="mt-1 text-lg font-bold text-white sm:text-xl">
            Predict Over {targetOver} Runs
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Exact = <strong className="text-emerald-300">10 pts</strong> • Adjacent ={' '}
            <strong className="text-sky-300">3 pts</strong> • Miss = 0 pts
          </p>
        </div>

        <span
          className={`rounded-lg border px-3 py-1 text-[11px] font-semibold ${
            isOverAlreadyLocked
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              : activePrediction
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-200'
          }`}
        >
          {isCompleted
            ? 'Match Completed'
            : activePrediction
              ? `Submitted: ${activePrediction.bucket}`
              : isOverAlreadyLocked
                ? `Over ${targetOver} Locked`
                : `Open Before Over ${targetOver} Starts`}
        </span>
      </div>

      {/* Over Selector Strip */}
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Select Target Over
        </p>
        <div className="flex flex-wrap gap-2">
          {overNumbers.map((num) => {
            const locked = isCompleted || num <= lockedThroughOver;
            const existing = cyclePredictions.find(
              (p) => p.innings === currentInnings && p.over === num
            );
            const selected = targetOver === num;

            return (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setTargetOver(num);
                  setSubmitError('');
                  setSubmitSuccess('');
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  selected
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : locked
                      ? 'border-slate-800 bg-navy-950/80 text-slate-500 hover:border-slate-700'
                      : 'border-slate-700/80 bg-navy-900 text-slate-200 hover:border-emerald-500/40'
                }`}
              >
                <span>Over {num}</span>
                {existing && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                )}
                {!existing && locked && <span className="text-[10px]">(Locked)</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Auth Gate or Bucket Form */}
      {!isAuthenticated ? (
        <div className="rounded-xl border border-slate-800 bg-navy-900/75 p-4 text-center">
          <p className="text-sm font-medium text-slate-200">
            Sign in with your fan account to predict Over {targetOver} and earn leaderboard points.
          </p>
          <Link
            to="/login"
            className="mt-3 inline-flex items-center justify-center rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-navy-950 transition hover:bg-emerald-400"
          >
            Login to Predict →
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-3 gap-2.5">
            {ALLOWED_PREDICTION_BUCKETS.map((bucket) => {
              const isSelected =
                activePrediction?.bucket === bucket.id ||
                (!activePrediction && selectedBucket === bucket.id);

              return (
                <button
                  key={bucket.id}
                  type="button"
                  disabled={isDisabled}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedBucket(bucket.id);
                    setSubmitError('');
                    setSubmitSuccess('');
                  }}
                  className={`flex flex-col items-center rounded-xl border px-3 py-3 text-center transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    isSelected
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-slate-800 bg-navy-900/75 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  <span className="text-sm font-extrabold">{bucket.label}</span>
                  <span className="mt-0.5 text-[10px] text-slate-400">{bucket.description}</span>
                </button>
              );
            })}
          </div>

          {activePrediction && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
              You predicted <strong>{activePrediction.bucket}</strong> for Innings{' '}
              {activePrediction.innings}, Over {activePrediction.over} —{' '}
              <strong>{formatPredictionBadge(activePrediction).label}</strong>.
            </div>
          )}

          {!activePrediction && isOverAlreadyLocked && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              Over {targetOver} is locked because play has already begun or completed. Choose an
              upcoming over above to predict.
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/45 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200"
            >
              {submitError}
            </div>
          )}

          {submitSuccess && (
            <div
              role="status"
              className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-200"
            >
              {submitSuccess}
            </div>
          )}

          <button
            type="submit"
            disabled={isDisabled}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-navy-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            {submitting
              ? 'Submitting Prediction...'
              : activePrediction
                ? `Submitted for Over ${targetOver}`
                : isOverAlreadyLocked
                  ? `Over ${targetOver} Locked`
                  : `Lock In Prediction for Over ${targetOver}`}
          </button>
        </form>
      )}

      {/* Prediction History for Match */}
      <div className="space-y-2.5 border-t border-slate-800/80 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Your Predictions (Cycle #{matchCycle})
          </h3>
          {loadingHistory && <span className="text-[11px] text-slate-400">Syncing...</span>}
        </div>

        {historyError ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            <span>{historyError}</span>
            <button
              type="button"
              onClick={loadMyPredictions}
              className="shrink-0 rounded-lg border border-rose-400/40 px-2.5 py-1 font-semibold hover:bg-rose-500/20"
            >
              Retry
            </button>
          </div>
        ) : cyclePredictions.length === 0 ? (
          <p className="text-xs text-slate-400">
            No predictions submitted yet in this match cycle.
          </p>
        ) : (
          <div className="space-y-2">
            {cyclePredictions.map((item) => {
              const badge = formatPredictionBadge(item);
              return (
                <div
                  key={item.id || `${item.innings}-${item.over}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-navy-900/75 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-bold text-white">
                      Inn {item.innings} • Over {item.over}
                    </span>
                    <span className="mx-2 text-slate-600">•</span>
                    <span className="font-semibold text-emerald-300">Bucket {item.bucket}</span>
                  </div>
                  <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badge.classes}`}>
                    {badge.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default OverPredictionPanel;
