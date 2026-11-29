// src/pages/AIAssistant.jsx
import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Send,
  Bot,
  User,
  Plus,
  Trash2,
  Filter,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { assistantService } from '../services/assistantService';
import { useApp } from '../context/AppContext';

export default function AIAssistant() {
  const { addToast } = useApp();
  const [conversations, setConversations] = useState([
    { id: 'conv-1', title: 'Q4 Product Roadmap & Milestone Planning', date: 'Today', department: 'Product' },
    { id: 'conv-2', title: 'Budget Allocation & Software Tool Audit', date: 'Yesterday', department: 'Finance' },
    { id: 'conv-3', title: 'Tech Expo 2026 Inbound Lead Strategy', date: 'Nov 17', department: 'Marketing' },
  ]);
  const [activeConvId, setActiveConvId] = useState('conv-1');
  const [selectedDept, setSelectedDept] = useState('All Departments');
  const [inputPrompt, setInputPrompt] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'ai',
      text: "Good morning Pruthivi. I'm your FounderOS Executive Strategic Advisor. What core objective or strategic bottleneck would you like to review?",
      time: '09:00 AM',
      dept: 'Executive',
    },
    {
      id: 2,
      sender: 'ai',
      text: "Daily Digest Highlight: Monthly revenue is at ₹82,500 (+18%). However, software tool expenditure increased by ₹8,500, which has been queued for your approval.",
      time: '09:02 AM',
      dept: 'Finance',
    },
  ]);

  const suggestedPrompts = [
    'Analyze current cash runway and break-even ARR targets',
    'Review EduAI development velocity vs Q1 2027 milestone',
    'Evaluate B2B marketing channels for Tech Expo follow-ups',
    'Draft strategic risk assessment for multi-tenant SaaS scaling',
  ];

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!inputPrompt.trim() || isTyping) return;

    const userText = inputPrompt;
    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: userText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      dept: selectedDept,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputPrompt('');
    setIsTyping(true);

    try {
      const response = await assistantService.sendMessage(userText, selectedDept);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'ai',
          text: response.text,
          time: response.timestamp,
          dept: selectedDept,
        },
      ]);
      addToast('Strategic recommendation generated', 'info');
    } catch (err) {
      addToast('AI service response error', 'warning');
    } finally {
      setIsTyping(false);
    }
  };

  const handleCreateNewConversation = () => {
    const newId = `conv-${Date.now()}`;
    const newConv = {
      id: newId,
      title: 'New Strategic Session',
      date: 'Just now',
      department: selectedDept,
    };
    setConversations([newConv, ...conversations]);
    setActiveConvId(newId);
    setMessages([
      {
        id: Date.now(),
        sender: 'ai',
        text: `Started new strategic session under context: ${selectedDept}. How may I assist your executive decisions?`,
        time: 'Just now',
        dept: selectedDept,
      },
    ]);
    addToast('New strategic session initialized', 'success');
  };

  const handleDeleteConversation = (id, e) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this strategic conversation?')) {
      const remaining = conversations.filter((c) => c.id !== id);
      setConversations(remaining);
      if (activeConvId === id && remaining.length > 0) {
        setActiveConvId(remaining[0].id);
      }
      addToast('Conversation deleted', 'info');
    }
  };

  return (
    <div className="page-container">
      <div
        className="dashboard-card"
        style={{
          display: 'grid',
          gridTemplateColumns: '260px 1fr 280px',
          gap: '20px',
          padding: '0',
          minHeight: 'calc(100vh - 120px)',
          overflow: 'hidden',
        }}
      >
        {/* Left: Conversation Thread Drawer */}
        <div style={{ borderRight: '1px solid #E2E8F0', padding: '18px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <span style={{ fontSize: '14px', fontWeight: '800', color: '#0F172A' }}>Sessions</span>
            <button
              onClick={handleCreateNewConversation}
              className="ai-action-btn"
              style={{ padding: '6px 10px', fontSize: '11px', borderRadius: '8px' }}
            >
              <Plus size={13} /> New
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto', flex: 1 }}>
            {conversations.map((c) => (
              <div
                key={c.id}
                onClick={() => setActiveConvId(c.id)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  backgroundColor: activeConvId === c.id ? '#EEF2FF' : '#F8FAFC',
                  border: activeConvId === c.id ? '1px solid #C7D2FE' : '1px solid #E2E8F0',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {c.title}
                  </div>
                  <div style={{ fontSize: '10.5px', color: '#64748B', marginTop: '2px' }}>
                    {c.department} • {c.date}
                  </div>
                </div>
                <button
                  onClick={(e) => handleDeleteConversation(c.id, e)}
                  style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Center: Main Interactive Chat Screen */}
        <div style={{ display: 'flex', flexDirection: 'column', padding: '18px 24px', overflowY: 'hidden' }}>
          {/* Chat Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '14px', borderBottom: '1px solid #F1F5F9' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--primary-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF' }}>
                <Sparkles size={18} />
              </div>
              <div>
                <div style={{ fontSize: '15px', fontWeight: '800', color: '#0F172A' }}>Executive AI Advisor</div>
                <div style={{ fontSize: '11.5px', color: '#64748B' }}>Connected to local LangGraph reasoning model</div>
              </div>
            </div>

            {/* Department Context Selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>Context:</span>
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '12px', fontWeight: '600', color: '#334155' }}
              >
                <option value="All Departments">All Departments</option>
                <option value="Finance">Finance &amp; Burn</option>
                <option value="Product & R&D">Product &amp; R&amp;D</option>
                <option value="Marketing">Marketing &amp; Growth</option>
                <option value="Strategy">Strategy &amp; SWOT</option>
              </select>
            </div>
          </div>

          {/* Messages Feed */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '18px 0', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {messages.map((m) => (
              <div
                key={m.id}
                style={{
                  display: 'flex',
                  gap: '12px',
                  alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                  flexDirection: m.sender === 'user' ? 'row-reverse' : 'row',
                  maxWidth: '82%',
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: m.sender === 'user' ? 'var(--primary-gradient)' : '#1E1B4B',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FFF',
                    flexShrink: 0,
                  }}
                >
                  {m.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
                </div>

                <div
                  style={{
                    background: m.sender === 'user' ? 'var(--primary-gradient)' : '#F8FAFC',
                    color: m.sender === 'user' ? '#FFFFFF' : '#1E293B',
                    borderRadius: '14px',
                    padding: '12px 16px',
                    border: m.sender === 'user' ? 'none' : '1px solid #E2E8F0',
                    fontSize: '13px',
                    lineHeight: '1.5',
                  }}
                >
                  <p>{m.text}</p>
                  <div style={{ fontSize: '10px', opacity: 0.7, marginTop: '4px', textAlign: m.sender === 'user' ? 'right' : 'left' }}>
                    {m.dept && <span style={{ marginRight: '6px' }}>[{m.dept}]</span>}
                    {m.time}
                  </div>
                </div>
              </div>
            ))}
            {isTyping && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748B', fontSize: '12px' }}>
                <Sparkles size={14} className="animate-spin" /> FounderOS Assistant synthesizing analysis...
              </div>
            )}
          </div>

          {/* Suggested Prompts */}
          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '10px' }}>
            {suggestedPrompts.map((p, idx) => (
              <button
                key={idx}
                onClick={() => setInputPrompt(p)}
                style={{
                  background: '#F1F5F9',
                  border: '1px solid #E2E8F0',
                  borderRadius: '9999px',
                  padding: '5px 12px',
                  fontSize: '11px',
                  color: '#475569',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                }}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
            <input
              type="text"
              placeholder={`Ask anything regarding ${selectedDept}...`}
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              style={{
                flex: 1,
                padding: '12px 18px',
                borderRadius: '12px',
                border: '1px solid #CBD5E1',
                outline: 'none',
                fontSize: '13.5px',
              }}
            />
            <button
              type="submit"
              className="ai-action-btn"
              disabled={isTyping}
              style={{ padding: '0 20px', borderRadius: '12px' }}
            >
              <Send size={16} />
            </button>
          </form>
        </div>

        {/* Right: Real-time Strategic Context Panel */}
        <div style={{ borderLeft: '1px solid #E2E8F0', padding: '18px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h4 style={{ fontSize: '13.5px', fontWeight: '800', color: '#0F172A', marginBottom: '4px' }}>
              Active Context
            </h4>
            <p style={{ fontSize: '11.5px', color: '#64748B' }}>
              Live parameters feeding the AI system prompt
            </p>
          </div>

          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px', fontSize: '12px' }}>
            <div style={{ fontWeight: '700', color: '#0F172A', marginBottom: '6px' }}>Executive Constraints:</div>
            <ul style={{ paddingLeft: '16px', color: '#475569', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <li>1 Founder (Final authority)</li>
              <li>Autonomous execution blocked on financial items &gt; ₹5,000</li>
              <li>Break-even target: ₹1,00,000/mo</li>
            </ul>
          </div>

          <div style={{ background: '#F5F3FF', border: '1px solid #DDD6FE', borderRadius: '12px', padding: '12px', fontSize: '12px' }}>
            <div style={{ fontWeight: '700', color: '#6D28D9', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <ShieldAlert size={14} /> Approval Required
            </div>
            <p style={{ color: '#4B5563', fontSize: '11.5px' }}>
              AI requested approval to auto-merge EduAI PR #42.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
