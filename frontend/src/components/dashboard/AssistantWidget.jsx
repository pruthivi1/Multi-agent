// src/components/dashboard/AssistantWidget.jsx
// The Home page's assistant panel, showing the CRO agent's live pipeline facts.
import { useState } from 'react';
import { Sparkles, Check, Lightbulb, ArrowRight, Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatINR } from '../sales/salesUtils';
import { useSales } from '../../context/salesContext';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function nextStep(summary) {
  if (summary.pending_approvals) {
    return `Review ${plural(summary.pending_approvals, 'draft')} waiting in Approvals.`;
  }
  if (summary.due_reminders) return `You have ${plural(summary.due_reminders, 'reminder')} due.`;
  if (summary.stale_leads) {
    return `Follow up with ${plural(summary.stale_leads, 'lead')} not contacted for 3 or more days.`;
  }
  return 'Your pipeline is up to date.';
}

export default function AssistantWidget() {
  const [prompt, setPrompt] = useState('');
  const { summary, offline } = useSales();
  const navigate = useNavigate();

  const ask = (e) => {
    e.preventDefault();
    if (prompt.trim()) navigate(`/ai-assistant?q=${encodeURIComponent(prompt.trim())}`);
  };

  return (
    <div className="ai-assistant-card">
      <div className="ai-header-banner">
        <div className="ai-header-left">
          <div className="ai-avatar-circle">
            <Sparkles size={17} color="#FFFFFF" />
          </div>
          <div className="ai-title-wrap">
            <span className="ai-title">CRO Agent</span>
            <span className="ai-subtitle">Your sales assistant</span>
          </div>
        </div>
        {!offline && <span className="ai-status-dot" title="Backend online"></span>}
      </div>

      <div className="ai-card-body">
        <div className="ai-insight-box">
          <div className="ai-insight-intro">
            {summary ? 'Your pipeline now:' : offline ? 'The backend is offline.' : 'Loading your pipeline…'}
          </div>
          {summary && (
            <div className="ai-insight-items">
              {[
                `${formatINR(summary.open_pipeline_value_inr)} across ${plural(summary.open_leads, 'open lead')}`,
                `${plural(summary.stale_leads, 'lead')} waiting for contact`,
                `${plural(summary.pending_approvals, 'draft')} to approve`,
              ].map((text) => (
                <div key={text} className="ai-insight-row">
                  <Check size={14} className="ai-check-icon" strokeWidth={3} />
                  <span>{text}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {summary && (
          <div className="ai-recommendation-box">
            <div className="ai-rec-header">
              <Lightbulb size={15} />
              <span>Next step</span>
            </div>
            <p className="ai-rec-text">{nextStep(summary)}</p>
          </div>
        )}

        <button className="ai-action-btn" onClick={() => navigate('/ai-assistant')}>
          <span>Open the CRO Agent</span>
          <ArrowRight size={14} />
        </button>

        <form onSubmit={ask} className="ai-chat-input-row">
          <input
            type="text"
            placeholder="Which leads should I focus on?"
            aria-label="Ask the CRO agent"
            value={prompt}
            maxLength="4000"
            onChange={(e) => setPrompt(e.target.value)}
          />
          <button type="submit" className="ai-send-btn" aria-label="Send message">
            <Send size={13} />
          </button>
        </form>
      </div>
    </div>
  );
}
