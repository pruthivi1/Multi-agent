// src/pages/AIAssistant.jsx
// The AI Assistant, switched to the CRO agent.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Send, Square, Trash2 } from 'lucide-react';
import ConfirmModal from '../components/sales/ConfirmModal';
import Markdown from '../components/sales/Markdown';
import { formatDate } from '../components/sales/salesUtils';
import { useSales } from '../context/salesContext';
import { chatStore } from '../services/chatStore';
import '../components/sales/sales.css';

const SUGGESTIONS = [
  'Which leads should I focus on today?',
  'What is waiting for my approval?',
  'Which proposals or follow-ups are overdue?',
  'What have we learned from deals we lost?',
];
const DRAFTING = ['draft_follow_up', 'draft_proposal'];

// A local model can be silent for minutes while it reasons, so show that time is passing.
function Waiting({ since, thinking }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.round((now - since) / 1000));
  return (
    <p className="sales-muted">
      {thinking ? 'Thinking' : 'Waiting for the model'}… {seconds}s
      {seconds > 30 && ' · A local model can take a few minutes. You can leave this page and come back.'}
    </p>
  );
}

function Reply({ message }) {
  return (
    <div className="chat-message assistant">
      {message.tools.length > 0 && (
        <ul className="chat-tools">
          {message.tools.map((t, i) => (
            <li key={i} className={t.ok ? undefined : 'refused'}>
              {t.ok ? '' : 'Not done: '}
              {t.summary}
            </li>
          ))}
        </ul>
      )}
      {message.text && <Markdown text={message.text} italics />}
      {message.pending && !message.text && <Waiting since={message.startedAt} thinking={message.thinking} />}
      {message.error && <p className="sales-error">{message.error}</p>}
      {message.tools.some((t) => t.ok && DRAFTING.includes(t.name)) && (
        <p className="sales-muted">
          Drafts appear in <Link to="/approvals">Approvals</Link> when they are ready.
        </p>
      )}
    </div>
  );
}

export default function AIAssistant() {
  const { conversationId, messages, chats, busy, error } = useSyncExternalStore(
    chatStore.subscribe,
    chatStore.getSnapshot,
  );
  const [input, setInput] = useState('');
  const [removing, setRemoving] = useState(false);
  const [params, setParams] = useSearchParams();
  const { refreshSummary } = useSales();
  const end = useRef(null);
  const asked = params.get('q'); // a question typed on the Home page

  useEffect(() => {
    chatStore.start();
  }, []);

  useEffect(() => {
    if (!asked) return;
    chatStore.send(asked);
    setParams({}, { replace: true });
  }, [asked, setParams]);

  // The agent may have moved a lead or set a reminder.
  useEffect(() => {
    if (!busy) refreshSummary();
  }, [busy, refreshSummary]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [messages]);

  const send = (text) => {
    if (busy || !text.trim()) return;
    chatStore.send(text);
    setInput('');
  };

  return (
    <div className="page-container">
      <div className="sales-header">
        <div>
          <h1>CRO Agent</h1>
          <p>
            Ask about your pipeline, or tell it to research a lead, draft an email or set a reminder. It never sends
            anything.
          </p>
        </div>
        <div className="sales-header-actions">
          {chats.length > 0 && (
            <select
              className="stage-select chat-picker"
              aria-label="Past chats"
              value={conversationId ?? ''}
              disabled={busy}
              onChange={(e) => chatStore.open(Number(e.target.value) || null)}
            >
              <option value="">New chat</option>
              {chats.map((c) => (
                <option key={c.id} value={c.id}>
                  {formatDate(c.updated_at)} · {c.title}
                </option>
              ))}
            </select>
          )}
          <button type="button" className="sales-btn" onClick={() => chatStore.newChat()} disabled={busy || messages.length === 0}>
            <Plus size={14} /> New chat
          </button>
          {conversationId && (
            <button type="button" className="sales-btn danger-outline" onClick={() => setRemoving(true)} disabled={busy}>
              <Trash2 size={14} /> Delete
            </button>
          )}
        </div>
      </div>

      <section className="dashboard-card chat-card">
        <div className="chat-messages" aria-live="polite">
          {error && (
            <div className="sales-error sales-banner" role="alert">
              <span>{error}</span>
              <button type="button" className="sales-btn" onClick={() => chatStore.start()}>Try again</button>
            </div>
          )}
          {messages.length === 0 && !error && (
            <>
              <p className="sales-muted">
                Your local model answers first. Notes and calls it reads have email addresses, phone numbers and contact
                names removed. Chats are saved on this computer.
              </p>
              <div className="chat-suggestions">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" className="sales-btn" onClick={() => send(s)} disabled={busy}>
                    {s}
                  </button>
                ))}
              </div>
            </>
          )}
          {messages.map((m) =>
            m.role === 'user' ? (
              <div key={m.id} className="chat-message user">{m.text}</div>
            ) : (
              <Reply key={m.id} message={m} />
            ),
          )}
          <div ref={end} />
        </div>

        <form
          className="chat-input"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <textarea
            rows="2"
            aria-label="Message to the CRO agent"
            placeholder="Which leads should I focus on today?"
            value={input}
            maxLength="4000"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
          />
          {busy ? (
            <button type="button" className="sales-btn" onClick={chatStore.stop}>
              <Square size={14} /> Stop
            </button>
          ) : (
            <button type="submit" className="ai-action-btn sales-primary" disabled={!input.trim()}>
              <Send size={15} /> Send
            </button>
          )}
        </form>
      </section>

      {removing && (
        <ConfirmModal
          title="Delete chat"
          message="Delete this conversation? Anything the agent changed or drafted stays. This can't be undone."
          confirmLabel="Delete chat"
          onClose={() => setRemoving(false)}
          onConfirm={() => chatStore.remove(conversationId).then(() => setRemoving(false))}
        />
      )}
    </div>
  );
}
