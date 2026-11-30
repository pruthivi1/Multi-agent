import { Link, useNavigate } from 'react-router-dom';
import { STAGES, contactAge, formatDate, formatINR } from './salesUtils';

export default function LeadCard({ lead, onMove }) {
  const navigate = useNavigate();
  const path = `/sales/leads/${lead.id}`;
  const age = contactAge(lead);

  return (
    <article
      className={`lead-card${lead.is_stale ? ' stale' : ''}`}
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/plain', String(lead.id))}
      onClick={() => navigate(path)}
    >
      <div className="lead-card-top">
        <Link to={path} className="lead-card-name" draggable={false} onClick={(e) => e.stopPropagation()}>
          {lead.company_name}
        </Link>
        {lead.fit_score !== null && (
          <span className="fit-pill" title="Fit score out of 100">{lead.fit_score}</span>
        )}
      </div>
      <div className="lead-card-value">{formatINR(lead.deal_value_inr)}</div>
      {age && <div className="lead-card-age">{age}</div>}
      {lead.follow_up_due && <div className="lead-card-due">Reminder due</div>}
      {!lead.follow_up_due && lead.next_follow_up_at && lead.days_since_contact !== null && (
        <div className="lead-card-age">Reminder {formatDate(lead.next_follow_up_at)}</div>
      )}
      {lead.stage === 'lost' && lead.lost_reason && <div className="lead-card-age">{lead.lost_reason}</div>}
      <select
        className="lead-card-move"
        aria-label={`Move ${lead.company_name} to another stage`}
        value={lead.stage}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => onMove(lead, e.target.value)}
      >
        {STAGES.map((s) => (
          <option key={s.id} value={s.id}>{s.id === lead.stage ? `In ${s.label}` : `Move to ${s.label}`}</option>
        ))}
      </select>
    </article>
  );
}
