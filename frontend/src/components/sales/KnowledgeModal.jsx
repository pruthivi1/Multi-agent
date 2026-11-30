import { useState } from 'react';
import Modal from './Modal';
import { KNOWLEDGE_KINDS, errorText } from './salesUtils';

const HINTS = {
  objection: 'Title: what the client says. Text: how you answer it.',
  win_loss: 'What happened and what to do differently next time.',
  case_study: 'Who it was for, what you built and the result.',
  offer: 'Something you can offer, and when it fits.',
  proposal: 'A past proposal. The agent copies its structure and tone. Remove client names first.',
};

export default function KnowledgeModal({ entry, defaultKind, onSave, onClose }) {
  const [kind, setKind] = useState(entry?.kind ?? defaultKind ?? 'objection');
  const [title, setTitle] = useState(entry?.title ?? '');
  const [content, setContent] = useState(entry?.content ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim() || content.trim().length < 10) {
      setError('Give it a title and at least a sentence.');
      return;
    }
    setSaving(true);
    setError('');
    onSave({ kind, title: title.trim(), content: content.trim() }).catch((err) => {
      setError(errorText(err));
      setSaving(false);
    });
  };

  return (
    <Modal title={entry ? 'Edit entry' : 'Add to the company brain'} onClose={onClose}>
      <form onSubmit={submit} className="sales-form">
        <label>
          Kind
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            {Object.entries(KNOWLEDGE_KINDS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <span className="sales-muted">{HINTS[kind]}</span>
        <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength="200" autoFocus /></label>
        <label>Text<textarea rows="8" value={content} onChange={(e) => setContent(e.target.value)} maxLength="50000" /></label>
        {error && <p className="sales-error">{error}</p>}
        <div className="sales-form-actions">
          <button type="button" className="sales-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="ai-action-btn sales-primary" disabled={saving}>Save</button>
        </div>
      </form>
    </Modal>
  );
}
