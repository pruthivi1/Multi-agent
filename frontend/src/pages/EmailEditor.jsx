import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, ExternalLink, Send, X } from 'lucide-react';
import ApproveModal from '../components/sales/ApproveModal';
import ConfirmModal from '../components/sales/ConfirmModal';
import RejectModal from '../components/sales/RejectModal';
import { DraftMessages, ReviewCard } from '../components/sales/ReviewPanel';
import { EMAIL_STATUS, formatDateTime } from '../components/sales/salesUtils';
import { useDraft } from '../components/sales/useDraft';
import { useApp } from '../context/AppContext';
import { salesService } from '../services/salesService';
import '../components/sales/sales.css';

const toForm = (e) => ({ subject: e.subject, body: e.body });

// Opens the founder's own email program with the approved text filled in. Sending stays theirs.
const mailto = (email) =>
  `mailto:${encodeURIComponent(email.recipient ?? '')}?subject=${encodeURIComponent(email.subject)}` +
  `&body=${encodeURIComponent(email.body.replace(/\n/g, '\r\n'))}`;

function Editor({ id }) {
  const draftState = useDraft({ id, kind: 'email', fetch: salesService.getEmail, toForm });
  const { item: email, form, set, dirty, error, busy, load, undo, act, actInDialog, setError } = draftState;
  const [dialog, setDialog] = useState(null); // 'approve' | 'reject' | 'sent'
  const { addToast } = useApp();

  if (!email || !form) {
    return (
      <div className="page-container">
        <Link to="/sales" className="back-link"><ArrowLeft size={15} /> Pipeline</Link>
        {error ? (
          <div className="sales-error sales-banner" role="alert">
            <span>{error}</span>
            <button type="button" className="sales-btn" onClick={load}>Try again</button>
          </div>
        ) : (
          <p className="sales-muted">Loading email…</p>
        )}
      </div>
    );
  }

  const saveChanges = (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.body.trim()) {
      setError('The subject and the message cannot be empty.');
      return;
    }
    act(
      () => salesService.updateEmail(email.id, { revision: email.revision, subject: form.subject.trim(), body: form.body }),
      email.status === 'approved' ? 'Saved. It needs your approval again.' : 'Saved',
    );
  };

  const approve = () => salesService.approve(email.pending_approval_id, email.revision);
  const approved = 'Approved. Send it yourself, then mark it as sent.';
  const inDialog = (request, message) => actInDialog(request, message).then(() => setDialog(null));

  const copy = () =>
    navigator.clipboard.writeText(`Subject: ${email.subject}\n\n${email.body}`).then(
      () => addToast('Copied', 'success'),
      () => addToast('Copying was blocked. Select the text and copy it.', 'warning'),
    );

  const locked = email.status === 'sent';
  const canDecide = email.pending_approval_id !== null;
  const saveFirst = dirty ? 'Save your changes first' : undefined;

  return (
    <div className="page-container">
      <Link to={`/sales/leads/${email.lead_id}`} className="back-link">
        <ArrowLeft size={15} /> {email.company_name}
      </Link>

      <div className="sales-header">
        <div>
          <h1>Email to {email.company_name}</h1>
          <p>
            <span className={`status-chip ${email.status}`}>{EMAIL_STATUS[email.status]}</span>
            {email.sent_at && ` · ${formatDateTime(email.sent_at)}`}
            {` · Purpose: ${email.purpose}`}
          </p>
        </div>
        <div className="sales-header-actions">
          {canDecide && (
            <>
              <button
                type="button"
                className="ai-action-btn sales-primary"
                disabled={busy || dirty || email.blockers.length > 0}
                title={saveFirst ?? email.blockers.join(' ')}
                onClick={() => (email.warnings.length ? setDialog('approve') : act(approve, approved))}
              >
                <Check size={14} /> Approve
              </button>
              <button type="button" className="sales-btn danger-outline" disabled={busy || dirty} title={saveFirst} onClick={() => setDialog('reject')}>
                <X size={14} /> Reject
              </button>
            </>
          )}
          {email.status !== 'draft' && !dirty && (
            <>
              <a className="sales-btn" href={mailto(email)}>
                <ExternalLink size={14} /> Open in email app
              </a>
              <button type="button" className="sales-btn" onClick={copy}>
                <Copy size={14} /> Copy
              </button>
            </>
          )}
          {email.status === 'approved' && (
            <button type="button" className="ai-action-btn sales-primary" disabled={busy || dirty} title={saveFirst} onClick={() => setDialog('sent')}>
              <Send size={14} /> Mark as sent
            </button>
          )}
        </div>
      </div>

      <DraftMessages draft={draftState} newerPath={email.newer_id && `/sales/emails/${email.newer_id}`} />

      {!locked && (
        <ReviewCard
          item={email}
          dirty={dirty}
          note="The checks cannot tell whether the email says anything untrue. Read it before approving."
        />
      )}

      <div className="proposal-grid">
        <section className="dashboard-card">
          <h2 className="card-title-text">Agent’s draft</h2>
          <p className="sales-muted">
            {formatDateTime(email.created_at)} · {email.model_used || 'unknown model'}
            {email.automatic && ' · written by the daily check'}
          </p>
          <p className="proposal-title">{email.draft_subject}</p>
          <p className="email-body">{email.draft_body}</p>
        </section>

        <section className="dashboard-card">
          <h2 className="card-title-text">Your version</h2>
          <p className="sales-muted">To: {email.recipient || 'no email address saved for this lead'}</p>
          <form onSubmit={saveChanges} className="sales-form">
            <label>Subject<input value={form.subject} onChange={set('subject')} maxLength="200" readOnly={locked} /></label>
            <label>
              Message
              <textarea rows="14" value={form.body} onChange={set('body')} maxLength="20000" readOnly={locked} />
            </label>
            {locked ? (
              <span className="sales-muted">A sent email can’t be changed.</span>
            ) : (
              <div className="sales-form-actions">
                {email.status === 'approved' && dirty && <span className="sales-muted">Saving withdraws your approval.</span>}
                <button type="button" className="sales-btn" disabled={!dirty} onClick={undo}>Undo changes</button>
                <button type="submit" className="ai-action-btn sales-primary" disabled={busy || !dirty}>Save changes</button>
              </div>
            )}
          </form>
        </section>
      </div>

      {dialog === 'approve' && (
        <ApproveModal
          what="email"
          company={email.company_name}
          warnings={email.warnings}
          onClose={() => setDialog(null)}
          onConfirm={() => inDialog(approve, approved)}
        />
      )}
      {dialog === 'reject' && (
        <RejectModal
          what="email"
          company={email.company_name}
          onClose={() => setDialog(null)}
          onConfirm={(note) =>
            inDialog(() => salesService.reject(email.pending_approval_id, email.revision, note), 'Rejected')
          }
        />
      )}
      {dialog === 'sent' && (
        <ConfirmModal
          title="Mark as sent"
          message={`Have you sent this email to ${email.company_name}? FounderOS sends nothing. This logs it on the lead, restarts the follow-up clock and clears any reminder. It can't be edited afterwards.`}
          confirmLabel="Yes, I sent it"
          tone="primary"
          onClose={() => setDialog(null)}
          onConfirm={() => inDialog(() => salesService.markEmailSent(email.id), 'Marked as sent')}
        />
      )}
    </div>
  );
}

export default function EmailEditor() {
  const { id } = useParams();
  return <Editor key={id} id={id} />;
}
