// src/components/dashboard/QuickActions.jsx
import React from 'react';
import { Sparkles, Plus, CreditCard, Megaphone, Lightbulb, Calendar, BarChart2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function QuickActions() {
  const { setActiveModal } = useApp();

  return (
    <div className="dashboard-card">
      <div className="card-header-row">
        <div className="card-title-group">
          <span className="card-title-icon" style={{ color: '#F59E0B' }}>
            <Sparkles size={18} />
          </span>
          <span className="card-title-text">Quick Actions</span>
        </div>
      </div>

      <div className="actions-grid">
        <button
          className="action-tile-btn"
          onClick={() => setActiveModal('project')}
          title="Create a new startup project or milestone"
        >
          <span className="action-tile-icon" style={{ color: '#6366F1' }}>
            <Plus size={18} strokeWidth={2.5} />
          </span>
          <span className="action-tile-label">Create New Project</span>
        </button>

        <button
          className="action-tile-btn"
          onClick={() => setActiveModal('expense')}
          title="Log and review a company expense"
        >
          <span className="action-tile-icon" style={{ color: '#3B82F6' }}>
            <CreditCard size={17} />
          </span>
          <span className="action-tile-label">Add Expense</span>
        </button>

        <button
          className="action-tile-btn"
          onClick={() => setActiveModal('campaign')}
          title="Plan a marketing campaign"
        >
          <span className="action-tile-icon" style={{ color: '#6366F1' }}>
            <Megaphone size={17} />
          </span>
          <span className="action-tile-label">Plan Campaign</span>
        </button>

        <button
          className="action-tile-btn"
          onClick={() => setActiveModal('idea')}
          title="Catalogue a new product idea"
        >
          <span className="action-tile-icon" style={{ color: '#F59E0B' }}>
            <Lightbulb size={17} />
          </span>
          <span className="action-tile-label">Research Idea</span>
        </button>

        <button
          className="action-tile-btn"
          onClick={() => setActiveModal('task')}
          title="Schedule an executive task"
        >
          <span className="action-tile-icon" style={{ color: '#3B82F6' }}>
            <Calendar size={17} />
          </span>
          <span className="action-tile-label">Schedule Task</span>
        </button>

        <button
          className="action-tile-btn"
          onClick={() => setActiveModal('report')}
          title="Generate analytics and financial reports"
        >
          <span className="action-tile-icon" style={{ color: '#6366F1' }}>
            <BarChart2 size={17} />
          </span>
          <span className="action-tile-label">View Reports</span>
        </button>
      </div>
    </div>
  );
}
