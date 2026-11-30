import { useState } from 'react';
import Modal from './Modal';

const COPY = {
  won: { label: 'What won it? (optional)', placeholder: 'Fast proposal, referral, price…', button: 'Mark as won' },
  lost: { label: 'Why was it lost? (optional)', placeholder: 'Price, timeline, chose another company…', button: 'Mark as lost' },
};

export default function CloseDealModal({ companyName, outcome, onConfirm, onClose }) {
  const [reason, setReason] = useState('');
  const copy = COPY[outcome];

  const submit = (e) => {
    e.preventDefault();
    onConfirm(reason.trim() || null);
  };

  return (
    <Modal title={`Mark ${companyName} as ${outcome}`} onClose={onClose}>
      <form onSubmit={submit} className="sales-form">
        <label>
          {copy.label}
          <textarea
            rows="3"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={copy.placeholder}
            maxLength="1000"
            autoFocus
          />
        </label>
        <span className="sales-muted">
          The agent then writes a deal review for you to approve. Leave the reason empty to see what it concludes from
          your records alone.
        </span>
        <div className="sales-form-actions">
          <button type="button" className="sales-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className={outcome === 'lost' ? 'sales-btn danger' : 'ai-action-btn sales-primary'}>
            {copy.button}
          </button>
        </div>
      </form>
    </Modal>
  );
}
