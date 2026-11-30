// src/pages/Approvals.jsx
// Everything an agent drafted that needs the founder's decision. Approving marks it ready;
// nothing is ever sent from here.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import ApproveModal from '../components/sales/ApproveModal';
import RejectModal from '../components/sales/RejectModal';
import { errorText, formatDateTime, formatINR } from '../components/sales/salesUtils';
import { useApp } from '../context/AppContext';
import { useSales } from '../context/salesContext';
import { salesService } from '../services/salesService';
import '../components/sales/sales.css';

// What each kind of draft is called, where it opens and what approving it does.
const TYPES = {
  proposal: { label: 'Proposal', path: 'proposals' },
  email: { label: 'Email', path: 'emails' },
  review: { label: 'Deal review', path: 'reviews' },
};
const pathOf = (item) => `/sales/${TYPES[item.item_type].path}/${item.item_id}`;
const consequence = (item) =>
  item.item_type === 'review' ? 'Approving saves it to the company brain, where the agent will use it.' : undefined;

const FILTERS = ['pending', 'approved', 'rejected', 'all'];
const LABELS = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected', withdrawn: 'Replaced', all: 'All' };

export default function Approvals() {
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState('pending');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [dialog, setDialog] = useState(null); // { type: 'approve' | 'reject', item }
  const { addToast } = useApp();
  const { refreshSummary } = useSales();

  const load = useCallback(
    () =>
      salesService.listApprovals().then(
        (data) => {
          setItems(data);
          setError('');
        },
        (e) => setError(errorText(e)),
      ),
    [],
  );

  useEffect(() => {
    load();
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
  }, [load]);

  const after = (message) => {
    setDialog(null);
    addToast(message, 'success');
    refreshSummary();
    return load();
  };

  const approve = (item) =>
    salesService.approve(item.id, item.revision).then(() =>
      after(
        item.item_type === 'review'
          ? 'Saved to the company brain.'
          : `Approved. Send it to ${item.company_name}, then mark it as sent.`,
      ),
    );


  const approveNow = (item) => {
    setBusyId(item.id);
    setError('');
    approve(item)
      .catch(async (e) => {
        await load(); // the draft may have changed since this list was loaded
        setError(errorText(e));
      })
      .finally(() => setBusyId(null));
  };

  const shown = items?.filter((a) => filter === 'all' || a.status === filter) ?? [];
  const pending = items?.filter((a) => a.status === 'pending').length ?? 0;

  return (
    <div className="page-container">
      <div className="sales-header">
        <div>
          <h1>Founder Approval Center</h1>
          <p>Drafts from your agents wait here. Nothing is sent: you send emails and proposals yourself.</p>
        </div>
        <div className="sales-header-actions">
          {FILTERS.map((f) => (
            <button key={f} type="button" className={`sales-btn ${filter === f ? 'selected' : ''}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {LABELS[f]}
              {f === 'pending' && ` (${pending})`}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="sales-error sales-banner" role="alert">
          <span>{error}</span>
          <button type="button" className="sales-btn" onClick={load}>Try again</button>
        </div>
      )}

      {items === null && !error && <p className="sales-muted">Loading…</p>}
      {items !== null && shown.length === 0 && (
        <div className="dashboard-card">
          <p className="sales-text">
            {filter === 'pending' ? 'Nothing is waiting for you.' : 'Nothing here yet.'} Proposals, follow-up emails and
            deal reviews appear here when they are drafted from <Link to="/sales">Sales</Link>.
          </p>
        </div>
      )}

      <div className="approval-list">
        {shown.map((item) => (
          <article key={item.id} className={`dashboard-card approval-card ${item.status}`}>
            <div className="approval-top">
              <div>
                <span className="chip">{TYPES[item.item_type].label}</span>
                <span className="sales-muted"> From the CRO Agent</span>
              </div>
              <div className="approval-top">
                {item.item_type === 'proposal' && <strong>{formatINR(item.amount_inr)}</strong>}
                <span className={`status-chip ${item.status}`}>{LABELS[item.status]}</span>
              </div>
            </div>

            <h2>
              <Link to={pathOf(item)}>
                {item.item_type === 'review' ? item.title : `${item.company_name}: ${item.title}`}
                {item.version !== null && ` (v${item.version})`}
              </Link>
            </h2>
            <p className="sales-text">{item.preview}</p>

            {item.blockers.map((b) => <p key={b} className="sales-error">{b}</p>)}
            {item.warnings.map((w) => <p key={w} className="sales-warning">{w}</p>)}
            {item.note && <p className="sales-muted">Note: {item.note}</p>}

            <div className="approval-footer">
              <span className="sales-muted">
                Queued {formatDateTime(item.created_at)}
                {item.decided_at && ` · Decided ${formatDateTime(item.decided_at)}`}
              </span>
              <div className="sales-header-actions">
                <Link to={pathOf(item)} className="sales-btn">
                  {item.status === 'pending' ? 'Review and edit' : 'Open'}
                </Link>
                {item.status === 'pending' && (
                  <>
                    <button type="button" className="sales-btn danger-outline" onClick={() => setDialog({ type: 'reject', item })}>
                      <X size={14} /> Reject
                    </button>
                    <button
                      type="button"
                      className="ai-action-btn sales-primary"
                      disabled={busyId === item.id || item.blockers.length > 0}
                      title={item.blockers.join(' ') || undefined}
                      onClick={() => (item.warnings.length ? setDialog({ type: 'approve', item }) : approveNow(item))}
                    >
                      <Check size={14} /> Approve
                    </button>
                  </>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {dialog?.type === 'approve' && (
        <ApproveModal
          what={TYPES[dialog.item.item_type].label.toLowerCase()}
          consequence={consequence(dialog.item)}
          company={dialog.item.company_name}
          warnings={dialog.item.warnings}
          onClose={() => { setDialog(null); load(); }}
          onConfirm={() => approve(dialog.item)}
        />
      )}
      {dialog?.type === 'reject' && (
        <RejectModal
          what={TYPES[dialog.item.item_type].label.toLowerCase()}
          company={dialog.item.company_name}
          onClose={() => { setDialog(null); load(); }}
          onConfirm={(note) => salesService.reject(dialog.item.id, dialog.item.revision, note).then(() => after('Rejected'))}
        />
      )}
    </div>
  );
}
