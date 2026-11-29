// src/pages/Capabilities.jsx
import React, { useState } from 'react';
import { Star, ShieldCheck, Award, ArrowUpRight, Plus, Edit2, Check } from 'lucide-react';
import { mockCapabilities, CAPABILITY_LEVELS } from '../data/mockCapabilities';
import { useApp } from '../context/AppContext';

export default function Capabilities() {
  const [capabilities, setCapabilities] = useState(mockCapabilities);
  const [editingId, setEditingId] = useState(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newCap, setNewCap] = useState({ name: '', currentLevel: 'Exploring', description: '', resources: '', goals: '' });
  const { addToast } = useApp();

  const handleLevelChange = (id, newLevel) => {
    setCapabilities((prev) =>
      prev.map((c) => (c.id === id ? { ...c, currentLevel: newLevel } : c))
    );
    setEditingId(null);
    addToast(`Capability level updated to "${newLevel}"`, 'success');
  };

  const handleCreateCapability = (e) => {
    e.preventDefault();
    if (!newCap.name) return;
    const item = {
      id: `cap-${Date.now()}`,
      name: newCap.name,
      currentLevel: newCap.currentLevel,
      description: newCap.description,
      requiredResources: newCap.resources,
      improvementGoals: newCap.goals,
      evidence: 'New capability registered',
      verifiedDate: 'Today',
    };
    setCapabilities([...capabilities, item]);
    setIsNewModalOpen(false);
    setNewCap({ name: '', currentLevel: 'Exploring', description: '', resources: '', goals: '' });
    addToast(`New capability "${item.name}" registered!`, 'success');
  };

  const getLevelBadgeColor = (level) => {
    switch (level) {
      case 'Mastered':
        return { bg: '#ECFDF5', text: '#059669', border: '#A7F3D0' };
      case 'Proficient':
        return { bg: '#EFF6FF', text: '#2563EB', border: '#BFDBFE' };
      case 'With Help':
        return { bg: '#F5F3FF', text: '#7C3AED', border: '#DDD6FE' };
      case 'Learning':
        return { bg: '#FFFBEB', text: '#D97706', border: '#FDE68A' };
      default:
        return { bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' };
    }
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', letterSpacing: '-0.4px' }}>
            Company Capability Register
          </h1>
          <p style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>
            Operational self-assessment: tracking organizational competency from 'Exploring' to 'Mastered'
          </p>
        </div>

        <button
          onClick={() => setIsNewModalOpen(true)}
          className="ai-action-btn"
          style={{ padding: '8px 16px' }}
        >
          <Plus size={16} /> Register Capability
        </button>
      </div>

      {/* Capabilities Table Card */}
      <div className="dashboard-card" style={{ padding: 0, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
              <th style={{ padding: '14px 20px', fontSize: '12px', fontWeight: '800', color: '#475569' }}>
                CAPABILITY DOMAIN
              </th>
              <th style={{ padding: '14px 20px', fontSize: '12px', fontWeight: '800', color: '#475569' }}>
                CURRENT LEVEL
              </th>
              <th style={{ padding: '14px 20px', fontSize: '12px', fontWeight: '800', color: '#475569' }}>
                DESCRIPTION &amp; SCOPE
              </th>
              <th style={{ padding: '14px 20px', fontSize: '12px', fontWeight: '800', color: '#475569' }}>
                TARGET IMPROVEMENT GOAL
              </th>
              <th style={{ padding: '14px 20px', fontSize: '12px', fontWeight: '800', color: '#475569', textAlign: 'right' }}>
                ACTION
              </th>
            </tr>
          </thead>
          <tbody>
            {capabilities.map((cap) => {
              const badge = getLevelBadgeColor(cap.currentLevel);
              const isEditing = editingId === cap.id;
              return (
                <tr key={cap.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '16px 20px', verticalAlign: 'top' }}>
                    <div style={{ fontSize: '14px', fontWeight: '800', color: '#0F172A' }}>
                      {cap.name}
                    </div>
                    <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '2px' }}>
                      Verified: {cap.verifiedDate}
                    </div>
                  </td>

                  <td style={{ padding: '16px 20px', verticalAlign: 'top' }}>
                    {isEditing ? (
                      <select
                        defaultValue={cap.currentLevel}
                        onChange={(e) => handleLevelChange(cap.id, e.target.value)}
                        style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px' }}
                      >
                        {CAPABILITY_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>{lvl}</option>
                        ))}
                      </select>
                    ) : (
                      <span
                        style={{
                          fontSize: '11.5px',
                          fontWeight: '700',
                          padding: '3px 10px',
                          borderRadius: '9999px',
                          backgroundColor: badge.bg,
                          color: badge.text,
                          border: `1px solid ${badge.border}`,
                          display: 'inline-block',
                        }}
                      >
                        {cap.currentLevel}
                      </span>
                    )}
                  </td>

                  <td style={{ padding: '16px 20px', verticalAlign: 'top', maxWidth: '340px' }}>
                    <p style={{ fontSize: '12.5px', color: '#334155', lineHeight: '1.4' }}>
                      {cap.description}
                    </p>
                    {cap.evidence && (
                      <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
                        <strong>Evidence:</strong> {cap.evidence}
                      </div>
                    )}
                  </td>

                  <td style={{ padding: '16px 20px', verticalAlign: 'top', maxWidth: '300px' }}>
                    <p style={{ fontSize: '12px', color: '#475569', lineHeight: '1.4' }}>
                      {cap.improvementGoals}
                    </p>
                  </td>

                  <td style={{ padding: '16px 20px', verticalAlign: 'top', textAlign: 'right' }}>
                    <button
                      onClick={() => setEditingId(isEditing ? null : cap.id)}
                      style={{
                        background: 'none',
                        border: '1px solid #CBD5E1',
                        borderRadius: '6px',
                        padding: '4px 10px',
                        fontSize: '11.5px',
                        fontWeight: '600',
                        color: 'var(--primary)',
                        cursor: 'pointer',
                      }}
                    >
                      {isEditing ? 'Cancel' : 'Update Level'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Capability Modal */}
      {isNewModalOpen && (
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
          onClick={() => setIsNewModalOpen(false)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '480px',
              backgroundColor: '#FFFFFF',
              borderRadius: '18px',
              padding: '24px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A', marginBottom: '14px' }}>
              Register New Company Capability
            </h3>

            <form onSubmit={handleCreateCapability} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                  Capability Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Fine-tuned Agent Evaluation"
                  value={newCap.name}
                  onChange={(e) => setNewCap({ ...newCap, name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                  Current Level
                </label>
                <select
                  value={newCap.currentLevel}
                  onChange={(e) => setNewCap({ ...newCap, currentLevel: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                >
                  {CAPABILITY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>{lvl}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                  Description &amp; Scope
                </label>
                <textarea
                  rows="2"
                  placeholder="Describe practical scope of capability..."
                  value={newCap.description}
                  onChange={(e) => setNewCap({ ...newCap, description: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#F8FAFC', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button type="submit" className="ai-action-btn" style={{ padding: '8px 16px' }}>
                  Register Capability
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
