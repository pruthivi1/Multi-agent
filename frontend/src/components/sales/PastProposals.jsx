import { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import ConfirmModal from './ConfirmModal';
import { errorText, formatDateTime } from './salesUtils';
import { salesService } from '../../services/salesService';
import './sales.css';

/** Past proposals the agent copies the structure and tone of. */
export default function PastProposals() {
  const [items, setItems] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(null);

  const load = useCallback(
    () =>
      salesService.listTemplates().then(
        (data) => {
          setItems(data);
          setError('');
        },
        (e) => setError(errorText(e)),
      ),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  const add = (e) => {
    e.preventDefault();
    if (!title.trim() || content.trim().length < 20) {
      setError('Give it a name and paste at least a few lines.');
      return;
    }
    setSaving(true);
    setError('');
    salesService
      .addTemplate({ title: title.trim(), content: content.trim() })
      .then(
        () => {
          setTitle('');
          setContent('');
          return load();
        },
        (err) => setError(errorText(err)),
      )
      .finally(() => setSaving(false));
  };

  return (
    <div className="dashboard-card past-proposals">
      <h2 className="card-title-text">Past proposals</h2>
      <p className="sales-muted company-intro">
        The agent follows the structure and tone of the two newest. Prices, email addresses and phone numbers are removed
        before it reads them. Remove client names yourself when you paste one.
      </p>

      {items?.length === 0 && <p className="sales-muted">None saved yet.</p>}
      <ul className="contact-list">
        {items?.map((t) => (
          <li key={t.id}>
            <details>
              <summary>
                <strong>{t.title}</strong> <span className="sales-muted">added {formatDateTime(t.created_at)}</span>
              </summary>
              <p className="sales-text notes">{t.content}</p>
            </details>
            <button type="button" className="sales-icon-btn" onClick={() => setRemoving(t)} aria-label={`Remove ${t.title}`}>
              <Trash2 size={14} />
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={add} className="sales-form company-form">
        <label>Name<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength="200" /></label>
        <label>
          Proposal text
          <textarea rows="5" value={content} onChange={(e) => setContent(e.target.value)} maxLength="50000" />
        </label>
        {error && <p className="sales-error" role="alert">{error}</p>}
        <div className="sales-form-actions">
          <button type="submit" className="ai-action-btn sales-primary" disabled={saving}>Add past proposal</button>
        </div>
      </form>

      {removing && (
        <ConfirmModal
          title="Remove past proposal"
          message={`Remove "${removing.title}"? This can't be undone.`}
          confirmLabel="Remove"
          onClose={() => setRemoving(null)}
          onConfirm={() =>
            salesService.deleteTemplate(removing.id).then(() => {
              setRemoving(null);
              return load();
            })
          }
        />
      )}
    </div>
  );
}
