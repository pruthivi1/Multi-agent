// src/pages/Strategy.jsx
import React, { useState } from 'react';
import {
  TrendingUp,
  Target,
  Flag,
  Compass,
  ArrowUpRight,
  Shield,
  Zap,
  AlertTriangle,
  Award,
} from 'lucide-react';

export default function Strategy() {
  const [selectedQuarter, setSelectedQuarter] = useState('Q4 2026');

  const strategicObjectives = [
    {
      id: 'obj-1',
      title: 'Achieve Cash-Flow Neutrality / Operational Break-Even',
      target: '₹1,00,000 / month ARR',
      current: '₹82,500 / month (82.5%)',
      status: 'On Track',
      deadline: 'Dec 31, 2026',
      lead: 'Finance & Sales',
      progress: 82.5,
    },
    {
      id: 'obj-2',
      title: 'Launch EduAI B2B STEM Pilot across 5 Educational Academies',
      target: '5 Signed Contracts',
      current: '3 Signed, 2 in Legal Review',
      status: 'On Track',
      deadline: 'Jan 15, 2027',
      lead: 'Product & R&D',
      progress: 60,
    },
    {
      id: 'obj-3',
      title: 'Release Local LangGraph AI Orchestrator Core',
      target: 'Sub-200ms Tool Dispatch',
      current: 'Benchmarking 380ms',
      status: 'Needs Acceleration',
      deadline: 'Dec 20, 2026',
      lead: 'Core Engineering',
      progress: 45,
    },
  ];

  const swotMatrix = {
    strengths: [
      'Local-first privacy architecture; zero proprietary data leak to multi-tenant clouds',
      'Ultra-lean single-founder overhead with high capital efficiency',
      'Proprietary domain expertise in STEM learning algorithms',
    ],
    weaknesses: [
      'Bandwidth constraint of single-founder decision architecture',
      'Mobile application development capability still in learning phase',
      'High reliance on open-weight LLM inference stability',
    ],
    opportunities: [
      'Expanding demand for sovereign on-premise AI among schools and enterprise labs',
      'B2B partnership channel through Tech Expo 2026 participants',
      'Product portfolio expansion into candidate vetting (TalentScout AI)',
    ],
    threats: [
      'Rapid API price drops from monolithic frontier LLM providers',
      'Complex enterprise procurement cycles in traditional Indian education institutions',
    ],
  };

  return (
    <div className="page-container">
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', letterSpacing: '-0.4px' }}>
            Strategy &amp; Growth
          </h1>
          <p style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>
            Quarterly strategic roadmaps, SWOT matrix, and KPI tracking
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          {['Q3 2026', 'Q4 2026', 'Q1 2027'].map((q) => (
            <button
              key={q}
              onClick={() => setSelectedQuarter(q)}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
                backgroundColor: selectedQuarter === q ? 'var(--primary)' : '#FFFFFF',
                color: selectedQuarter === q ? '#FFFFFF' : '#334155',
              }}
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Strategic Objectives (KPI Cards) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
        {strategicObjectives.map((obj) => (
          <div key={obj.id} className="dashboard-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  padding: '3px 8px',
                  borderRadius: '6px',
                  backgroundColor: obj.status === 'On Track' ? '#ECFDF5' : '#FFFBEB',
                  color: obj.status === 'On Track' ? '#10B981' : '#F59E0B',
                }}
              >
                {obj.status}
              </span>
              <span style={{ fontSize: '11px', color: '#64748B' }}>Target: {obj.deadline}</span>
            </div>

            <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#0F172A', lineHeight: '1.3', marginBottom: '8px' }}>
              {obj.title}
            </h3>

            <div style={{ fontSize: '12px', color: '#475569', marginBottom: '14px' }}>
              Current: <strong>{obj.current}</strong> (Goal: {obj.target})
            </div>

            <div style={{ marginTop: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748B', marginBottom: '4px' }}>
                <span>Progress</span>
                <span style={{ fontWeight: '700', color: 'var(--primary)' }}>{obj.progress}%</span>
              </div>
              <div style={{ width: '100%', height: '6px', backgroundColor: '#E2E8F0', borderRadius: '9999px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${obj.progress}%`,
                    height: '100%',
                    background: 'var(--primary-gradient)',
                    borderRadius: '9999px',
                  }}
                ></div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* SWOT Analysis Matrix */}
      <div className="dashboard-card">
        <div className="card-header-row" style={{ marginBottom: '14px' }}>
          <div className="card-title-group">
            <span className="card-title-icon">
              <Compass size={20} />
            </span>
            <span className="card-title-text">Executive SWOT Matrix (Founder Verified)</span>
          </div>
          <span style={{ fontSize: '11.5px', color: '#64748B' }}>Updated for {selectedQuarter}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
          {/* Strengths */}
          <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '14px', padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#166534', fontWeight: '800', fontSize: '13px', marginBottom: '10px' }}>
              <Shield size={16} /> Strengths (Internal)
            </div>
            <ul style={{ paddingLeft: '16px', fontSize: '12.5px', color: '#14532D', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {swotMatrix.strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>

          {/* Weaknesses */}
          <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '14px', padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#991B1B', fontWeight: '800', fontSize: '13px', marginBottom: '10px' }}>
              <AlertTriangle size={16} /> Weaknesses (Internal)
            </div>
            <ul style={{ paddingLeft: '16px', fontSize: '12.5px', color: '#7F1D1D', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {swotMatrix.weaknesses.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>

          {/* Opportunities */}
          <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '14px', padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1E40AF', fontWeight: '800', fontSize: '13px', marginBottom: '10px' }}>
              <Zap size={16} /> Opportunities (External)
            </div>
            <ul style={{ paddingLeft: '16px', fontSize: '12.5px', color: '#1E3A8A', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {swotMatrix.opportunities.map((o, i) => (
                <li key={i}>{o}</li>
              ))}
            </ul>
          </div>

          {/* Threats */}
          <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '14px', padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#92400E', fontWeight: '800', fontSize: '13px', marginBottom: '10px' }}>
              <Flag size={16} /> Threats (External)
            </div>
            <ul style={{ paddingLeft: '16px', fontSize: '12.5px', color: '#78350F', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {swotMatrix.threats.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
