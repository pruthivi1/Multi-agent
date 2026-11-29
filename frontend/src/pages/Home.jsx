// src/pages/Home.jsx
import React from 'react';
import WelcomeBanner from '../components/dashboard/WelcomeBanner';
import MetricCard from '../components/dashboard/MetricCard';
import BusinessPerformance from '../components/dashboard/BusinessPerformance';
import UpcomingSchedule from '../components/dashboard/UpcomingSchedule';
import AssistantWidget from '../components/dashboard/AssistantWidget';
import DepartmentOverview from '../components/dashboard/DepartmentOverview';
import RecentActivity from '../components/dashboard/RecentActivity';
import QuickActions from '../components/dashboard/QuickActions';
import { mockKpis } from '../data/mockDashboard';

export default function Home() {
  return (
    <div className="page-container">
      {/* 1. Dynamic Welcome Greeting Banner */}
      <WelcomeBanner />

      {/* 2. Top Metric KPI Cards (4 Cards) */}
      <div className="metrics-grid">
        {mockKpis.map((kpi) => (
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
