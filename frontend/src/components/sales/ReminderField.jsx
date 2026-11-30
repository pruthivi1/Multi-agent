import { useState } from 'react';
import { salesService } from '../../services/salesService';
import { errorText, fromDateInput, toDateInput } from './salesUtils';

/** The date to follow up with this lead. Saved as soon as it changes. */
export default function ReminderField({ lead, onChanged }) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = (value) => {
    // A half-typed date reads as empty or as a year like 0002.
    if (value && value < '2000') return;
    setSaving(true);
    setError('');
    salesService
      .updateLead(lead.id, { next_follow_up_at: fromDateInput(value) })
      .then(onChanged, (e) => setError(errorText(e)))
      .finally(() => setSaving(false));
  };

  return (
    <>
      <div className="reminder-field">
        <label htmlFor="reminder">Follow up on</label>
        <span>
          <input
            id="reminder"
            type="date"
            key={lead.next_follow_up_at ?? 'none'}
            defaultValue={toDateInput(lead.next_follow_up_at)}
            onBlur={(e) => e.target.value !== toDateInput(lead.next_follow_up_at) && save(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            disabled={saving}
          />
          {lead.next_follow_up_at && (
            <button type="button" className="link-button" onClick={() => save('')} disabled={saving}>
              {' '}Clear
            </button>
          )}
        </span>
      </div>
      {lead.follow_up_due && <p className="sales-warning">Your reminder is due.</p>}
      {error && <p className="sales-error">{error}</p>}
    </>
  );
}
