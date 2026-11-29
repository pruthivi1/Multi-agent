// src/components/dashboard/MetricCard.jsx
import React from 'react';
import { Rocket, Wallet, CheckCircle2, TrendingUp, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const iconMap = {
  Rocket,
  Wallet,
  CheckCircle2,
  TrendingUp,
  Target,
};

export const sparklineColors = {
  purple: '#8B5CF6',
  green: '#10B981',
  orange: '#F59E0B',
  cyan: '#06B6D4',
};

export default function MetricCard({ kpi, onClick }) {
  const IconComponent = iconMap[kpi.icon] || Rocket;
  const navigate = useNavigate();

  const handleClick = () => {
    if (onClick) {
      onClick(kpi);
    } else {
      if (kpi.id === 'active-projects') navigate('/product');
      else if (kpi.id === 'monthly-revenue') navigate('/finance');
      else if (kpi.id === 'tasks-today') navigate('/operations');
      else if (kpi.id === 'growth-rate') navigate('/reports');
      else if (kpi.id === 'pipeline-value') navigate('/sales');
    }
  };

  return (
    <div
      className="metric-card"
      onClick={handleClick}
      style={{ cursor: 'pointer' }}
      title="Click to view detailed metrics"
    >
      <div className="metric-top-row">
        <div className={`metric-icon-circle ${kpi.trendColor}`}>
          <IconComponent size={20} />
        </div>
        <div className="metric-label-group">
          <span className="metric-title">{kpi.title}</span>
        </div>
      </div>

      <div className="metric-bottom-row">
        <div className="metric-value-wrap">
          <span className="metric-value">{kpi.value}</span>
          <span className={`metric-trend ${kpi.trendColor}`}>
            {kpi.trend === 'up' && '↑ '}{kpi.change}
          </span>
        </div>

        {/* Crisp vector sparkline, only for cards that come with history */}
        {kpi.sparklineData && (
          <div className="metric-sparkline-wrap">
            <svg viewBox="0 0 100 40" width="100%" height="100%" fill="none">
              <path
                d={
                  kpi.trendColor === 'purple'
                    ? 'M0,32 Q25,35 45,20 T75,18 T100,6'
                    : kpi.trendColor === 'green'
                    ? 'M0,34 Q20,38 40,25 T70,22 T100,8'
                    : kpi.trendColor === 'orange'
                    ? 'M0,30 Q25,36 50,22 T80,24 T100,5'
                    : 'M0,32 Q25,32 50,20 T80,18 T100,6'
                }
                stroke={sparklineColors[kpi.trendColor] || '#6366F1'}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
