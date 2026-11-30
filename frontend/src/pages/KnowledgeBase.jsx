// src/pages/KnowledgeBase.jsx
// The company brain: what the agents can look up about earlier deals.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import ConfirmModal from '../components/sales/ConfirmModal';
import KnowledgeModal from '../components/sales/KnowledgeModal';
import Markdown from '../components/sales/Markdown';
import { KNOWLEDGE_KINDS, errorText, formatDate } from '../components/sales/salesUtils';
import { useApp } from '../context/AppContext';
import { salesService } from '../services/salesService';
import '../components/sales/sales.css';

export default function KnowledgeBase() {
  const [entries, setEntries] = useState(null);
  const [kind, setKind] = useState(''); // '' means every kind
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState(''); // the question the shown results answer
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(null); // { type: 'edit' | 'remove', entry }
  const { addToast } = useApp();

  const load = useCallback(() => {
    const filter = kind || undefined;
    const request = searched ? salesService.searchKnowledge(searched, filter) : salesService.listKnowledge(filter);
    return request.then(
      (data) => {
        setEntries(data);
        setError('');
      },
      (e) => setError(errorText(e)),
    );
  }, [kind, searched]);

  useEffect(() => {
    load();
  }, [load]);

  const search = (e) => {
    e.preventDefault();
    const text = query.trim();
    if (text.length === 1) return;
    setSearched(text);
  };

  const clear = () => {
    setQuery('');
    setSearched('');
  };

  const save = (body) => {
    const { entry } = dialog;
    const request = entry ? salesService.updateKnowledge(entry.id, body) : salesService.addKnowledge(body);
    return request.then(() => {
      setDialog(null);
      addToast('Saved to the company brain', 'success');
      return load();
    });
  };

  return (
    <div className="page-container">
      <div className="sales-header">
        <div>
          <h1>Company Knowledge Base</h1>
          <p>Win and loss notes, objection answers, case studies, offers and past proposals. The agent looks these up.</p>
        </div>
        <button type="button" className="ai-action-btn sales-primary" onClick={() => setDialog({ type: 'edit' })}>
          <Plus size={16} /> Add entry
        </button>
      </div>

      <div className="sales-header-actions">
        <form onSubmit={search} className="sales-header-actions">
          <label className="sales-search">
            <Search size={15} />
            <input
              type="search"
              placeholder="Ask, e.g. client says too expensive"
              aria-label="Search the company brain"
              value={query}
              maxLength="500"
              onChange={(e) => {
                setQuery(e.target.value);
                if (!e.target.value) setSearched('');
              }}
            />
          </label>
          <button type="submit" className="sales-btn">Search</button>
        </form>
        {[['', 'All'], ...Object.entries(KNOWLEDGE_KINDS)].map(([id, label]) => (
          <button key={id} type="button" className={`sales-btn ${kind === id ? 'selected' : ''}`} aria-pressed={kind === id} onClick={() => setKind(id)}>
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="sales-error sales-banner" role="alert">
          <span>{error}</span>
          <button type="button" className="sales-btn" onClick={load}>Try again</button>
        </div>
      )}
      {entries === null && !error && <p className="sales-muted">Loading…</p>}

      {searched && entries && (
        <p className="sales-muted" aria-live="polite">
          {entries.length === 0
            ? 'Nothing close enough was found.'
            : `${entries.length} found, closest first, matched by ${entries[0].matched_by ?? 'words'}.`}{' '}
          {entries[0]?.matched_by === 'words' && 'Start LM Studio’s server to search by meaning. '}
          <button type="button" className="link-button" onClick={clear}>Show everything</button>
        </p>
      )}
      {!searched && entries?.length === 0 && (
        <div className="dashboard-card">
          <p className="sales-text">
            Nothing here yet. Add an entry, or close a deal in <Link to="/sales">Sales</Link> and approve its review.
          </p>
        </div>
      )}

      <div className="knowledge-grid">
        {entries?.map((entry) => (
          <article key={entry.id} className="dashboard-card knowledge-card">
            <div className="approval-top">
              <span className="chip">{KNOWLEDGE_KINDS[entry.kind] ?? entry.kind}</span>
              <span className="sales-muted">{formatDate(entry.created_at)}</span>
            </div>
            <h2>{entry.title}</h2>
            <details>
              <summary className="sales-muted">{entry.content.replace(/^#+\s*/gm, '').slice(0, 160)}{entry.content.length > 160 ? '…' : ''}</summary>
              <Markdown text={entry.content} />
            </details>
            <div className="approval-footer">
              <span className="sales-muted">
                {entry.company_name && <Link to={`/sales/leads/${entry.lead_id}`}>{entry.company_name}</Link>}
              </span>
              <span>
                <button type="button" className="sales-icon-btn" onClick={() => setDialog({ type: 'edit', entry })} aria-label={`Edit ${entry.title}`}>
                  <Pencil size={14} />
                </button>
                <button type="button" className="sales-icon-btn" onClick={() => setDialog({ type: 'remove', entry })} aria-label={`Remove ${entry.title}`}>
                  <Trash2 size={14} />
                </button>
              </span>
            </div>
          </article>
        ))}
      </div>

      {dialog?.type === 'edit' && (
        <KnowledgeModal entry={dialog.entry} defaultKind={kind || undefined} onSave={save} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'remove' && (
        <ConfirmModal
          title="Remove entry"
          message={`Remove "${dialog.entry.title}" from the company brain? This can't be undone.`}
          confirmLabel="Remove"
          onClose={() => setDialog(null)}
          onConfirm={() =>
            salesService.deleteKnowledge(dialog.entry.id).then(() => {
              setDialog(null);
              return load();
            })
          }
        />
      )}
    </div>
  );
}
