// src/components/dashboard/RecentActivity.jsx
import React from 'react';
import { Sparkles, ArrowRight, Megaphone, Users, Briefcase, Code2 } from 'lucide-react';
import { mockRecentActivities } from '../../data/mockDashboard';
import { useNavigate } from 'react-router-dom';

const iconMap = {
  Megaphone,
  Users,
  Briefcase,
  Code2,
};

export default function RecentActivity() {
  const navigate = useNavigate();

  return (
    <div className="dashboard-card">
      <div className="card-header-row">
        <div className="card-title-group">
          <span className="card-title-icon">
            <Sparkles size={18} />
          </span>
          <span className="card-title-text">Recent Activity</span>
        </div>
        <button
          onClick={() => navigate('/reports')}
          className="card-action-link"
          style={{ background: 'none', border: 'none' }}
        >
          View All <ArrowRight size={13} />
        </button>
      </div>

      <div className="activity-list">
        {mockRecentActivities.map((act) => {
          const IconComp = iconMap[act.icon] || Sparkles;
          return (
            <div
              key={act.id}
              className="activity-item"
              onClick={() => act.actionRoute && navigate(act.actionRoute)}
              style={{ cursor: act.actionRoute ? 'pointer' : 'default' }}
            >
              <span className="activity-time">{act.time}</span>
              <span className={`activity-icon-badge ${act.color}`}>
                <IconComp size={13} />
              </span>
              <span className="activity-text">{act.text}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
