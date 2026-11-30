import { useState } from 'react';
import Modal from './Modal';

export default function FollowUpModal({ company, onConfirm, onClose }) {
  const [instruction, setInstruction] = useState('');

  const submit = (e) => {
    e.preventDefault();
    onConfirm(instruction.trim() || null);
  };

  return (
    <Modal title={`Draft a follow-up to ${company}`} onClose={onClose}>
      <form onSubmit={submit} className="sales-form">
        <label>
          What should it do? (optional)
          <input
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            maxLength="300"
            placeholder="For example: ask whether they had time to read the proposal"
            autoFocus
          />
        </label>
        <span className="sales-muted">The draft goes to Approvals. You send it yourself.</span>
        <div className="sales-form-actions">
          <button type="button" className="sales-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="ai-action-btn sales-primary">Draft email</button>
        </div>
      </form>
    </Modal>
  );
}
