// src/pages/Approvals.jsx
import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  ShieldAlert,
  AlertTriangle,
  Check,
  X,
  Filter,
} from 'lucide-react';
import { mockApprovals } from '../data/mockApprovals';
import { useApp } from '../context/AppContext';

export default function Approvals() {
  const [approvals, setApprovals] = useState(mockApprovals);
  const [activeFilter, setActiveFilter] = useState('All');
  const { addToast } = useApp();

  const handleDecision = (id, newStatus) => {
    setApprovals((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
    );
    addToast(
      `Approval #${id} marked as ${newStatus}. Autonomous agent notified.`,
      newStatus === 'Approved' ? 'success' : 'warning'
    );
  };

  const filtered =
    activeFilter === 'All'
      ? approvals
      : approvals.filter((a) => a.status === activeFilter);

  const pendingCount = approvals.filter((a) => a.status === 'Pending').length;

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', letterSpacing: '-0.4px' }}>
            Founder Approval Center
          </h1>
          <p style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>
            Sole executive decision gate: AI agents and autonomous subsystems require explicit approval for sensitive actions
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          {['All', 'Pending', 'Approved', 'Rejected'].map((st) => (
            <button
              key={st}
              onClick={() => setActiveFilter(st)}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
                backgroundColor: activeFilter === st ? 'var(--primary)' : '#FFFFFF',
                color: activeFilter === st ? '#FFFFFF' : '#475569',
              }}
            >
              {st} {st === 'Pending' && `(${pendingCount})`}
            </button>
          ))}
        </div>
      </div>

      {/* Approvals Feed */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {filtered.map((item) => (
          <div
            key={item.id}
            className="dashboard-card"
            style={{
              borderLeft:
                item.status === 'Pending'
                  ? '4px solid #6366F1'
                  : item.status === 'Approved'
                  ? '4px solid #10B981'
                  : '4px solid #EF4444',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
                  {item.category}
                </span>
                <span style={{ fontSize: '11.5px', color: '#64748B' }}>
                  Requested by: <strong>{item.requestedBy}</strong>
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {item.amount && (
                  <span style={{ fontSize: '13px', fontWeight: '800', color: '#0F172A' }}>
                    {item.amount}
                  </span>
                )}
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    backgroundColor:
                      item.status === 'Approved'
                        ? '#ECFDF5'
                        : item.status === 'Rejected'
                        ? '#FEF2F2'
                        : '#FFFBEB',
                    color:
                      item.status === 'Approved'
                        ? '#10B981'
                        : item.status === 'Rejected'
                        ? '#EF4444'
                        : '#D97706',
                  }}
                >
                  {item.status}
                </span>
              </div>
            </div>

            <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#0F172A', marginBottom: '6px' }}>
              {item.title}
            </h3>

            <p style={{ fontSize: '12.5px', color: '#334155', lineHeight: '1.45', marginBottom: '10px' }}>
              {item.description}
            </p>

            <div style={{ background: '#F8FAFC', padding: '8px 12px', borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '11.5px', color: '#64748B', marginBottom: '14px' }}>
              <strong>Operational Details:</strong> {item.details}
            </div>

            {/* Decision Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid #F1F5F9' }}>
              <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                Queued: {item.createdDate}
              </span>

              {item.status === 'Pending' ? (
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => handleDecision(item.id, 'Rejected')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '7px 14px',
                      borderRadius: '8px',
                      border: '1px solid #FCA5A5',
                      backgroundColor: '#FEF2F2',
                      color: '#DC2626',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                    }}
                  >
                    <X size={14} /> Reject
                  </button>
                  <button
                    onClick={() => handleDecision(item.id, 'Approved')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '7px 16px',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'var(--primary-gradient)',
                      color: '#FFFFFF',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      boxShadow: '0 2px 8px rgba(79, 70, 229, 0.3)',
                    }}
                  >
                    <Check size={14} /> Approve &amp; Execute
                  </button>
                </div>
              ) : (
                <span style={{ fontSize: '12px', color: '#64748B', fontWeight: '500' }}>
                  Decision finalized by Founder
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
