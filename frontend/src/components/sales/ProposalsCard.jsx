import { Link } from 'react-router-dom';
import { PROPOSAL_STATUS, formatDateTime, formatINR } from './salesUtils';

export default function ProposalsCard({ proposals }) {
  return (
    <section className="dashboard-card">
      <h2 className="card-title-text">Proposals</h2>
      <ul className="contact-list">
        {proposals.map((p) => (
          <li key={p.id}>
            <div>
              <Link to={`/sales/proposals/${p.id}`}>
                <strong>Version {p.version}: {p.title}</strong>
              </Link>
              <div className="sales-muted">
                {formatINR(p.amount_inr)} · {p.sent_at ? `Sent ${formatDateTime(p.sent_at)}` : `Drafted ${formatDateTime(p.created_at)}`}
              </div>
            </div>
            <span className={`status-chip ${p.status}`}>{PROPOSAL_STATUS[p.status]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
