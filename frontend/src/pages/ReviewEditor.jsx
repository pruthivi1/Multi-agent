import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, X } from 'lucide-react';
import ApproveModal from '../components/sales/ApproveModal';
import Markdown from '../components/sales/Markdown';
import RejectModal from '../components/sales/RejectModal';
import { DraftMessages, ReviewCard } from '../components/sales/ReviewPanel';
import { REVIEW_STATUS, formatDateTime } from '../components/sales/salesUtils';
import { useDraft } from '../components/sales/useDraft';
import { salesService } from '../services/salesService';
import '../components/sales/sales.css';

const toForm = (r) => ({ title: r.title, content_md: r.content_md });
const SAVED = 'Saved to the company brain. The agent will use it from now on.';

function Editor({ id }) {
  const draftState = useDraft({ id, kind: 'review', fetch: salesService.getReview, toForm });
  const { item: review, form, set, dirty, error, busy, load, undo, act, actInDialog, setError } = draftState;
  const [dialog, setDialog] = useState(null); // 'approve' | 'reject'
  const [preview, setPreview] = useState(false);

  if (!review || !form) {
    return (
      <div className="page-container">
        <Link to="/sales" className="back-link"><ArrowLeft size={15} /> Pipeline</Link>
        {error ? (
          <div className="sales-error sales-banner" role="alert">
            <span>{error}</span>
            <button type="button" className="sales-btn" onClick={load}>Try again</button>
          </div>
        ) : (
          <p className="sales-muted">Loading review…</p>
        )}
      </div>
    );
  }

  const saveChanges = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content_md.trim()) {
      setError('The title and the text cannot be empty.');
      return;
    }
    act(
      () =>
        salesService.updateReview(review.id, {
          revision: review.revision,
          title: form.title.trim(),
          content_md: form.content_md,
        }),
      review.status === 'approved' ? 'Saved. Approve it again to put it back in the company brain.' : 'Saved',
    );
  };

  const approve = () => salesService.approve(review.pending_approval_id, review.revision);
  const inDialog = (request, message) => actInDialog(request, message).then(() => setDialog(null));
  const canDecide = review.pending_approval_id !== null;
  const saveFirst = dirty ? 'Save your changes first' : undefined;

  return (
    <div className="page-container">
      <Link to={`/sales/leads/${review.lead_id}`} className="back-link">
        <ArrowLeft size={15} /> {review.company_name}
      </Link>

      <div className="sales-header">
        <div>
          <h1>Deal review: {review.company_name}</h1>
          <p>
            <span className={`status-chip ${review.status}`}>{REVIEW_STATUS[review.status]}</span>
            {` · Deal ${review.outcome}`}
            {review.reason ? ` · Your reason: ${review.reason}` : ' · You gave no reason'}
          </p>
        </div>
        <div className="sales-header-actions">
          {canDecide && (
            <>
              <button
                type="button"
                className="ai-action-btn sales-primary"
                disabled={busy || dirty || review.blockers.length > 0}
                title={saveFirst ?? review.blockers.join(' ')}
                onClick={() => (review.warnings.length ? setDialog('approve') : act(approve, SAVED))}
              >
                <Check size={14} /> Approve
              </button>
              <button type="button" className="sales-btn danger-outline" disabled={busy || dirty} title={saveFirst} onClick={() => setDialog('reject')}>
                <X size={14} /> Reject
              </button>
            </>
          )}
        </div>
      </div>

      <DraftMessages draft={draftState} newerPath={review.newer_id && `/sales/reviews/${review.newer_id}`} />

      {review.status === 'draft' && (
        <ReviewCard
          item={review}
          dirty={dirty}
          note="Only what you approve becomes a lesson. Correct anything that did not happen that way."
        />
      )}

      <div className="proposal-grid">
        <section className="dashboard-card">
          <h2 className="card-title-text">Agent’s draft</h2>
          <p className="sales-muted">{formatDateTime(review.created_at)} · {review.model_used || 'unknown model'}</p>
          <Markdown text={review.draft_md} />
        </section>

        <section className="dashboard-card">
          <div className="card-header-row">
            <h2 className="card-title-text">Your version</h2>
            <button type="button" className="sales-btn" onClick={() => setPreview((v) => !v)}>
              {preview ? 'Edit' : 'Preview'}
            </button>
          </div>
          <form onSubmit={saveChanges} className="sales-form">
            {preview ? (
              <>
                <p className="proposal-title">{form.title}</p>
                <Markdown text={form.content_md} />
              </>
            ) : (
              <>
                <label>Title<input value={form.title} onChange={set('title')} maxLength="200" /></label>
                <label>
                  Text (## for headings, - for lists)
                  <textarea className="proposal-text" rows="22" value={form.content_md} onChange={set('content_md')} maxLength="20000" />
                </label>
              </>
            )}
            <div className="sales-form-actions">
              {review.status === 'approved' && dirty && (
                <span className="sales-muted">Saving takes it out of the company brain until you approve it again.</span>
              )}
              <button type="button" className="sales-btn" disabled={!dirty} onClick={undo}>Undo changes</button>
              <button type="submit" className="ai-action-btn sales-primary" disabled={busy || !dirty}>Save changes</button>
            </div>
          </form>
        </section>
      </div>

      {dialog === 'approve' && (
        <ApproveModal
          what="review"
          company={review.company_name}
          warnings={review.warnings}
          consequence="Approving saves it to the company brain, where the agent will use it."
          onClose={() => setDialog(null)}
          onConfirm={() => inDialog(approve, SAVED)}
        />
      )}
      {dialog === 'reject' && (
        <RejectModal
          what="review"
          company={review.company_name}
          onClose={() => setDialog(null)}
          onConfirm={(note) =>
            inDialog(() => salesService.reject(review.pending_approval_id, review.revision, note), 'Rejected')
          }
        />
      )}
    </div>
  );
}

export default function ReviewEditor() {
  const { id } = useParams();
  return <Editor key={id} id={id} />;
}
