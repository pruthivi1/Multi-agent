import { Link } from 'react-router-dom';
import { EMAIL_STATUS, formatDateTime } from './salesUtils';

const SHOWN = 4;

export default function EmailsCard({ emails }) {
  return (
    <section className="dashboard-card">
      <h2 className="card-title-text">Follow-up emails</h2>
      <ul className="contact-list">
        {emails.slice(0, SHOWN).map((e) => (
          <li key={e.id}>
            <div>
              <Link to={`/sales/emails/${e.id}`}>
                <strong>{e.subject}</strong>
              </Link>
              <div className="sales-muted">
                {e.sent_at ? `Sent ${formatDateTime(e.sent_at)}` : `Drafted ${formatDateTime(e.created_at)}`}
                {e.automatic && ' by the daily check'}
              </div>
            </div>
            <span className={`status-chip ${e.status}`}>{EMAIL_STATUS[e.status]}</span>
          </li>
        ))}
      </ul>
      {emails.length > SHOWN && <p className="sales-muted">{emails.length - SHOWN} older drafts not shown.</p>}
    </section>
  );
}
