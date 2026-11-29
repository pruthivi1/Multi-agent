// src/components/common/QuickActionModals.jsx
import React, { useState } from 'react';
import { X, Check, Plus, DollarSign, Megaphone, Lightbulb, Calendar, BarChart2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useNavigate } from 'react-router-dom';

export default function QuickActionModals() {
  const { activeModal, setActiveModal, addToast } = useApp();
  const navigate = useNavigate();

  // Form states
  const [projectForm, setProjectForm] = useState({ name: '', stage: 'Idea', budget: '', targetDate: '' });
  const [expenseForm, setExpenseForm] = useState({ title: '', amount: '', category: 'Software Tools', vendor: '' });
  const [campaignForm, setCampaignForm] = useState({ title: '', channel: 'LinkedIn', budget: '', goal: '' });
  const [ideaForm, setIdeaForm] = useState({ title: '', hypothesis: '', priority: 'Medium' });
  const [taskForm, setTaskForm] = useState({ title: '', department: 'Product & R&D', time: '10:00 AM' });

  if (!activeModal) return null;

  const handleClose = () => setActiveModal(null);

  const handleProjectSubmit = (e) => {
    e.preventDefault();
    if (!projectForm.name) return;
    addToast(`Project "${projectForm.name}" created successfully in pipeline!`, 'success');
    handleClose();
    navigate('/product');
  };

  const handleExpenseSubmit = (e) => {
    e.preventDefault();
    if (!expenseForm.title || !expenseForm.amount) return;
    addToast(`Expense "${expenseForm.title}" of ₹${expenseForm.amount} logged and submitted for review.`, 'success');
    handleClose();
    navigate('/finance');
  };

  const handleCampaignSubmit = (e) => {
    e.preventDefault();
    if (!campaignForm.title) return;
    addToast(`Campaign "${campaignForm.title}" planned! Added to marketing calendar.`, 'success');
    handleClose();
    navigate('/marketing');
  };

  const handleIdeaSubmit = (e) => {
    e.preventDefault();
    if (!ideaForm.title) return;
    addToast(`Research idea "${ideaForm.title}" catalogued in R&D backlog.`, 'success');
    handleClose();
    navigate('/product');
  };

  const handleTaskSubmit = (e) => {
    e.preventDefault();
    if (!taskForm.title) return;
    addToast(`Task "${taskForm.title}" scheduled for today at ${taskForm.time}.`, 'success');
    handleClose();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(12, 16, 36, 0.65)',
        backdropFilter: 'blur(5px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={handleClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          backgroundColor: '#FFFFFF',
          borderRadius: '20px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          border: '1px solid #E2E8F0',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 24px',
            borderBottom: '1px solid #F1F5F9',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'var(--primary-light)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {activeModal === 'project' && <Plus size={18} strokeWidth={2.5} />}
              {activeModal === 'expense' && <DollarSign size={18} />}
              {activeModal === 'campaign' && <Megaphone size={18} />}
              {activeModal === 'idea' && <Lightbulb size={18} />}
              {activeModal === 'task' && <Calendar size={18} />}
              {activeModal === 'report' && <BarChart2 size={18} />}
            </div>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A' }}>
                {activeModal === 'project' && 'Create New Project'}
                {activeModal === 'expense' && 'Log Startup Expense'}
                {activeModal === 'campaign' && 'Plan Marketing Campaign'}
                {activeModal === 'idea' && 'Catalogue Research Idea'}
                {activeModal === 'task' && 'Schedule Executive Task'}
                {activeModal === 'report' && 'Generate Analytics Report'}
              </h3>
              <p style={{ fontSize: '11.5px', color: '#64748B' }}>
                Operational action for FounderOS workspace
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Forms */}
        <div style={{ padding: '24px' }}>
          {/* 1. Create Project Form */}
          {activeModal === 'project' && (
            <form onSubmit={handleProjectSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                  Project / Venture Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. EduAI Mobile Client"
                  value={projectForm.name}
                  onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', outline: 'none', fontSize: '13.5px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Pipeline Stage
                  </label>
                  <select
                    value={projectForm.stage}
                    onChange={(e) => setProjectForm({ ...projectForm, stage: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                  >
                    <option value="Idea">Idea</option>
                    <option value="Research">Research</option>
                    <option value="Planning">Planning</option>
                    <option value="Development">Development</option>
                    <option value="Testing">Testing</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Allocated Budget
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ₹2,50,000"
                    value={projectForm.budget}
                    onChange={(e) => setProjectForm({ ...projectForm, budget: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button type="button" onClick={handleClose} style={{ padding: '9px 16px', borderRadius: '10px', border: '1px solid #E2E8F0', background: '#F8FAFC', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" className="ai-action-btn" style={{ padding: '9px 18px' }}>
                  Create Project
                </button>
              </div>
            </form>
          )}

          {/* 2. Add Expense Form */}
          {activeModal === 'expense' && (
            <form onSubmit={handleExpenseSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                  Expense Description
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Anthropic API Claude Tokens"
                  value={expenseForm.title}
                  onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Amount (INR)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 8500"
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Category
                  </label>
                  <select
                    value={expenseForm.category}
                    onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                  >
                    <option value="Software Tools">Software Tools</option>
                    <option value="Infrastructure">Infrastructure</option>
                    <option value="Marketing">Marketing & Events</option>
                    <option value="Operations">Operations & Legal</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button type="button" onClick={handleClose} style={{ padding: '9px 16px', borderRadius: '10px', border: '1px solid #E2E8F0', background: '#F8FAFC', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" className="ai-action-btn" style={{ padding: '9px 18px' }}>
                  Submit Expense
                </button>
              </div>
            </form>
          )}

          {/* 3. Plan Campaign Form */}
          {activeModal === 'campaign' && (
            <form onSubmit={handleCampaignSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                  Campaign Objective / Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. EduAI STEM Schools Outreach Bengaluru"
                  value={campaignForm.title}
                  onChange={(e) => setCampaignForm({ ...campaignForm, title: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Primary Channel
                  </label>
                  <select
                    value={campaignForm.channel}
                    onChange={(e) => setCampaignForm({ ...campaignForm, channel: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                  >
                    <option value="LinkedIn">LinkedIn Sponsored</option>
                    <option value="Email">Cold Inbound Email</option>
                    <option value="Event">Tech Expo Booth</option>
                    <option value="Content">Technical Blog / SEO</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Campaign Budget
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ₹15,000"
                    value={campaignForm.budget}
                    onChange={(e) => setCampaignForm({ ...campaignForm, budget: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button type="button" onClick={handleClose} style={{ padding: '9px 16px', borderRadius: '10px', border: '1px solid #E2E8F0', background: '#F8FAFC', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" className="ai-action-btn" style={{ padding: '9px 18px' }}>
                  Add Campaign
                </button>
              </div>
            </form>
          )}

          {/* 4. Research Idea */}
          {activeModal === 'idea' && (
            <form onSubmit={handleIdeaSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                  Idea / Hypothesis
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Multi-agent debate mechanism for strategic planning"
                  value={ideaForm.title}
                  onChange={(e) => setIdeaForm({ ...ideaForm, title: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                  Potential Impact
                </label>
                <textarea
                  rows="3"
                  placeholder="Describe value proposition and expected outcome..."
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13.5px', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button type="button" onClick={handleClose} style={{ padding: '9px 16px', borderRadius: '10px', border: '1px solid #E2E8F0', background: '#F8FAFC', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" className="ai-action-btn" style={{ padding: '9px 18px' }}>
                  Save to Backlog
                </button>
              </div>
            </form>
          )}

          {/* 5. Schedule Task */}
          {activeModal === 'task' && (
            <form onSubmit={handleTaskSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                  Executive Task Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Review Q4 Board Deck & ARR projections"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Department
                  </label>
                  <select
                    value={taskForm.department}
                    onChange={(e) => setTaskForm({ ...taskForm, department: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                  >
                    <option value="Product & R&D">Product & R&D</option>
                    <option value="Strategy">Strategy & Growth</option>
                    <option value="Finance">Finance</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Operations">Operations</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Scheduled Time
                  </label>
                  <input
                    type="text"
                    value={taskForm.time}
                    onChange={(e) => setTaskForm({ ...taskForm, time: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button type="button" onClick={handleClose} style={{ padding: '9px 16px', borderRadius: '10px', border: '1px solid #E2E8F0', background: '#F8FAFC', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" className="ai-action-btn" style={{ padding: '9px 18px' }}>
                  Schedule Task
                </button>
              </div>
            </form>
          )}

          {/* 6. View Reports */}
          {activeModal === 'report' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ fontSize: '13.5px', color: '#475569', lineHeight: '1.5' }}>
                Generate instant executive snapshots for company health, cash burn, and project velocity.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  onClick={() => { handleClose(); navigate('/reports'); }}
                  style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', borderRadius: '10px', border: '1px solid #CBD5E1', background: '#F8FAFC', cursor: 'pointer', textAlign: 'left' }}
                >
                  <span style={{ fontWeight: '700', color: '#0F172A' }}>Monthly Financial &amp; Burn Report</span>
                  <span style={{ color: '#6366F1' }}>Export PDF →</span>
                </button>
                <button
                  onClick={() => { handleClose(); navigate('/reports'); }}
                  style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', borderRadius: '10px', border: '1px solid #CBD5E1', background: '#F8FAFC', cursor: 'pointer', textAlign: 'left' }}
                >
                  <span style={{ fontWeight: '700', color: '#0F172A' }}>Product Velocity &amp; Milestones</span>
                  <span style={{ color: '#6366F1' }}>Export CSV →</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
