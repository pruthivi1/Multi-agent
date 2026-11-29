// src/components/dashboard/UpcomingSchedule.jsx
import React from 'react';
import { Calendar, ArrowRight, Video, Users, Megaphone, BarChart2 } from 'lucide-react';
import { mockSchedule } from '../../data/mockDashboard';
import { useNavigate } from 'react-router-dom';

const iconMap = {
  Video,
  Users,
  Megaphone,
  BarChart2,
};

export default function UpcomingSchedule() {
  const navigate = useNavigate();

  return (
    <div className="dashboard-card">
      <div className="card-header-row">
        <div className="card-title-group">
          <span className="card-title-icon">
            <Calendar size={19} />
          </span>
          <span className="card-title-text">Upcoming Schedule</span>
        </div>
        <button
          onClick={() => navigate('/operations')}
          className="card-action-link"
          style={{ background: 'none', border: 'none' }}
        >
          View All <ArrowRight size={13} />
        </button>
      </div>

      <div className="schedule-list">
        {mockSchedule.map((item) => {
          const IconComp = iconMap[item.iconType] || Calendar;
          return (
            <div key={item.id} className="schedule-item">
              <div className="schedule-left">
                <span className="schedule-time">{item.time}</span>
                <span className={`schedule-bullet ${item.color}`}></span>
                <div className="schedule-details">
                  <span className="schedule-title">{item.title}</span>
                  <span className="schedule-category">{item.department}</span>
                </div>
              </div>
              <span className="schedule-right-icon">
                <IconComp size={16} />
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
