// src/pages/Portfolio.jsx
import React from 'react';
import { LayoutGrid, Plus, Layers, Award, CheckCircle2, ArrowRight } from 'lucide-react';
import { mockProducts } from '../data/mockProjects';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';

export default function Portfolio() {
  const { setActiveModal } = useApp();
  const navigate = useNavigate();

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', letterSpacing: '-0.4px' }}>
            Product Portfolio
          </h1>
          <p style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>
            Multi-venture portfolio registry across AI edtech, developer tools, and operational systems
          </p>
        </div>

        <button
          onClick={() => setActiveModal('project')}
          className="ai-action-btn"
          style={{ padding: '8px 16px' }}
        >
          <Plus size={16} /> Register Product
        </button>
      </div>

      {/* Grid of All Products */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {mockProducts.map((prod) => (
          <div key={prod.id} className="dashboard-card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  padding: '3px 8px',
                  borderRadius: '6px',
                  backgroundColor: '#EEF2FF',
                  color: 'var(--primary)',
                }}
              >
                {prod.stage}
              </span>
              <span style={{ fontSize: '11.5px', color: '#64748B' }}>Target: {prod.targetLaunch}</span>
            </div>

            <h3 style={{ fontSize: '17px', fontWeight: '800', color: '#0F172A', marginBottom: '4px' }}>
              {prod.name}
            </h3>
            <p style={{ fontSize: '12.5px', color: '#64748B', lineHeight: '1.45', marginBottom: '14px' }}>
              {prod.tagline}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', background: '#F8FAFC', padding: '10px 14px', borderRadius: '12px', border: '1px solid #E2E8F0', marginBottom: '14px' }}>
              <div>
                <span style={{ fontSize: '10.5px', color: '#94A3B8', fontWeight: '600' }}>BUDGET</span>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A' }}>{prod.budget}</div>
              </div>
              <div>
                <span style={{ fontSize: '10.5px', color: '#94A3B8', fontWeight: '600' }}>SPENT TO DATE</span>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#475569' }}>{prod.spent}</div>
              </div>
            </div>

            {/* Milestones count */}
            <div style={{ fontSize: '12px', color: '#475569', marginBottom: '8px' }}>
              <strong>{prod.milestones.filter(m => m.status === 'Completed').length} / {prod.milestones.length}</strong> Milestones Completed
            </div>

            {/* Progress Bar */}
            <div style={{ marginTop: 'auto' }}>
              <div style={{ width: '100%', height: '6px', backgroundColor: '#E2E8F0', borderRadius: '9999px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${prod.progress}%`,
                    height: '100%',
                    background: 'var(--primary-gradient)',
                    borderRadius: '9999px',
                  }}
                ></div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px', paddingTop: '10px', borderTop: '1px solid #F1F5F9' }}>
              <span style={{ fontSize: '11.5px', color: '#64748B' }}>Owner: <strong>{prod.owner}</strong></span>
              <button
                onClick={() => navigate('/product')}
                style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '12px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                View Pipeline <ArrowRight size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
