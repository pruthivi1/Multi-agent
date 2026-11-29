// src/components/dashboard/AssistantWidget.jsx
import React, { useState } from 'react';
import { Sparkles, Check, Lightbulb, ArrowRight, Send } from 'lucide-react';
import { mockAiAssistantWidget } from '../../data/mockDashboard';
import { assistantService } from '../../services/assistantService';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export default function AssistantWidget() {
  const [prompt, setPrompt] = useState('');
  const [latestResponse, setLatestResponse] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { addToast } = useApp();

  const handleSend = async (e) => {
    e.preventDefault();
    if (!prompt.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const response = await assistantService.sendMessage(prompt, 'executive');
      setLatestResponse(response.text);
      addToast('AI strategic response received', 'success');
      setPrompt('');
    } catch (err) {
      addToast('Failed to reach AI assistant', 'warning');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="ai-assistant-card">
      {/* Header Banner */}
      <div className="ai-header-banner">
        <div className="ai-header-left">
          <div className="ai-avatar-circle">
            <Sparkles size={17} color="#FFFFFF" />
          </div>
          <div className="ai-title-wrap">
            <span className="ai-title">{mockAiAssistantWidget.title}</span>
            <span className="ai-subtitle">{mockAiAssistantWidget.subtitle}</span>
          </div>
        </div>
        <span className="ai-status-dot" title="Orchestrator Online"></span>
      </div>

      <div className="ai-card-body">
        {/* Morning Digest Box */}
        <div className="ai-insight-box">
          <div className="ai-insight-intro">
            {mockAiAssistantWidget.digestIntro}
          </div>
          <div className="ai-insight-items">
            {mockAiAssistantWidget.insights.map((item) => (
              <div key={item.id} className="ai-insight-row">
                <Check size={14} className="ai-check-icon" strokeWidth={3} />
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic response or Default Recommendation */}
        <div className="ai-recommendation-box">
          <div className="ai-rec-header">
            <Lightbulb size={15} />
            <span>{latestResponse ? 'AI Quick Analysis:' : 'My Recommendation:'}</span>
          </div>
          <p className="ai-rec-text">
            {latestResponse ? (
              <span>{latestResponse}</span>
            ) : (
              <>
                Focus on <strong>completing</strong> the current product{' '}
                <strong>milestone</strong> before starting another project. This will ensure better
                quality and faster growth.
              </>
            )}
          </p>
        </div>

        {/* Detailed Analysis Button */}
        <button
          className="ai-action-btn"
          onClick={() => navigate('/ai-assistant')}
        >
          <span>{mockAiAssistantWidget.actionText}</span>
          <ArrowRight size={14} />
        </button>

        {/* Chat Input */}
        <form onSubmit={handleSend} className="ai-chat-input-row">
          <input
            type="text"
            placeholder="Ask me anything..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isSubmitting}
          />
          <button
            type="submit"
            className="ai-send-btn"
            aria-label="Send message"
            disabled={isSubmitting}
          >
            <Send size={13} />
          </button>
        </form>
      </div>
    </div>
  );
}
