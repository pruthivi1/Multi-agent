// src/components/dashboard/DepartmentOverview.jsx
import React from 'react';
import { LayoutGrid, ArrowRight, Megaphone, Package, Users, CreditCard, TrendingUp, UserCheck } from 'lucide-react';
import { mockDepartments } from '../../data/mockDashboard';
import { useNavigate } from 'react-router-dom';

const iconMap = {
  Megaphone,
  Package,
  Users,
  CreditCard,
  TrendingUp,
  UserCheck,
};

const routeMap = {
  marketing: '/marketing',
  product: '/product',
  operations: '/operations',
  finance: '/finance',
  strategy: '/strategy',
  people: '/operations',
};

export default function DepartmentOverview() {
  const navigate = useNavigate();

  return (
    <div className="dashboard-card">
      <div className="card-header-row">
        <div className="card-title-group">
          <span className="card-title-icon">
            <LayoutGrid size={18} />
          </span>
          <span className="card-title-text">Department Overview</span>
        </div>
        <button
          onClick={() => navigate('/strategy')}
          className="card-action-link"
          style={{ background: 'none', border: 'none' }}
        >
          View Details <ArrowRight size={13} />
        </button>
      </div>

      <div className="dept-grid">
        {mockDepartments.map((dept) => {
          const IconComp = iconMap[dept.icon] || Package;
          return (
            <div
              key={dept.id}
              className="dept-mini-card"
              onClick={() => navigate(routeMap[dept.id] || '/strategy')}
              style={{ cursor: 'pointer' }}
              title={`View ${dept.name} details`}
            >
              <div className="dept-top">
                <div className={`dept-icon-box ${dept.color}`}>
                  <IconComp size={13} />
                </div>
                <span className="dept-name">{dept.name}</span>
              </div>
              <div className="dept-middle">
                <span className="dept-score">{dept.score}</span>
                <span className="dept-badge">↑ {dept.growth}</span>
              </div>
              <div className="dept-sparkline-wrap">
                <svg viewBox="0 0 70 20" width="100%" height="100%">
                  <path
                    d={
                      dept.color === 'purple'
                        ? 'M 0,16 Q 15,18 30,10 T 50,12 T 70,3'
                        : dept.color === 'blue'
                        ? 'M 0,15 Q 15,16 30,12 T 50,11 T 70,4'
                        : dept.color === 'green'
                        ? 'M 0,17 Q 15,18 30,12 T 50,10 T 70,2'
                        : 'M 0,17 Q 15,16 30,12 T 50,11 T 70,4'
                    }
                    fill="none"
                    stroke={
                      dept.color === 'purple'
                        ? '#8B5CF6'
                        : dept.color === 'blue'
                        ? '#3B82F6'
                        : dept.color === 'green'
                        ? '#10B981'
                        : '#06B6D4'
                    }
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
