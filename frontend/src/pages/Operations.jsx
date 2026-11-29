// src/pages/Operations.jsx
import React, { useState } from 'react';
import {
  Users,
  CheckSquare,
  Clock,
  Plus,
  Shield,
  Layers,
  Award,
  Filter,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Operations() {
  const { setActiveModal } = useApp();
  const [filterDept, setFilterDept] = useState('All');

  const tasks = [
    { id: 1, title: 'Review Q4 Marketing Campaign Draft', category: 'Marketing', status: 'Pending Review', priority: 'High', due: 'Today, 2:00 PM', owner: 'Pruthivi Raj' },
    { id: 2, title: 'Review Software Tools Expense of ₹8,500', category: 'Finance', status: 'In Review', priority: 'Urgent', due: 'Today, 5:00 PM', owner: 'Pruthivi Raj' },
    { id: 3, title: 'Finalize Strategy Review Presentation', category: 'Strategy', status: 'In Progress', priority: 'High', due: 'Tomorrow, 10:00 AM', owner: 'Pruthivi Raj' },
    { id: 4, title: 'Team Standup with Engineering Leads', category: 'Product & R&D', status: 'Completed', priority: 'Normal', due: 'Completed', owner: 'Pruthivi Raj' },
    { id: 5, title: 'Verify LangGraph tool latency benchmark', category: 'Product & R&D', status: 'In Progress', priority: 'High', due: 'Dec 01, 2026', owner: 'Autonomous Agent' },
  ];

  const teamRoster = [
    {
      name: 'Pruthivi Raj',
      role: 'Founder & CEO',
      domain: 'Executive & Strategic Orchestration',
      type: 'Founder (Sole Decision-Maker)',
      status: 'Active',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80',
    },
    {
      name: 'FounderOS Strategic Agent',
      role: 'Autonomous AI Orchestrator',
      domain: 'Telemetry, Flagging, RAG Memory',
      type: 'Local LangGraph Agent',
      status: 'Online',
      avatar: null,
    },
    {
      name: 'Contract Fullstack Engineer',
      role: 'Contractor',
      domain: 'EduAI Frontend & Code Sandbox',
      type: 'External Contributor',
      status: 'Part-time',
      avatar: null,
    },
  ];

  const filteredTasks = filterDept === 'All' ? tasks : tasks.filter(t => t.category === filterDept);

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', letterSpacing: '-0.4px' }}>
            Operations &amp; People
          </h1>
          <p style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>
            Executive task management, team roles, and operational workflows
          </p>
        </div>

        <button
          onClick={() => setActiveModal('task')}
          className="ai-action-btn"
          style={{ padding: '8px 16px' }}
        >
          <Plus size={16} /> Schedule Task
        </button>
      </div>

      {/* Operational Task List */}
      <div className="dashboard-card">
        <div className="card-header-row">
          <div className="card-title-group">
            <span className="card-title-icon">
              <CheckSquare size={20} />
            </span>
            <span className="card-title-text">Executive Task Ledger</span>
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            {['All', 'Finance', 'Product & R&D', 'Marketing', 'Strategy'].map((d) => (
              <button
                key={d}
                onClick={() => setFilterDept(d)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  fontSize: '11.5px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  backgroundColor: filterDept === d ? 'var(--primary)' : '#FFFFFF',
                  color: filterDept === d ? '#FFFFFF' : '#475569',
                }}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredTasks.map((t) => (
            <div
              key={t.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 18px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <CheckSquare
                  size={18}
                  color={t.status === 'Completed' ? '#10B981' : '#94A3B8'}
                />
                <div>
                  <div style={{ fontSize: '13.5px', fontWeight: '700', color: '#0F172A' }}>
                    {t.title}
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#64748B', display: 'flex', gap: '8px', marginTop: '2px' }}>
                    <span style={{ fontWeight: '600' }}>{t.category}</span>
                    <span>•</span>
                    <span>Assigned: {t.owner}</span>
                    <span>•</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={11} /> {t.due}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    backgroundColor: t.priority === 'Urgent' ? '#FEF2F2' : t.priority === 'High' ? '#FFFBEB' : '#F1F5F9',
                    color: t.priority === 'Urgent' ? '#EF4444' : t.priority === 'High' ? '#D97706' : '#64748B',
                  }}
                >
                  {t.priority}
                </span>
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: '600',
                    color: t.status === 'Completed' ? '#10B981' : '#475569',
                  }}
                >
                  {t.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Organization & Team Extensible Roster */}
      <div className="dashboard-card">
        <div className="card-header-row">
          <div className="card-title-group">
            <span className="card-title-icon">
              <Users size={20} />
            </span>
            <span className="card-title-text">Organization Structure &amp; Key Responsibilities</span>
          </div>
          <span style={{ fontSize: '12px', color: '#64748B' }}>Single-Founder Architecture</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
          {teamRoster.map((member, i) => (
            <div
              key={i}
              style={{
                padding: '16px',
                borderRadius: '14px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: '700',
                    color: '#6366F1',
                    backgroundColor: '#EEF2FF',
                    padding: '2px 8px',
                    borderRadius: '6px',
                  }}
                >
                  {member.type}
                </span>
                <span style={{ fontSize: '11px', color: '#10B981', fontWeight: '600' }}>
                  ● {member.status}
                </span>
              </div>

              <div style={{ fontSize: '15px', fontWeight: '800', color: '#0F172A' }}>
                {member.name}
              </div>
              <div style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>
                {member.role}
              </div>
              <div style={{ fontSize: '11.5px', color: '#64748B', lineHeight: '1.4' }}>
                {member.domain}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
