// src/pages/KnowledgeBase.jsx
import React, { useState } from 'react';
import {
  BookOpen,
  Search,
  Plus,
  FileText,
  Bookmark,
  Folder,
  Tag,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function KnowledgeBase() {
  const { addToast } = useApp();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchFilter, setSearchFilter] = useState('');

  const documents = [
    {
      id: 'doc-1',
      title: 'FounderOS Core Mission & Product Manifesto',
      category: 'Company Policy',
      tag: 'Identity',
      updated: 'Nov 12, 2026',
      excerpt:
        'Sovereign local-first AI operating platform that maximizes founder autonomy and capital efficiency across multiple venture phases.',
    },
    {
      id: 'doc-2',
      title: 'EduAI Platform System Architecture & RAG Pipeline',
      category: 'Technical Spec',
      tag: 'Architecture',
      updated: 'Nov 15, 2026',
      excerpt:
        'FastAPI backend, MySQL persistence, timescaled telemetry, and multi-turn student evaluation orchestrator.',
    },
    {
      id: 'doc-3',
      title: 'B2B Academy Pricing & Contract Standard Terms',
      category: 'Finance & Legal',
      tag: 'Pricing',
      updated: 'Nov 10, 2026',
      excerpt:
        'Standard annual seat license of ₹45,000 for cohorts up to 100 students, including support SLA and local deployment assistance.',
    },
    {
      id: 'doc-4',
      title: 'Tech Expo 2026 Inbound Follow-up Script',
      category: 'Marketing',
      tag: 'Playbook',
      updated: 'Nov 18, 2026',
      excerpt:
        'Qualification rubric for high-intent school decision makers with automated demo scheduling links.',
    },
    {
      id: 'doc-5',
      title: 'Local LLM Quantization & Hardware Evaluation Note',
      category: 'Research Notes',
      tag: 'AI/ML',
      updated: 'Oct 28, 2026',
      excerpt:
        'Performance comparison between AWQ 4-bit and GGUF Q5_K_M on local RTX 4090 station for sub-300ms inference.',
    },
  ];

  const filtered = documents.filter((d) => {
    const matchesCategory = selectedCategory === 'All' || d.category === selectedCategory;
    const matchesSearch =
      d.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
      d.excerpt.toLowerCase().includes(searchFilter.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', letterSpacing: '-0.4px' }}>
            Company Knowledge Base
          </h1>
          <p style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>
            Central repository of architectural blueprints, market playbooks, and company policies
          </p>
        </div>

        <button
          onClick={() => addToast('Document composer ready for new entry.', 'info')}
          className="ai-action-btn"
          style={{ padding: '8px 16px' }}
        >
          <Plus size={16} /> New Document
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        <div className="search-input-wrapper" style={{ flex: 1, maxWidth: '420px', padding: '8px 16px' }}>
          <Search size={16} color="#94A3B8" />
          <input
            type="text"
            placeholder="Search documents and research notes..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          {['All', 'Company Policy', 'Technical Spec', 'Finance & Legal', 'Marketing', 'Research Notes'].map(
            (c) => (
              <button
                key={c}
                onClick={() => setSelectedCategory(c)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '11.5px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  backgroundColor: selectedCategory === c ? 'var(--primary)' : '#FFFFFF',
                  color: selectedCategory === c ? '#FFFFFF' : '#475569',
                }}
              >
                {c}
              </button>
            )
          )}
        </div>
      </div>

      {/* Document Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
        {filtered.map((doc) => (
          <div key={doc.id} className="dashboard-card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  backgroundColor: '#EEF2FF',
                  color: 'var(--primary)',
                }}
              >
                {doc.category}
              </span>
              <span style={{ fontSize: '11px', color: '#94A3B8' }}>{doc.updated}</span>
            </div>

            <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#0F172A', marginBottom: '8px' }}>
              {doc.title}
            </h3>

            <p style={{ fontSize: '12.5px', color: '#475569', lineHeight: '1.45', marginBottom: '14px' }}>
              {doc.excerpt}
            </p>

            <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid #F1F5F9' }}>
              <span
                style={{
                  fontSize: '11px',
                  color: '#6366F1',
                  backgroundColor: '#F5F3FF',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontWeight: '700',
                }}
              >
                #{doc.tag}
              </span>
              <button
                onClick={() => addToast(`Opened document "${doc.title}"`, 'info')}
                style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
              >
                View Document →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
