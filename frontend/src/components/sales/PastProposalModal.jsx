import { useState } from 'react';
import Modal from './Modal';
import { errorText } from './salesUtils';

/** A proposal sent before it was in the app, entered with the date it was really sent. */
export default function PastProposalModal({ company, onSave, onClose }) {
  const [form, setForm] = useState({ title: '', amount: '', sent: '', content: '', activity: true });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const sent = form.sent ? new Date(form.sent) : null;
    const amount = form.amount === '' ? null : Number(form.amount);
    if (!form.title.trim() || !sent) {
      setError('Give it a title and the date you sent it.');
      return;
    }
    if (sent > new Date()) {
      setError("The date can't be in the future.");
      return;
    }
    if (amount !== null && (!Number.isInteger(amount) || amount < 0)) {
      setError('Enter the price in whole rupees.');
      return;
    }
    setSaving(true);
    setError('');
    onSave({
      title: form.title.trim(),
      amount_inr: amount,
      sent_at: sent.toISOString(), // sent as UTC
      content: form.content,
      add_to_activity: form.activity,
    }).catch((err) => {
      setError(errorText(err));
      setSaving(false);
    });
  };

  return (
    <Modal title={`Record a proposal sent to ${company}`} onClose={onClose}>
      <form onSubmit={submit} className="sales-form">
        <span className="sales-muted">
          For something you already sent. Deal reviews use the date to see how quickly it went out. The lead's stage does
          not change.
        </span>
        <label>Title *<input value={form.title} onChange={set('title')} maxLength="200" autoFocus required /></label>
        <div className="sales-form-grid">
          <label>Date and time sent *<input type="datetime-local" value={form.sent} onChange={set('sent')} required /></label>
          <label>Price (₹)<input type="number" min="0" step="1" value={form.amount} onChange={set('amount')} /></label>
        </div>
        <label>
          What it said (optional)
          <textarea rows="5" value={form.content} onChange={set('content')} maxLength="50000" />
        </label>
        <label className="sales-check">
          <input type="checkbox" checked={form.activity} onChange={set('activity')} />
          Also add it to the activity as an email (untick if you already logged that email)
        </label>
        {error && <p className="sales-error">{error}</p>}
        <div className="sales-form-actions">
          <button type="button" className="sales-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="ai-action-btn sales-primary" disabled={saving}>Record proposal</button>
        </div>
      </form>
    </Modal>
  );
}
