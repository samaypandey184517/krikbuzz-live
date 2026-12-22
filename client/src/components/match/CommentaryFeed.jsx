import CommentaryItem from './CommentaryItem.jsx';
import EmptyState from '../ui/EmptyState.jsx';

function CommentaryFeed({ commentary = [], heading = 'Ball-by-Ball Commentary' }) {
  if (!commentary.length) {
    return (
      <EmptyState
        title="No commentary yet"
        description="Ball-by-ball deliveries will appear here once this match begins. Live WebSocket commentary will be connected in Phase 5."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold uppercase tracking-wider text-white">{heading}</h3>
        <span className="text-xs text-slate-400">
          {commentary.length} deliveries • Simulated preview
        </span>
      </div>

      <div className="space-y-3">
        {commentary.map((item) => (
          <CommentaryItem key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}

export default CommentaryFeed;
