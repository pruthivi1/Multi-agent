import { useState } from 'react';
import Modal from './Modal';
import { errorText } from './salesUtils';

export default function RejectModal({ what, company, onConfirm, onClose }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    onConfirm(note.trim() || null).catch((err) => {
      setError(errorText(err));
      setBusy(false);
    });
  };

  return (
    <Modal title={`Reject the ${what} for ${company}`} onClose={onClose}>
      <form onSubmit={submit} className="sales-form">
        <label>
          What needs to change? (optional)
          <textarea rows="3" value={note} onChange={(e) => setNote(e.target.value)} maxLength="1000" autoFocus />
        </label>
        <span className="sales-muted">The draft stays. Edit it to send it back to Approvals, or draft a new version.</span>
        {error && <p className="sales-error">{error}</p>}
        <div className="sales-form-actions">
          <button type="button" className="sales-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="sales-btn danger" disabled={busy}>Reject</button>
        </div>
      </form>
    </Modal>
  );
}
