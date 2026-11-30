import { Link } from 'react-router-dom';

/** Messages shared by the draft editors: problems saving, rejections and unsaved changes. */
export function DraftMessages({ draft, newerPath, children }) {
  const { item, error, conflict, restored, dropAndReload, undo } = draft;
  return (
    <div aria-live="polite">
      {error && (
        <div className="sales-error sales-banner" role="alert">
          <span>{error}</span>
          {conflict && (
            <button type="button" className="sales-btn" onClick={dropAndReload}>
              Reload and drop my changes
            </button>
          )}
        </div>
      )}
      {children}
      {newerPath && (
        <p className="sales-warning">
          There is a newer version. <Link to={newerPath}>Open it</Link>
        </p>
      )}
      {item.last_decision_note && (
        <p className="sales-warning">
          <strong>You rejected this:</strong> {item.last_decision_note}. Edit it to send it back to Approvals.
        </p>
      )}
      {restored && (
        <p className="sales-info">
          Your unsaved changes were restored.{' '}
          <button type="button" className="link-button" onClick={undo}>Discard them</button>
        </p>
      )}
    </div>
  );
}

/** What the code checks found, and what the agent wants to know, before approval. */
export function ReviewCard({ item, dirty, note }) {
  const { blockers, warnings, questions } = item;
  if (!blockers.length && !warnings.length && !questions.length) return null;
  return (
    <section className="dashboard-card review-card">
      <h2 className="card-title-text">{item.status === 'draft' ? 'Before you approve' : 'Check before sending'}</h2>
      {dirty && <p className="sales-muted">These checks update when you save.</p>}
      {blockers.map((b) => <p key={b} className="sales-error">{b}</p>)}
      {warnings.map((w) => <p key={w} className="sales-warning">{w}</p>)}
      {questions.length > 0 && (
        <div className="brief-section">
          <h3>The agent needs your input</h3>
          <ul>{questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
        </div>
      )}
      <p className="sales-muted">{note}</p>
    </section>
  );
}
