import { useState } from 'react';
import Modal from './Modal';
import { salesService } from '../../services/salesService';
import { errorText } from './salesUtils';

const TEXT_FIELDS = [
  { name: 'company_name', label: 'Company name *', max: 200 },
  { name: 'contact_name', label: 'Contact person', max: 200 },
  { name: 'email', label: 'Email', type: 'email', max: 200 },
  { name: 'website', label: 'Website', placeholder: 'example.com', max: 500 },
  { name: 'industry', label: 'Industry', max: 100 },
  { name: 'source', label: 'Source', placeholder: 'Referral, Tech Expo…', max: 100 },
];

/** Adds a lead, or edits one when `lead` is given. */
export default function LeadFormModal({ lead, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({
    company_name: lead?.company_name ?? '',
    contact_name: lead?.contact_name ?? '',
    email: lead?.email ?? '',
    website: lead?.website ?? '',
    industry: lead?.industry ?? '',
    source: lead?.source ?? '',
    deal_value_inr: lead?.deal_value_inr ?? '',
    notes: lead?.notes ?? '',
    lost_reason: lead?.lost_reason ?? '',
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const text = (name) => form[name].trim() || null;
    if (!text('company_name')) {
      setError('Enter the company name.');
      return;
    }
    const body = Object.fromEntries([...TEXT_FIELDS.map((f) => f.name), 'notes'].map((n) => [n, text(n)]));
    body.deal_value_inr = form.deal_value_inr === '' ? null : Number(form.deal_value_inr);
    if (lead?.stage === 'lost') body.lost_reason = text('lost_reason');

    setSaving(true);
    setError('');
    const request = lead ? salesService.updateLead(lead.id, body) : salesService.createLead(body);
    request.then(onSaved, (err) => {
      setError(errorText(err));
      setSaving(false);
    });
  };

  return (
    <Modal title={lead ? 'Edit lead' : 'Add lead'} onClose={onClose}>
      <form onSubmit={submit} className="sales-form">
        <div className="sales-form-grid">
          {TEXT_FIELDS.map((f) => (
            <label key={f.name}>
              {f.label}
              <input
                type={f.type || 'text'}
                value={form[f.name]}
                onChange={set(f.name)}
                maxLength={f.max}
                placeholder={f.placeholder}
                autoFocus={f.name === 'company_name'}
                required={f.name === 'company_name'}
              />
            </label>
          ))}
          <label>
            Deal value (₹)
            <input type="number" min="0" step="1" value={form.deal_value_inr} onChange={set('deal_value_inr')} />
          </label>
        </div>
        <label>
          Notes (the CRO agent reads these)
          <textarea rows="3" value={form.notes} onChange={set('notes')} />
        </label>
        {lead?.stage === 'lost' && (
          <label>
            Why was it lost?
            <textarea rows="2" value={form.lost_reason} onChange={set('lost_reason')} />
          </label>
        )}
        {error && <p className="sales-error">{error}</p>}
        <div className="sales-form-actions">
          <button type="button" className="sales-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="ai-action-btn" disabled={saving}>
            {saving ? 'Saving…' : lead ? 'Save changes' : 'Add lead'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
