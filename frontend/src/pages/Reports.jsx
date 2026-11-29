// src/pages/Reports.jsx
import React from 'react';
import {
  BarChart2,
  Download,
  FileText,
  Calendar,
  CheckCircle2,
  TrendingUp,
  CreditCard,
  Shield,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Reports() {
  const { addToast } = useApp();

  const handleExport = (reportName) => {
    addToast(`Exported "${reportName}" to PDF/CSV snapshot.`, 'success');
  };

  const reportPacks = [
    {
      title: 'Monthly Executive Briefing & ARR Snapshot',
      period: 'Nov 2026',
      type: 'Executive',
      summary: 'Comprehensive audit of ₹82,500 MRR, burn rate ₹34,200, and 18.4 months of runway.',
      size: '1.4 MB',
      updated: 'Nov 19, 2026',
    },
    {
      title: 'Product Development & Milestone Velocity',
      period: 'Q4 2026',
      type: 'Product & R&D',
      summary: 'Status of EduAI Platform, TalentScout AI, and local model benchmarking.',
      size: '2.1 MB',
      updated: 'Nov 18, 2026',
    },
    {
      title: 'Marketing Inbound & Tech Expo Lead Cohorts',
      period: 'Q4 2026',
      type: 'Marketing',
      summary: '60 verified B2B academy leads, CAC ₹261, channel conversion breakdown.',
      size: '890 KB',
      updated: 'Nov 17, 2026',
    },
    {
      title: 'Startup Capabilities & Competency Audit',
      period: 'H2 2026',
      type: 'Operations',
      summary: 'Full status of 6 organizational capabilities from Websites to AI/ML engineering.',
      size: '640 KB',
      updated: 'Nov 15, 2026',
    },
  ];

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', letterSpacing: '-0.4px' }}>
            Reports &amp; Analytics
          </h1>
          <p style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>
            Exportable board decks, financial summaries, and multi-venture velocity reports
          </p>
        </div>

        <button
          onClick={() => handleExport('Master Executive Portfolio Snapshot')}
          className="ai-action-btn"
          style={{ padding: '8px 16px' }}
        >
          <Download size={16} /> Export Master Dossier
        </button>
      </div>

      {/* Reports Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
        {reportPacks.map((rep, idx) => (
          <div key={idx} className="dashboard-card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  color: 'var(--primary)',
                  backgroundColor: '#EEF2FF',
                  padding: '2px 8px',
                  borderRadius: '6px',
                }}
              >
                {rep.type}
              </span>
              <span style={{ fontSize: '11px', color: '#64748B' }}>{rep.period}</span>
            </div>

            <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: '#0F172A', lineHeight: '1.3', marginBottom: '8px' }}>
              {rep.title}
            </h3>

            <p style={{ fontSize: '12.5px', color: '#475569', lineHeight: '1.45', marginBottom: '16px' }}>
              {rep.summary}
            </p>

            <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px', borderTop: '1px solid #F1F5F9' }}>
              <span style={{ fontSize: '11px', color: '#94A3B8' }}>{rep.size} • {rep.updated}</span>
              <button
                onClick={() => handleExport(rep.title)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'none',
                  border: '1px solid #CBD5E1',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: '700',
                  color: '#334155',
                  cursor: 'pointer',
                }}
              >
                <Download size={13} /> Export
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
