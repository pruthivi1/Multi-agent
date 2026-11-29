// src/pages/Marketing.jsx
import React, { useState } from 'react';
import {
  Megaphone,
  Plus,
  Users,
  Calendar,
  TrendingUp,
  Share2,
  DollarSign,
  Eye,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Marketing() {
  const { setActiveModal } = useApp();

  const campaigns = [
    {
      id: 'camp-1',
      title: 'Tech Expo 2026 STEM Academy Outreach',
      channel: 'LinkedIn + Inbound Booth',
      status: 'Active',
      budget: '₹25,000',
      spent: '₹14,200',
      leadsGenerated: 42,
      targetAudience: 'Principals & EdTech Directors (Karnataka & Delhi)',
      roi: '3.4x Pipeline Value',
    },
    {
      id: 'camp-2',
      title: 'FounderOS Sovereign Local AI Launch',
      channel: 'Technical Blog + Hacker News / X',
      status: 'Ready for Review',
      budget: '₹10,000',
      spent: '₹1,500',
      leadsGenerated: 18,
      targetAudience: 'Solo Founders & Tech Leads',
      roi: 'Estimated 5.0x',
    },
    {
      id: 'camp-3',
      title: 'Q4 Apex Academy Case Study Webinar',
      channel: 'Email Newsletter',
      status: 'Planning',
      budget: '₹5,000',
      spent: '₹0',
      leadsGenerated: 0,
      targetAudience: 'Existing Pilot Users',
      roi: 'N/A',
    },
  ];

  const recentLeads = [
    { name: 'Dr. Anand Verma', title: 'Director of Technology', organization: 'Greenwood International', status: 'Demo Scheduled', date: 'Today' },
    { name: 'Priya Sundaram', title: 'Curriculum Head', organization: 'Vidyashilp Academy', status: 'Proposal Sent', date: 'Yesterday' },
    { name: 'Rohan Mehra', title: 'Founder', organization: 'RoboSTEM Labs', status: 'Qualified Inbound', date: 'Nov 17' },
  ];

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', letterSpacing: '-0.4px' }}>
            Marketing &amp; Growth
          </h1>
          <p style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>
            Inbound campaigns, enterprise B2B leads, and channel analytics
          </p>
        </div>

        <button
          onClick={() => setActiveModal('campaign')}
          className="ai-action-btn"
          style={{ padding: '8px 16px' }}
        >
          <Plus size={16} /> Plan Campaign
        </button>
      </div>

      {/* Top 3 Marketing KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '18px' }}>
        <div className="dashboard-card">
          <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', marginBottom: '6px' }}>
            TOTAL LEADS ACQUIRED
          </div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#0F172A' }}>60 Qualified</div>
          <div style={{ fontSize: '12px', color: '#10B981', fontWeight: '600', marginTop: '4px' }}>
            ↑ +24% this month from Tech Expo
          </div>
        </div>

        <div className="dashboard-card">
          <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', marginBottom: '6px' }}>
            MARKETING CAC (Customer Acquisition Cost)
          </div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#0F172A' }}>₹261 / Lead</div>
          <div style={{ fontSize: '12px', color: '#10B981', fontWeight: '600', marginTop: '4px' }}>
            ↓ 15% reduction vs industry avg
          </div>
        </div>

        <div className="dashboard-card">
          <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', marginBottom: '6px' }}>
            PIPELINE CONVERSION RATE
          </div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#0F172A' }}>18.2%</div>
          <div style={{ fontSize: '12px', color: '#6366F1', fontWeight: '600', marginTop: '4px' }}>
            Target: 20% for Q4 2026
          </div>
        </div>
      </div>

      {/* Active Campaigns */}
      <div className="dashboard-card">
        <div className="card-header-row">
          <div className="card-title-group">
            <span className="card-title-icon">
              <Megaphone size={19} />
            </span>
            <span className="card-title-text">Campaign Portfolio</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {campaigns.map((c) => (
            <div
              key={c.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '14px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <h3 style={{ fontSize: '14px', fontWeight: '800', color: '#0F172A' }}>{c.title}</h3>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: '700',
                      padding: '2px 8px',
                      borderRadius: '9999px',
                      backgroundColor: c.status === 'Active' ? '#ECFDF5' : '#EEF2FF',
                      color: c.status === 'Active' ? '#10B981' : '#6366F1',
                    }}
                  >
                    {c.status}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: '#64748B', marginTop: '4px' }}>
                  Channel: <strong>{c.channel}</strong> • Target: {c.targetAudience}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '20px', textAlign: 'right' }}>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: '800', color: '#0F172A' }}>
                    {c.spent} / {c.budget}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>{c.leadsGenerated} Leads ({c.roi})</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Qualified Inbound Leads */}
      <div className="dashboard-card">
        <div className="card-header-row">
          <div className="card-title-group">
            <span className="card-title-icon">
              <Users size={19} />
            </span>
            <span className="card-title-text">Recent Qualified Inbound Leads</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {recentLeads.map((lead, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 16px',
                borderBottom: idx !== recentLeads.length - 1 ? '1px solid #F1F5F9' : 'none',
              }}
            >
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: '700', color: '#0F172A' }}>
                  {lead.name}
                </div>
                <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                  {lead.title} at <strong>{lead.organization}</strong>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: '700',
                    color: '#6366F1',
                    backgroundColor: '#EEF2FF',
                    padding: '3px 10px',
                    borderRadius: '9999px',
                  }}
                >
                  {lead.status}
                </span>
                <span style={{ fontSize: '11px', color: '#94A3B8' }}>{lead.date}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
