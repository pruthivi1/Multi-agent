import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import PastProposalModal from './PastProposalModal';
import { PROPOSAL_STATUS, formatDateTime, formatINR } from './salesUtils';
import { useApp } from '../../context/AppContext';
import { salesService } from '../../services/salesService';

export default function ProposalsCard({ lead, onChanged }) {
  const [recording, setRecording] = useState(false);
  const { addToast } = useApp();

  const record = (body) =>
    salesService.recordProposal(lead.id, body).then((saved) => {
      setRecording(false);
      addToast(`Recorded as version ${saved.version}`, 'success');
      return onChanged();
    });

  return (
    <section className="dashboard-card">
      <div className="card-header-row">
        <h2 className="card-title-text">Proposals</h2>
        <button type="button" className="sales-btn" onClick={() => setRecording(true)}>
          <Plus size={14} /> Record a past one
        </button>
      </div>

      {lead.proposals.length === 0 && (
        <p className="sales-muted">None yet. Draft one below, or record one you already sent.</p>
      )}
      <ul className="contact-list">
        {lead.proposals.map((p) => (
          <li key={p.id}>
            <div>
              <Link to={`/sales/proposals/${p.id}`}>
                <strong>Version {p.version}: {p.title}</strong>
              </Link>
              <div className="sales-muted">
                {formatINR(p.amount_inr)} · {p.sent_at ? `Sent ${formatDateTime(p.sent_at)}` : `Drafted ${formatDateTime(p.created_at)}`}
                {p.recorded && ' · recorded by you'}
              </div>
            </div>
            <span className={`status-chip ${p.status}`}>{PROPOSAL_STATUS[p.status]}</span>
          </li>
        ))}
      </ul>

      {recording && (
        <PastProposalModal company={lead.company_name} onSave={record} onClose={() => setRecording(false)} />
      )}
    </section>
  );
}
