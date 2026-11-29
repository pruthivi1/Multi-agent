// src/pages/Home.jsx
import { useEffect } from 'react';
import WelcomeBanner from '../components/dashboard/WelcomeBanner';
import MetricCard from '../components/dashboard/MetricCard';
import BusinessPerformance from '../components/dashboard/BusinessPerformance';
import UpcomingSchedule from '../components/dashboard/UpcomingSchedule';
import AssistantWidget from '../components/dashboard/AssistantWidget';
import DepartmentOverview from '../components/dashboard/DepartmentOverview';
import RecentActivity from '../components/dashboard/RecentActivity';
import QuickActions from '../components/dashboard/QuickActions';
import { mockKpis } from '../data/mockDashboard';
import { formatINR } from '../components/sales/salesUtils';
import { useSales } from '../context/salesContext';

export default function Home() {
  const { summary, offline, refreshSummary } = useSales();

  useEffect(() => {
    refreshSummary();
  }, [refreshSummary]);

  // The one card with live data; the others are still demonstration figures.
  const pipelineKpi = {
    id: 'pipeline-value',
    title: 'Pipeline Value',
    value: summary ? formatINR(summary.open_pipeline_value_inr) : '—',
    change: summary
      ? `${summary.open_leads} open · ${summary.stale_leads} need follow-up`
      : offline ? 'Backend offline' : 'Loading…',
    trendColor: 'purple',
    icon: 'Target',
  };

  return (
    <div className="page-container">
      {/* 1. Dynamic Welcome Greeting Banner */}
      <WelcomeBanner />

      {/* 2. Top Metric KPI Cards (5 Cards) */}
      <div className="metrics-grid">
        {[pipelineKpi, ...mockKpis].map((kpi) => (
          <MetricCard key={kpi.id} kpi={kpi} />
        ))}
      </div>

      {/* 3. Middle Section: Business Performance, Upcoming Schedule, AI Assistant */}
      <div className="middle-grid">
        <BusinessPerformance />
        <UpcomingSchedule />
        <AssistantWidget />
      </div>

      {/* 4. Bottom Section: Department Overview, Recent Activity, Quick Actions */}
      <div className="bottom-grid">
        <DepartmentOverview />
        <RecentActivity />
        <QuickActions />
      </div>
    </div>
  );
}
