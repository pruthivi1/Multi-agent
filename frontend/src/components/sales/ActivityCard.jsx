import { useState } from 'react';
import { salesService } from '../../services/salesService';
import { errorText, formatDateTime } from './salesUtils';

const TYPES = ['call', 'email', 'meeting', 'note'];
const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);

export default function ActivityCard({ lead, onLogged }) {
  const [type, setType] = useState('call');
  const [summary, setSummary] = useState('');
  const [when, setWhen] = useState(''); // datetime-local value, in this computer's time
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!summary.trim()) {
      setError('Write what happened.');
      return;
    }
    const occurred = when ? new Date(when) : null;
    if (occurred && occurred > new Date()) {
      setError("The time can't be in the future.");
      return;
    }
    setSaving(true);
    setError('');
    const body = { type, summary: summary.trim() };
    if (occurred) body.occurred_at = occurred.toISOString(); // sent as UTC
    salesService
      .logInteraction(lead.id, body)
      .then(
        () => {
          setSummary('');
          setWhen('');
          return onLogged();
        },
        (err) => setError(errorText(err)),
      )
      .finally(() => setSaving(false));
  };

  return (
    <section className="dashboard-card">
      <h2 className="card-title-text">Activity</h2>
      <form onSubmit={submit} className="sales-form">
        <div className="sales-form-grid">
          <label>
            Type
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {TYPES.map((t) => <option key={t} value={t}>{capitalise(t)}</option>)}
            </select>
          </label>
          <label>
            When (blank means now)
            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
          </label>
        </div>
        <label>
          What happened
          <textarea rows="2" value={summary} onChange={(e) => setSummary(e.target.value)} required />
        </label>
        {type === 'note' && <span className="sales-muted">A note does not count as contacting the lead.</span>}
        {error && <p className="sales-error">{error}</p>}
        <div className="sales-form-actions">
          <button type="submit" className="ai-action-btn sales-primary" disabled={saving}>
            {saving ? 'Saving…' : `Log ${type}`}
          </button>
        </div>
      </form>

      {lead.interactions.length === 0 ? (
        <p className="sales-muted">Nothing logged yet.</p>
      ) : (
        <ol className="timeline">
          {lead.interactions.map((item) => (
            <li key={item.id}>
              <div className="timeline-meta">
                <span className="chip">{capitalise(item.type)}</span>
                <time dateTime={item.occurred_at}>{formatDateTime(item.occurred_at)}</time>
              </div>
              <p>{item.summary}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
