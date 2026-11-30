import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Download, RefreshCw, Send, X } from 'lucide-react';
import ApproveModal from '../components/sales/ApproveModal';
import ConfirmModal from '../components/sales/ConfirmModal';
import Markdown from '../components/sales/Markdown';
import RejectModal from '../components/sales/RejectModal';
import { PROPOSAL_STATUS, errorText, formatDateTime, formatINR } from '../components/sales/salesUtils';
import { readEdits, storeEdits } from '../components/sales/unsavedEdits';
import { useAgentRun } from '../components/sales/useAgentRun';
import { useApp } from '../context/AppContext';
import { useSales } from '../context/salesContext';
import { salesService } from '../services/salesService';
import '../components/sales/sales.css';

const toForm = (p) => ({ title: p.title, amount: p.amount_inr ?? '', content_md: p.content_md });
const same = (a, b) => a.title === b.title && String(a.amount) === String(b.amount) && a.content_md === b.content_md;

function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function Editor({ id }) {
  const [proposal, setProposal] = useState(null);
  const [form, setForm] = useState(null);
  const [restored, setRestored] = useState(false);
  const [task, setTask] = useState(null); // the lead's latest drafting run
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false); // saved copy and screen disagree
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [dialog, setDialog] = useState(null); // 'approve' | 'reject' | 'sent' | 'regenerate'
  const { refreshSummary } = useSales();
  const { addToast } = useApp();
  const navigate = useNavigate();

  // Take a fresh copy from the server, replacing whatever is in the form.
  const show = useCallback((p) => {
    setProposal(p);
    setForm(toForm(p));
    setRestored(false);
    setError('');
    setConflict(false);
  }, []);

  const fail = useCallback((e) => {
    setError(errorText(e));
    setConflict(e?.status === 409);
  }, []);

  const load = useCallback(
    () =>
      salesService
        .getProposal(id)
        .then(async (p) => {
          const kept = readEdits(p.id, p.revision);
          show(p);
          if (kept) {
            setForm(kept);
            setRestored(true);
          }
          const lead = await salesService.getLead(p.lead_id);
          setTask(lead.latest_proposal_task);
        })
        .catch(fail),
    [id, show, fail],
  );

  useEffect(() => {
    load();
  }, [load]);

  const dirty = Boolean(proposal && form) && !same(form, toForm(proposal));

  useEffect(() => {
    if (proposal && form) storeEdits(proposal.id, proposal.revision, dirty ? form : null);
  }, [proposal, form, dirty]);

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
  const draft = useAgentRun({
    task,
    start: () => salesService.startProposal(proposal.lead_id),
    onStarted: setTask,
    onFinished: draftFinished,
  });

  const act = (request, message) => {
    setBusy(true);
    setError('');
    return request()
      .then(async () => {
        show(await salesService.getProposal(id));
        refreshSummary();
        addToast(message, 'success');
      })
      .catch(fail)
      .finally(() => setBusy(false));
  };

  const saveChanges = (e) => {
    e?.preventDefault();
    if (!form.title.trim() || !form.content_md.trim()) {
      setError('The title and the text cannot be empty.');
      return;
    }
    const amount = form.amount === '' ? null : Number(form.amount);
    if (amount !== null && (!Number.isInteger(amount) || amount < 0)) {
      setError('Enter the price in whole rupees.');
      return;
    }
    const wasApproved = proposal.status === 'approved';
    act(
      () =>
        salesService.updateProposal(proposal.id, {
          revision: proposal.revision,
          title: form.title.trim(),
          content_md: form.content_md,
          amount_inr: amount,
        }),
      wasApproved ? 'Saved. It needs your approval again.' : 'Saved',
    );
  };

  const approve = () => salesService.approve(proposal.pending_approval_id, proposal.revision);
  // Used by dialogs: they show their own errors, so failures are passed on.
  const decideInDialog = (request, message) =>
    request().then(async () => {
      setDialog(null);
      show(await salesService.getProposal(id));
      refreshSummary();
      addToast(message, 'success');
    });

  const exportPdf = () => {
    setBusy(true);
    setError('');
    const company = proposal.company_name.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'client';
    const suffix = proposal.status === 'draft' ? '-DRAFT' : '';
    salesService
      .proposalPdf(proposal.id)
      .then(
        (blob) => save(blob, `Proposal-${company}-v${proposal.version}${suffix}.pdf`),
        (e) => setError(e.status ? 'The PDF could not be created. Check the backend log.' : errorText(e)),
      )
      .finally(() => setBusy(false));
  };

  const regenerate = () => {
    setDialog(null);
    draft.run();
  };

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

  const locked = ['sent', 'accepted', 'rejected'].includes(proposal.status);
  const canDecide = proposal.pending_approval_id !== null;
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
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
                onClick={() =>
                  proposal.warnings.length ? setDialog('approve') : act(approve, 'Approved. Send it yourself, then mark it as sent.')
                }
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
            disabled={draft.busy}
            onClick={() => (dirty ? setDialog('regenerate') : regenerate())}
            title="Draft a new version from the latest notes and calls"
          >
            <RefreshCw size={14} /> {draft.running ? 'Drafting…' : 'Regenerate'}
          </button>
          <button type="button" className="sales-btn" disabled={busy || dirty} title={saveFirst} onClick={exportPdf}>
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
        </div>
      </div>

      <div aria-live="polite">
        {error && (
          <div className="sales-error sales-banner" role="alert">
            <span>{error}</span>
            {conflict && (
              <button type="button" className="sales-btn" onClick={() => { storeEdits(proposal.id, proposal.revision, null); load(); }}>
                Reload and drop my changes
              </button>
            )}
          </div>
        )}
        {draft.running && <p className="sales-info">Drafting a new version. A local model can take a few minutes.</p>}
        {draft.startError && <p className="sales-error">{draft.startError}</p>}
        {draft.failure && <p className="sales-error"><strong>The last draft failed.</strong> {draft.failure}</p>}
        {proposal.newer_version_id && (
          <p className="sales-warning">
            There is a newer version. <Link to={`/sales/proposals/${proposal.newer_version_id}`}>Open it</Link>
          </p>
        )}
        {proposal.last_decision_note && (
          <p className="sales-warning">
            <strong>You rejected this:</strong> {proposal.last_decision_note}. Edit it to send it back to Approvals.
          </p>
        )}
        {restored && dirty && (
          <p className="sales-info">
            Your unsaved changes were restored.{' '}
            <button type="button" className="link-button" onClick={() => show(proposal)}>Discard them</button>
          </p>
        )}
      </div>

      {!locked && (proposal.blockers.length > 0 || proposal.warnings.length > 0 || proposal.questions.length > 0) && (
        <section className="dashboard-card review-card">
          <h2 className="card-title-text">Before you approve</h2>
          {dirty && <p className="sales-muted">These checks update when you save.</p>}
          {proposal.blockers.map((b) => <p key={b} className="sales-error">{b}</p>)}
          {proposal.warnings.map((w) => <p key={w} className="sales-warning">{w}</p>)}
          {proposal.questions.length > 0 && (
            <div className="brief-section">
              <h3>The agent needs your input</h3>
              <ul>{proposal.questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
            </div>
          )}
          <p className="sales-muted">
            The checks cannot tell whether every deliverable is something you offer. Read the text before approving.
          </p>
        </section>
      )}

      <div className="proposal-grid">
        <section className="dashboard-card">
          <h2 className="card-title-text">Agent’s draft</h2>
          <p className="sales-muted">
            {formatDateTime(proposal.created_at)} · {proposal.model_used || 'unknown model'}
          </p>
          <p className="proposal-price">{formatINR(proposal.draft_amount_inr)}</p>
          {proposal.price_reason && <p className="sales-muted">Why this price: {proposal.price_reason}</p>}
          <Markdown text={proposal.draft_md} />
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
              <span className="sales-muted">A sent proposal can’t be changed. Regenerate to start a new version.</span>
            ) : (
              <div className="sales-form-actions">
                {proposal.status === 'approved' && dirty && (
                  <span className="sales-muted">Saving withdraws your approval.</span>
                )}
                <button type="button" className="sales-btn" disabled={!dirty} onClick={() => show(proposal)}>Undo changes</button>
                <button type="submit" className="ai-action-btn sales-primary" disabled={busy || !dirty}>Save changes</button>
              </div>
            )}
          </form>
        </section>
      </div>

      {dialog === 'approve' && (
        <ApproveModal
          company={proposal.company_name}
          warnings={proposal.warnings}
          onClose={() => setDialog(null)}
          onConfirm={() => decideInDialog(approve, 'Approved. Send it yourself, then mark it as sent.')}
        />
      )}
      {dialog === 'reject' && (
        <RejectModal
          company={proposal.company_name}
          onClose={() => setDialog(null)}
          onConfirm={(note) =>
            decideInDialog(() => salesService.reject(proposal.pending_approval_id, proposal.revision, note), 'Rejected')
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
          onConfirm={() => decideInDialog(() => salesService.markSent(proposal.id), 'Marked as sent')}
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
