import React from 'react';
import { CheckCircle2, Clock } from 'lucide-react';

export default function TaskCard({ task }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 16px',
        background: '#F8FAFC',
        border: '1px solid #E2E8F0',
        borderRadius: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <CheckCircle2 size={18} color="#94A3B8" />
        <div>
          <div style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A' }}>
            {task?.title || 'Task Title'}
          </div>
          <div style={{ fontSize: '11px', color: '#64748B' }}>
            {task?.category || 'General'}
          </div>
        </div>
      </div>
      <div style={{ fontSize: '11px', color: '#64748B' }}>
        {task?.due || 'Today'}
      </div>
    </div>
  );
}
