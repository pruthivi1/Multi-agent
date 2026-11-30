// src/components/dashboard/RecentActivity.jsx
// Recent sales events, read from the backend's log.
import { useEffect, useState } from 'react';
import { Sparkles, ArrowRight, ClipboardList, FileText, Mail, PhoneCall, Search, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { timeAgo } from '../sales/salesUtils';
import { salesService } from '../../services/salesService';

const LOOK = {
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
  const [items, setItems] = useState(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let stopped = false;
    salesService.activity(ROWS).then(
      (data) => !stopped && setItems(data),
      () => !stopped && setOffline(true),
    );
    return () => {
      stopped = true;
    };
  }, []);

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
          onClick={() => navigate('/sales')}
          className="card-action-link"
          style={{ background: 'none', border: 'none' }}
        >
          View All <ArrowRight size={13} />
        </button>
      </div>

      <div className="activity-list">
        {offline && <p className="activity-text">The backend is offline.</p>}
        {items?.length === 0 && (
          <p className="activity-text">Nothing yet. Add a lead or log a call in Sales and it appears here.</p>
        )}
        {items?.map((item) => {
          const { icon: Icon, color } = LOOK[item.kind] ?? LOOK.lead;
          return (
            <button key={item.id} type="button" className="activity-item activity-link" onClick={() => navigate(item.link)}>
              <span className="activity-time">{timeAgo(item.at)}</span>
              <span className={`activity-icon-badge ${color}`}>
                <Icon size={13} />
              </span>
              <span className="activity-text">{item.text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
