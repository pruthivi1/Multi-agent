import { useState } from 'react';
import Modal from './Modal';

export default function LostReasonModal({ companyName, onConfirm, onClose }) {
  const [reason, setReason] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (reason.trim()) onConfirm(reason.trim());
  };

  return (
    <Modal title={`Mark ${companyName} as lost`} onClose={onClose}>
      <form onSubmit={submit} className="sales-form">
        <label>
          Why was it lost?
          <textarea
            rows="3"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Price, timeline, chose another company…"
            autoFocus
            required
          />
        </label>
        <div className="sales-form-actions">
          <button type="button" className="sales-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="sales-btn danger" disabled={!reason.trim()}>Mark as lost</button>
        </div>
      </form>
    </Modal>
  );
}
