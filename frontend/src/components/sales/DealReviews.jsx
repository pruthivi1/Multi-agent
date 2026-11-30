import { Link } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import RunDetails from './RunDetails';
import { useAgentRun } from './useAgentRun';
import { REVIEW_STATUS, formatDateTime } from './salesUtils';
import { salesService } from '../../services/salesService';

/** The deal reviews of a lead, and the run that writes one. Shown once a deal is closed. */
export default function DealReviews({ lead, onStarted, onFinished }) {
  const run = useAgentRun({
    task: lead.latest_review_task,
    start: () => salesService.startReview(lead.id),
    onStarted: (task) => onStarted('latest_review_task', task),
    onFinished,
  });
  const closed = lead.stage === 'won' || lead.stage === 'lost';

  return (
    <section className="dashboard-card">
      <div className="card-header-row">
        <h2 className="card-title-text">Deal review</h2>
        {closed && (
          <button type="button" className="sales-btn" onClick={() => run.run()} disabled={run.busy}>
            <ClipboardList size={14} /> {run.running ? 'Writing…' : lead.reviews.length ? 'Write again' : 'Write review'}
          </button>
        )}
      </div>

      <div aria-live="polite">
        {run.running && (
          <p className="sales-info">
            Writing the review from your records. A local model can take a few minutes; you can leave this page and come
            back.
          </p>
        )}
        {run.pollError && <p className="sales-error">{run.pollError} Still trying…</p>}
        {run.startError && <p className="sales-error">{run.startError}</p>}
        {run.failure && (
          <p className="sales-error"><strong>The last review failed.</strong> {run.failure}</p>
        )}
      </div>

      {lead.reviews.length === 0 && !run.running && (
        <p className="sales-muted">No review yet. Log what happened first, so there is something to learn from.</p>
      )}
      <ul className="contact-list">
        {lead.reviews.map((r) => (
          <li key={r.id}>
            <div>
              <Link to={`/sales/reviews/${r.id}`}><strong>{r.title}</strong></Link>
              <div className="sales-muted">{formatDateTime(r.created_at)}</div>
            </div>
            <span className={`status-chip ${r.status}`}>{REVIEW_STATUS[r.status]}</span>
          </li>
        ))}
      </ul>
      <RunDetails task={lead.latest_review_task} title="What the last review run did" />
    </section>
  );
}
