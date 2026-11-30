// src/components/dashboard/RecentActivity.jsx
import { useEffect, useState } from 'react';
import {
  Sparkles, ArrowRight, Megaphone, Users, Briefcase, Code2, ClipboardList, FileText, Mail, PhoneCall, Search, Target,
} from 'lucide-react';
import { mockRecentActivities } from '../../data/mockDashboard';
import { useNavigate } from 'react-router-dom';
import { timeAgo } from '../sales/salesUtils';
import { salesService } from '../../services/salesService';

const iconMap = {
  Megaphone,
  Users,
  Briefcase,
  Code2,
};

const SALES_LOOK = {
  proposal: { icon: FileText, color: 'purple' },
  email: { icon: Mail, color: 'blue' },
  review: { icon: ClipboardList, color: 'orange' },
  research: { icon: Search, color: 'blue' },
  call: { icon: PhoneCall, color: 'green' },
  lead: { icon: Target, color: 'orange' },
};
const ROWS = 5;

export default function RecentActivity() {
  const navigate = useNavigate();
  const [sales, setSales] = useState([]);

  useEffect(() => {
    let stopped = false;
    salesService.activity(3).then(
      (items) => !stopped && setSales(items),
      () => {}, // the Pipeline Value card already says when the backend is offline
    );
    return () => {
      stopped = true;
    };
  }, []);

  // Real sales events first; the rest of the card is still demonstration data.
  const rows = [
    ...sales.map((item) => ({
      id: `sales-${item.id}`,
      time: timeAgo(item.at),
      text: item.text,
      actionRoute: item.link,
      ...SALES_LOOK[item.kind],
    })),
    ...mockRecentActivities.map((act) => ({ ...act, icon: iconMap[act.icon] })),
  ].slice(0, ROWS);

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
        {rows.map((act) => {
          const IconComp = act.icon || Sparkles;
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
