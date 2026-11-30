import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import ActivityCard from '../components/sales/ActivityCard';
import ConfirmModal from '../components/sales/ConfirmModal';
import ContactsCard from '../components/sales/ContactsCard';
import LeadFormModal from '../components/sales/LeadFormModal';
import LostReasonModal from '../components/sales/LostReasonModal';
import AgentPanel from '../components/sales/AgentPanel';
import ProposalsCard from '../components/sales/ProposalsCard';
import EmailsCard from '../components/sales/EmailsCard';
import ReminderField from '../components/sales/ReminderField';
import { STAGES, contactAge, errorText, externalUrl, formatDateTime, formatINR, stageLabel } from '../components/sales/salesUtils';
import { useApp } from '../context/AppContext';
import { useSales } from '../context/salesContext';
import { salesService } from '../services/salesService';
import '../components/sales/sales.css';

function LeadView({ id }) {
  const [lead, setLead] = useState(null);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(null); // 'edit' | 'lost' | 'delete'
  const { refreshSummary } = useSales();
  const { addToast } = useApp();
  const navigate = useNavigate();

  const load = useCallback(
    () =>
      salesService.getLead(id).then(
        (data) => {
          setLead(data);
          setError('');
        },
        (e) => setError(errorText(e)),
      ),
    [id],
  );

  const reload = useCallback(() => Promise.all([load(), refreshSummary()]), [load, refreshSummary]);

  useEffect(() => {
    load();
  }, [load]);

  // A run's result changes the lead, so show it as running until the reload arrives.
  const runStarted = useCallback((field, task) => setLead((l) => ({ ...l, [field]: task })), []);

  const move = (stage, lostReason) => {
    if (stage === 'lost' && !lostReason) {
      setDialog('lost');
      return;
    }
    const patch = lostReason ? { stage, lost_reason: lostReason } : { stage };
    salesService.updateLead(lead.id, patch).then(
      (updated) => {
        setLead(updated);
        refreshSummary();
        addToast(`Moved to ${stageLabel(stage)}`, 'success');
      },
      (e) => addToast(errorText(e), 'warning'),
    );
  };

  const back = (
    <Link to="/sales" className="back-link">
      <ArrowLeft size={15} /> Pipeline
    </Link>
  );

  if (!lead) {
    return (
      <div className="page-container">
        {back}
        {error ? (
          <div className="sales-error sales-banner" role="alert">
            <span>{error}</span>
            <button type="button" className="sales-btn" onClick={load}>Try again</button>
          </div>
        ) : (
          <p className="sales-muted">Loading lead…</p>
        )}
      </div>
    );
  }

  const website = externalUrl(lead.website);
  const facts = [
    ['Deal value', formatINR(lead.deal_value_inr)],
    ['Fit score', lead.fit_score === null ? 'Not scored' : `${lead.fit_score} / 100`],
    ['Contact', lead.contact_name],
    ['Email', lead.email],
    [
      'Website',
      website ? <a href={website} target="_blank" rel="noreferrer noopener">{lead.website}</a> : lead.website,
    ],
    ['Industry', lead.industry],
    ['Source', lead.source],
    ['Added', formatDateTime(lead.created_at)],
    ['Last contact', lead.last_contact_at ? formatDateTime(lead.last_contact_at) : 'Never'],
  ];

  return (
    <div className="page-container">
      {back}
      <div className="sales-header">
        <div>
          <h1>{lead.company_name}</h1>
          <p className={lead.is_stale ? 'stale-text' : undefined}>
            {lead.is_stale ? `Needs follow-up · ${contactAge(lead)}` : contactAge(lead) || stageLabel(lead.stage)}
          </p>
        </div>
        <div className="sales-header-actions">
          <select className="stage-select" aria-label="Stage" value={lead.stage} onChange={(e) => move(e.target.value)}>
            {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <button type="button" className="sales-btn" onClick={() => setDialog('edit')}>
            <Pencil size={14} /> Edit
          </button>
          <button type="button" className="sales-btn danger-outline" onClick={() => setDialog('delete')}>
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>

      {error && <p className="sales-error" role="alert">{error}</p>}

      <div className="lead-detail-grid">
        <div className="lead-detail-column">
          <section className="dashboard-card">
            <h2 className="card-title-text">Lead</h2>
            <dl className="fact-list">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value || '—'}</dd>
                </div>
              ))}
            </dl>
            <ReminderField lead={lead} onChanged={reload} />
            {lead.stage === 'lost' && (
              <p className="sales-warning"><strong>Lost:</strong> {lead.lost_reason || 'No reason recorded'}</p>
            )}
            {lead.notes && <p className="sales-text notes">{lead.notes}</p>}
          </section>
          <ContactsCard lead={lead} onChanged={reload} />
        </div>

        <div className="lead-detail-column">
          {lead.proposals.length > 0 && <ProposalsCard proposals={lead.proposals} />}
          {lead.emails.length > 0 && <EmailsCard emails={lead.emails} />}
          <AgentPanel lead={lead} onStarted={runStarted} onFinished={reload} />
          <ActivityCard lead={lead} onLogged={reload} />
        </div>
      </div>

      {dialog === 'edit' && (
        <LeadFormModal
          lead={lead}
          onClose={() => setDialog(null)}
          onSaved={(updated) => {
            setLead(updated);
            setDialog(null);
            refreshSummary();
            addToast('Lead updated', 'success');
          }}
        />
      )}
      {dialog === 'lost' && (
        <LostReasonModal
          companyName={lead.company_name}
          onClose={() => setDialog(null)}
          onConfirm={(reason) => {
            setDialog(null);
            move('lost', reason);
          }}
        />
      )}
      {dialog === 'delete' && (
        <ConfirmModal
          title="Delete lead"
          message={`Delete ${lead.company_name} with its contacts, activity, research and drafts? This can't be undone.`}
          confirmLabel="Delete lead"
          onClose={() => setDialog(null)}
          onConfirm={() =>
            salesService.deleteLead(lead.id).then(() => {
              refreshSummary();
              addToast(`${lead.company_name} deleted`, 'success');
              navigate('/sales');
            })
          }
        />
      )}
    </div>
  );
}

export default function LeadDetail() {
  const { id } = useParams();
  // A new key per lead, so nothing carries over from the previous one.
  return <LeadView key={id} id={id} />;
}
