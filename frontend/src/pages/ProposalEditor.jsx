import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Download, RefreshCw, Send, Trash2, X } from 'lucide-react';
import ApproveModal from '../components/sales/ApproveModal';
import ConfirmModal from '../components/sales/ConfirmModal';
import Markdown from '../components/sales/Markdown';
import RejectModal from '../components/sales/RejectModal';
import { DraftMessages, ReviewCard } from '../components/sales/ReviewPanel';
import { PROPOSAL_STATUS, errorText, formatDateTime, formatINR } from '../components/sales/salesUtils';
import { useAgentRun } from '../components/sales/useAgentRun';
import { useDraft } from '../components/sales/useDraft';
import { useApp } from '../context/AppContext';
import { useSales } from '../context/salesContext';
import { salesService } from '../services/salesService';
import '../components/sales/sales.css';

const toForm = (p) => ({ title: p.title, amount: p.amount_inr ?? '', content_md: p.content_md });

function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function Editor({ id }) {
  const draftState = useDraft({ id, kind: 'proposal', fetch: salesService.getProposal, toForm });
  const { item: proposal, form, set, dirty, error, busy, load, undo, act, actInDialog, setError } = draftState;
  const [task, setTask] = useState(null); // the lead's latest drafting run
  const [exporting, setExporting] = useState(false);
  const [preview, setPreview] = useState(false);
  const [dialog, setDialog] = useState(null); // 'approve' | 'reject' | 'sent' | 'regenerate' | 'remove'
  const { refreshSummary } = useSales();
  const { addToast } = useApp();
  const navigate = useNavigate();

  const leadId = proposal?.lead_id;
  useEffect(() => {
    if (leadId) salesService.getLead(leadId).then((lead) => setTask(lead.latest_proposal_task), () => {});
  }, [leadId]);

  // A new version is drafted in the background; open it when it is ready.
  const taskId = task?.id;
  const draftFinished = useCallback(
    () =>
      salesService.getTask(taskId).then((latest) => {
        setTask(latest);
        if (latest.status === 'succeeded') {
          refreshSummary();
          addToast(`Version ${latest.output.version} is ready for review`, 'success');
          navigate(`/sales/proposals/${latest.output.proposal_id}`);
        }
      }),
    [taskId, refreshSummary, addToast, navigate],
  );
  const redraft = useAgentRun({
    task,
    start: () => salesService.startProposal(leadId),
    onStarted: setTask,
    onFinished: draftFinished,
  });

  if (!proposal || !form) {
    return (
      <div className="page-container">
        <Link to="/sales" className="back-link"><ArrowLeft size={15} /> Pipeline</Link>
        {error ? (
          <div className="sales-error sales-banner" role="alert">
            <span>{error}</span>
            <button type="button" className="sales-btn" onClick={load}>Try again</button>
          </div>
        ) : (
          <p className="sales-muted">Loading proposal…</p>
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
    const amount = form.amount === '' ? null : Number(form.amount);
    if (amount !== null && (!Number.isInteger(amount) || amount < 0)) {
      setError('Enter the price in whole rupees.');
      return;
    }
    act(
      () =>
        salesService.updateProposal(proposal.id, {
          revision: proposal.revision,
          title: form.title.trim(),
          content_md: form.content_md,
          amount_inr: amount,
        }),
      proposal.status === 'approved' ? 'Saved. It needs your approval again.' : 'Saved',
    );
  };

  const approve = () => salesService.approve(proposal.pending_approval_id, proposal.revision);
  const approved = 'Approved. Send it yourself, then mark it as sent.';
  const inDialog = (request, message) => actInDialog(request, message).then(() => setDialog(null));

  const exportPdf = () => {
    setExporting(true);
    setError('');
    const company = proposal.company_name.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'client';
    const suffix = proposal.status === 'draft' ? '-DRAFT' : '';
    salesService
      .proposalPdf(proposal.id)
      .then(
        (blob) => save(blob, `Proposal-${company}-v${proposal.version}${suffix}.pdf`),
        (e) => setError(e.status ? 'The PDF could not be created. Check the backend log.' : errorText(e)),
      )
      .finally(() => setExporting(false));
  };

  const regenerate = () => {
    setDialog(null);
    redraft.run();
  };

  const locked = ['sent', 'accepted', 'rejected'].includes(proposal.status);
  const canDecide = proposal.pending_approval_id !== null;
  const saveFirst = dirty ? 'Save your changes first' : undefined;

  return (
    <div className="page-container">
      <Link to={`/sales/leads/${proposal.lead_id}`} className="back-link">
        <ArrowLeft size={15} /> {proposal.company_name}
      </Link>

      <div className="sales-header">
        <div>
          <h1>Proposal for {proposal.company_name}</h1>
          <p>
            Version {proposal.version} · <span className={`status-chip ${proposal.status}`}>{PROPOSAL_STATUS[proposal.status]}</span>
            {proposal.sent_at && ` · ${formatDateTime(proposal.sent_at)}`}
          </p>
        </div>
        <div className="sales-header-actions">
          {canDecide && (
            <>
              <button
                type="button"
                className="ai-action-btn sales-primary"
                disabled={busy || dirty || proposal.blockers.length > 0}
                title={saveFirst ?? proposal.blockers.join(' ')}
                onClick={() => (proposal.warnings.length ? setDialog('approve') : act(approve, approved))}
              >
                <Check size={14} /> Approve
              </button>
              <button type="button" className="sales-btn danger-outline" disabled={busy || dirty} title={saveFirst} onClick={() => setDialog('reject')}>
                <X size={14} /> Reject
              </button>
            </>
          )}
          {proposal.status === 'approved' && (
            <button type="button" className="ai-action-btn sales-primary" disabled={busy || dirty} title={saveFirst} onClick={() => setDialog('sent')}>
              <Send size={14} /> Mark as sent
            </button>
          )}
          <button
            type="button"
            className="sales-btn"
            disabled={redraft.busy}
            onClick={() => (dirty ? setDialog('regenerate') : regenerate())}
            title="Draft a new version from the latest notes and calls"
          >
            <RefreshCw size={14} /> {redraft.running ? 'Drafting…' : proposal.recorded ? 'Draft new version' : 'Regenerate'}
          </button>
          <button type="button" className="sales-btn" disabled={exporting || dirty} title={saveFirst} onClick={exportPdf}>
            <Download size={14} /> Export PDF
          </button>
          {proposal.status !== 'draft' && (
            <button
              type="button"
              className="sales-btn"
              disabled={busy || proposal.saved_as_template}
              onClick={() => act(() => salesService.saveAsTemplate(proposal.id), 'Saved to past proposals')}
              title="The agent copies the structure and tone of past proposals"
            >
              {proposal.saved_as_template ? 'Saved as template' : 'Save as template'}
            </button>
          )}
          {proposal.recorded && (
            <button type="button" className="sales-btn danger-outline" onClick={() => setDialog('remove')}>
              <Trash2 size={14} /> Remove record
            </button>
          )}
        </div>
      </div>

      <DraftMessages
        draft={draftState}
        newerPath={proposal.newer_version_id && `/sales/proposals/${proposal.newer_version_id}`}
      >
        {redraft.running && <p className="sales-info">Drafting a new version. A local model can take a few minutes.</p>}
        {redraft.startError && <p className="sales-error">{redraft.startError}</p>}
        {redraft.failure && <p className="sales-error"><strong>The last draft failed.</strong> {redraft.failure}</p>}
      </DraftMessages>

      {!locked && (
        <ReviewCard
          item={proposal}
          dirty={dirty}
          note="The checks cannot tell whether every deliverable is something you offer. Read the text before approving."
        />
      )}

      <div className={proposal.recorded ? undefined : 'proposal-grid'}>
        {!proposal.recorded && (
          <section className="dashboard-card">
            <h2 className="card-title-text">Agent’s draft</h2>
            <p className="sales-muted">
              {formatDateTime(proposal.created_at)} · {proposal.model_used || 'unknown model'}
            </p>
            <p className="proposal-price">{formatINR(proposal.draft_amount_inr)}</p>
            {proposal.price_reason && <p className="sales-muted">Why this price: {proposal.price_reason}</p>}
            <Markdown text={proposal.draft_md} />
          </section>
        )}

        <section className="dashboard-card">
          <div className="card-header-row">
            <h2 className="card-title-text">{proposal.recorded ? 'What you sent' : 'Your version'}</h2>
            <button type="button" className="sales-btn" onClick={() => setPreview((v) => !v)}>
              {preview ? 'Edit' : 'Preview'}
            </button>
          </div>
          <form onSubmit={saveChanges} className="sales-form">
            {preview ? (
              <>
                <p className="proposal-title">{form.title}</p>
                <p className="proposal-price">{formatINR(form.amount === '' ? null : Number(form.amount))}</p>
                <Markdown text={form.content_md} />
              </>
            ) : (
              <>
                <label>Title<input value={form.title} onChange={set('title')} maxLength="200" readOnly={locked} /></label>
                <label>
                  Price (₹)
                  <input type="number" min="0" step="1" value={form.amount} onChange={set('amount')} readOnly={locked} />
                </label>
                <label>
                  Text (## for headings, - for lists, **bold**)
                  <textarea className="proposal-text" rows="22" value={form.content_md} onChange={set('content_md')} readOnly={locked} />
                </label>
              </>
            )}
            {locked ? (
              <span className="sales-muted">
                {proposal.recorded
                  ? 'Recorded from your own records. To correct it, remove the record and enter it again.'
                  : 'A sent proposal can’t be changed. Regenerate to start a new version.'}
              </span>
            ) : (
              <div className="sales-form-actions">
                {proposal.status === 'approved' && dirty && <span className="sales-muted">Saving withdraws your approval.</span>}
                <button type="button" className="sales-btn" disabled={!dirty} onClick={undo}>Undo changes</button>
                <button type="submit" className="ai-action-btn sales-primary" disabled={busy || !dirty}>Save changes</button>
              </div>
            )}
          </form>
        </section>
      </div>

      {dialog === 'approve' && (
        <ApproveModal
          what="proposal"
          company={proposal.company_name}
          warnings={proposal.warnings}
          onClose={() => setDialog(null)}
          onConfirm={() => inDialog(approve, approved)}
        />
      )}
      {dialog === 'reject' && (
        <RejectModal
          what="proposal"
          company={proposal.company_name}
          onClose={() => setDialog(null)}
          onConfirm={(note) =>
            inDialog(() => salesService.reject(proposal.pending_approval_id, proposal.revision, note), 'Rejected')
          }
        />
      )}
      {dialog === 'sent' && (
        <ConfirmModal
          title="Mark as sent"
          message={`Have you sent version ${proposal.version} to ${proposal.company_name}? FounderOS sends nothing. This logs an email on the lead and moves it to Proposal Sent if it is earlier in the pipeline. The proposal can't be edited afterwards.`}
          confirmLabel="Yes, I sent it"
          tone="primary"
          onClose={() => setDialog(null)}
          onConfirm={() => inDialog(() => salesService.markSent(proposal.id), 'Marked as sent')}
        />
      )}
      {dialog === 'remove' && (
        <ConfirmModal
          title="Remove record"
          message={`Remove version ${proposal.version} from ${proposal.company_name}, with the activity line it added? This can't be undone.`}
          confirmLabel="Remove record"
          onClose={() => setDialog(null)}
          onConfirm={() =>
            salesService.removeProposal(proposal.id).then(() => {
              refreshSummary();
              addToast('Record removed', 'success');
              navigate(`/sales/leads/${proposal.lead_id}`);
            })
          }
        />
      )}
      {dialog === 'regenerate' && (
        <ConfirmModal
          title="Draft a new version"
          message="Your unsaved changes are not part of the new draft. They stay on this version."
          confirmLabel="Draft new version"
          tone="primary"
          onClose={() => setDialog(null)}
          onConfirm={() => Promise.resolve(regenerate())}
        />
      )}
    </div>
  );
}

export default function ProposalEditor() {
  const { id } = useParams();
  return <Editor key={id} id={id} />;
}
