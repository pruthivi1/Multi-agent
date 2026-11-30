import { useState } from 'react';
import Modal from './Modal';
import { errorText } from './salesUtils';

export default function ConfirmModal({ title, message, confirmLabel, tone = 'danger', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const confirm = () => {
    setBusy(true);
    setError('');
    onConfirm().catch((e) => {
      setError(errorText(e));
      setBusy(false);
    });
  };

  return (
    <Modal title={title} onClose={onClose}>
      <p className="sales-text">{message}</p>
      {error && <p className="sales-error">{error}</p>}
      <div className="sales-form-actions">
        <button type="button" className="sales-btn" onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={tone === 'danger' ? 'sales-btn danger' : 'ai-action-btn sales-primary'}
          onClick={confirm}
          disabled={busy}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
