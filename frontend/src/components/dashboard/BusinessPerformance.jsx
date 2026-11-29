// src/components/dashboard/BusinessPerformance.jsx
import React, { useState } from 'react';
import { BarChart3, ChevronDown } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { mockPerformanceData } from '../../data/mockDashboard';

export default function BusinessPerformance() {
  const [activeTab, setActiveTab] = useState('Revenue');
  const [timeRange, setTimeRange] = useState('Last 30 Days');
  const [isTimeDropdownOpen, setIsTimeDropdownOpen] = useState(false);

  const currentData = mockPerformanceData[activeTab] || mockPerformanceData.Revenue;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div
          style={{
            backgroundColor: '#0F172A',
            color: '#FFFFFF',
            padding: '8px 12px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: '600',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}
        >
          <div>{label}</div>
          <div style={{ color: '#818CF8', marginTop: '2px' }}>
            {activeTab === 'Revenue' || activeTab === 'Expenses'
              ? `₹${payload[0].value.toLocaleString()}`
              : payload[0].value}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="dashboard-card">
      {/* Header Row */}
      <div className="card-header-row">
        <div className="card-title-group">
          <span className="card-title-icon">
            <BarChart3 size={20} />
          </span>
          <span className="card-title-text">Business Performance</span>
        </div>

        {/* Timeframe Dropdown */}
        <div style={{ position: 'relative' }}>
          <button
            className="card-dropdown-pill"
            onClick={() => setIsTimeDropdownOpen(!isTimeDropdownOpen)}
          >
            {timeRange} <ChevronDown size={14} />
          </button>
          {isTimeDropdownOpen && (
            <div
              style={{
                position: 'absolute',
                top: '32px',
                right: '0',
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                border: '1px solid #E2E8F0',
                padding: '6px',
                zIndex: 10,
                minWidth: '130px',
              }}
            >
              {['Last 7 Days', 'Last 30 Days', 'Last 90 Days', 'Year to Date'].map((opt) => (
                <div
                  key={opt}
                  onClick={() => {
                    setTimeRange(opt);
                    setIsTimeDropdownOpen(false);
                  }}
                  style={{
                    padding: '6px 10px',
                    fontSize: '12px',
                    cursor: 'pointer',
                    borderRadius: '6px',
                    color: timeRange === opt ? 'var(--primary)' : '#475569',
                    fontWeight: timeRange === opt ? '700' : '500',
                    backgroundColor: timeRange === opt ? '#EEF2FF' : 'transparent',
                  }}
                >
                  {opt}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="perf-tabs-row">
        {['Revenue', 'Expenses', 'Projects', 'Clients'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`perf-tab ${activeTab === tab ? 'active' : ''}`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="perf-body">
        {/* Left Section: Metric Summary & Recharts Chart */}
        <div className="perf-left-section">
          <div className="perf-stat-header">
            <div className="perf-stat-value">{currentData.stat}</div>
            <div className="perf-stat-sub">↑ {currentData.comparison}</div>
          </div>

          <div className="perf-chart-wrap">
            <ResponsiveContainer width="100%" height={145}>
              <AreaChart
                data={currentData.chartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorPerfGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 10, fontWeight: 500 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 10, fontWeight: 500 }}
                  tickFormatter={(val) => (val >= 1000 ? `${val / 1000}k` : val)}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#6366F1"
                  strokeWidth={2.8}
                  fillOpacity={1}
                  fill="url(#colorPerfGrad)"
                  dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#6366F1', strokeWidth: 2.5 }}
                  activeDot={{ r: 5, fill: '#6366F1', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Section: Goal Progress Gauge */}
        <div className="perf-goal-wrap">
          <div className="gauge-circle-container">
            <svg width="82" height="82" viewBox="0 0 82 82">
              <defs>
                <linearGradient id="gaugeGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#3B82F6" />
                  <stop offset="60%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#22C55E" />
                </linearGradient>
              </defs>
              <circle
                cx="41"
                cy="41"
                r="33"
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="7"
              />
              <circle
                cx="41"
                cy="41"
                r="33"
                fill="none"
                stroke="url(#gaugeGrad)"
                strokeWidth="7"
                strokeDasharray="207.34"
                strokeDashoffset={207.34 * (1 - currentData.goalPercent / 100)}
                strokeLinecap="round"
                transform="rotate(-90 41 41)"
              />
            </svg>
            <div className="gauge-center-text">{currentData.goalPercent}%</div>
          </div>

          <div className="goal-title">Goal Progress</div>
          <div className="goal-sub">Target: {currentData.goalTarget}</div>
          <div className="goal-bar-bg">
            <div
              className="goal-bar-fill"
              style={{ width: `${currentData.goalPercent}%` }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
}
