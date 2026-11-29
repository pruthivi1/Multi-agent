// src/pages/ProductResearch.jsx
import React, { useState } from 'react';
import {
  Package,
  Plus,
  GitBranch,
  Layers,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { mockProducts, PIPELINE_STAGES } from '../data/mockProjects';
import { useApp } from '../context/AppContext';

export default function ProductResearch() {
  const { setActiveModal } = useApp();
  const [selectedStage, setSelectedStage] = useState('All');
  const [activeTab, setActiveTab] = useState('pipeline'); // 'pipeline' | 'features' | 'experiments'

  const filteredProducts =
    selectedStage === 'All'
      ? mockProducts
      : mockProducts.filter((p) => p.stage === selectedStage);

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', letterSpacing: '-0.4px' }}>
            Product &amp; R&amp;D
          </h1>
          <p style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>
            6-Stage venture development pipeline: Idea → Research → Planning → Development → Testing → Released
          </p>
        </div>

        <button
          onClick={() => setActiveModal('project')}
          className="ai-action-btn"
          style={{ padding: '8px 16px' }}
        >
          <Plus size={16} /> New Venture / Project
        </button>
      </div>

      {/* Stage Flow Badges */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
        <button
          onClick={() => setSelectedStage('All')}
          style={{
            padding: '6px 14px',
            borderRadius: '8px',
            border: '1px solid #CBD5E1',
            fontSize: '12px',
            fontWeight: '700',
            cursor: 'pointer',
            backgroundColor: selectedStage === 'All' ? 'var(--primary)' : '#FFFFFF',
            color: selectedStage === 'All' ? '#FFFFFF' : '#475569',
          }}
        >
          All Stages ({mockProducts.length})
        </button>
        {PIPELINE_STAGES.map((stg) => {
          const count = mockProducts.filter((p) => p.stage === stg).length;
          return (
            <button
              key={stg}
              onClick={() => setSelectedStage(stg)}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
                backgroundColor: selectedStage === stg ? 'var(--primary)' : '#FFFFFF',
                color: selectedStage === stg ? '#FFFFFF' : '#475569',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <span>{stg}</span>
              <span
                style={{
                  fontSize: '10px',
                  padding: '1px 6px',
                  borderRadius: '9999px',
                  backgroundColor: selectedStage === stg ? 'rgba(255,255,255,0.3)' : '#F1F5F9',
                  color: selectedStage === stg ? '#FFF' : '#64748B',
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Pipeline Kanban / List View */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '18px' }}>
        {filteredProducts.map((prod) => (
          <div key={prod.id} className="dashboard-card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  padding: '3px 8px',
                  borderRadius: '6px',
                  backgroundColor:
                    prod.stage === 'Development'
                      ? '#EEF2FF'
                      : prod.stage === 'Research'
                      ? '#ECFDF5'
                      : prod.stage === 'Planning'
                      ? '#FFFBEB'
                      : '#F1F5F9',
                  color:
                    prod.stage === 'Development'
                      ? '#4F46E5'
                      : prod.stage === 'Research'
                      ? '#10B981'
                      : prod.stage === 'Planning'
                      ? '#D97706'
                      : '#475569',
                }}
              >
                {prod.stage}
              </span>
              <span style={{ fontSize: '11px', color: '#64748B' }}>Launch: {prod.targetLaunch}</span>
            </div>

            <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A', marginBottom: '4px' }}>
              {prod.name}
            </h3>
            <p style={{ fontSize: '12px', color: '#64748B', lineHeight: '1.4', marginBottom: '14px' }}>
              {prod.tagline}
            </p>

            {/* Milestones Preview */}
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '10px 12px', marginBottom: '14px' }}>
              <div style={{ fontSize: '11px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                Key Milestones:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {prod.milestones.map((m, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', color: '#475569' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <CheckCircle2
                        size={12}
                        color={m.status === 'Completed' ? '#10B981' : '#94A3B8'}
                      />
                      {m.title}
                    </span>
                    <span style={{ fontSize: '10px', color: '#94A3B8' }}>{m.date}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Progress Bar & Footer */}
            <div style={{ marginTop: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: '#64748B', marginBottom: '4px' }}>
                <span>Sprint Progress</span>
                <span style={{ fontWeight: '700', color: 'var(--primary)' }}>{prod.progress}%</span>
              </div>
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

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #F1F5F9', fontSize: '11.5px', color: '#64748B' }}>
                <span>Budget: {prod.budget}</span>
                <span style={{ fontWeight: '600', color: '#0F172A' }}>Lead: {prod.owner}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
