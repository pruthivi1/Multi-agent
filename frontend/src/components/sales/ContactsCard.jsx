import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import ConfirmModal from './ConfirmModal';
import { salesService } from '../../services/salesService';
import { errorText, externalUrl } from './salesUtils';

const EMPTY = { name: '', role: '', email: '', linkedin_url: '', is_decision_maker: false };

export default function ContactsCard({ lead, onChanged }) {
  const [form, setForm] = useState(null); // null while the add form is closed
  const [removing, setRemoving] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (name) => (e) =>
    setForm((f) => ({ ...f, [name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Enter a name.');
      return;
    }
    setSaving(true);
    setError('');
    const body = {
      name: form.name.trim(),
      role: form.role.trim() || null,
      email: form.email.trim() || null,
      linkedin_url: form.linkedin_url.trim() || null,
      is_decision_maker: form.is_decision_maker,
    };
    salesService
      .addContact(lead.id, body)
      .then(
        () => {
          setForm(null);
          return onChanged();
        },
        (err) => setError(errorText(err)),
      )
      .finally(() => setSaving(false));
  };

  return (
    <section className="dashboard-card">
      <div className="card-header-row">
        <h2 className="card-title-text">Contacts</h2>
        {!form && (
          <button type="button" className="sales-btn" onClick={() => setForm(EMPTY)}>
            <Plus size={14} /> Add
          </button>
        )}
      </div>

      {lead.contacts.length === 0 && !form && <p className="sales-muted">No contacts yet.</p>}
      <ul className="contact-list">
        {lead.contacts.map((c) => (
          <li key={c.id}>
            <div>
              <strong>{c.name}</strong>
              {c.is_decision_maker && <span className="chip">Decision maker</span>}
              <div className="sales-muted">{[c.role, c.email].filter(Boolean).join(' · ')}</div>
              {externalUrl(c.linkedin_url) && (
                <a href={externalUrl(c.linkedin_url)} target="_blank" rel="noreferrer noopener">LinkedIn</a>
              )}
            </div>
            <button
              type="button"
              className="sales-icon-btn"
              onClick={() => setRemoving(c)}
              aria-label={`Remove ${c.name}`}
            >
              <Trash2 size={14} />
            </button>
          </li>
        ))}
      </ul>

      {form && (
        <form onSubmit={submit} className="sales-form">
          <label>Name *<input value={form.name} onChange={set('name')} maxLength="200" autoFocus required /></label>
          <label>Role<input value={form.role} onChange={set('role')} maxLength="200" /></label>
          <label>Email<input type="email" value={form.email} onChange={set('email')} maxLength="200" /></label>
          <label>LinkedIn URL<input value={form.linkedin_url} onChange={set('linkedin_url')} maxLength="500" /></label>
          <label className="sales-check">
            <input type="checkbox" checked={form.is_decision_maker} onChange={set('is_decision_maker')} />
            Decision maker
          </label>
          {error && <p className="sales-error">{error}</p>}
          <div className="sales-form-actions">
            <button type="button" className="sales-btn" onClick={() => { setForm(null); setError(''); }}>Cancel</button>
            <button type="submit" className="ai-action-btn sales-primary" disabled={saving}>Save contact</button>
          </div>
        </form>
      )}

      {removing && (
        <ConfirmModal
          title="Remove contact"
          message={`Remove ${removing.name} from ${lead.company_name}? This can't be undone.`}
          confirmLabel="Remove"
          onClose={() => setRemoving(null)}
          onConfirm={() =>
            salesService.deleteContact(lead.id, removing.id).then(() => {
              setRemoving(null);
              return onChanged();
            })
          }
        />
      )}
    </section>
  );
}
