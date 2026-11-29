// src/components/layout/Sidebar.jsx
import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home,
  Sparkles,
  TrendingUp,
  Package,
  Megaphone,
  Users,
  CreditCard,
  LayoutGrid,
  Star,
  BarChart2,
  CheckCircle2,
  BookOpen,
  Settings,
  ChevronLeft,
  ChevronRight,
  Target,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useSales } from '../../context/salesContext';

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const { unreadNotificationsCount } = useApp();
  const { summary } = useSales();

  const navItems = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/ai-assistant', label: 'AI Assistant', icon: Sparkles },
    { path: '/strategy', label: 'Strategy & Growth', icon: TrendingUp },
    // Badge: leads with no contact for 3 or more days.
    { path: '/sales', label: 'Sales (CRO)', icon: Target, badge: summary?.stale_leads },
    { path: '/product', label: 'Product & R&D', icon: Package },
    { path: '/marketing', label: 'Marketing', icon: Megaphone },
    { path: '/operations', label: 'Operations & People', icon: Users },
    { path: '/finance', label: 'Finance', icon: CreditCard },
    { path: '/portfolio', label: 'Product Portfolio', icon: LayoutGrid },
    { path: '/capabilities', label: 'Company Capabilities', icon: Star },
    { path: '/reports', label: 'Reports & Analytics', icon: BarChart2 },
    { path: '/approvals', label: 'Approvals', icon: CheckCircle2, badge: unreadNotificationsCount },
    { path: '/knowledge', label: 'Knowledge Base', icon: BookOpen },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside
      className="sidebar"
      style={{
        width: collapsed ? '80px' : '255px',
        transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {/* Brand Header */}
      <div className="sidebar-logo-container" style={{ padding: collapsed ? '24px 12px 16px 12px' : '24px 20px 20px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <NavLink to="/" className="sidebar-brand">
            <div className="logo-infinity">
              <svg width="34" height="22" viewBox="0 0 48 30" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="infGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="50%" stopColor="#6366F1" />
                    <stop offset="100%" stopColor="#A855F7" />
                  </linearGradient>
                </defs>
                <path
                  d="M14 6C9.58 6 6 9.58 6 14C6 18.42 9.58 22 14 22C18.42 22 22 18.42 24 14C26 9.58 29.58 6 34 6C38.42 6 42 9.58 42 14C42 18.42 38.42 22 34 22C29.58 22 26 18.42 24 14C22 9.58 18.42 6 14 6Z"
                  stroke="url(#infGrad)"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            {!collapsed && (
              <div>
                <div className="brand-title">FounderOS</div>
                <div className="brand-tagline">Build • Manage • Grow</div>
              </div>
            )}
          </NavLink>

          {/* Collapse Toggle Button */}
          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: 'none',
                color: '#64748B',
                width: '24px',
                height: '24px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
              title="Collapse sidebar"
            >
              <ChevronLeft size={16} />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: 'none',
              color: '#94A3B8',
              width: '100%',
              marginTop: '10px',
              padding: '4px 0',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
            title="Expand sidebar"
          >
            <ChevronRight size={16} />
          </button>
        )}
      </div>

      {/* Nav List */}
      <nav className="sidebar-nav" style={{ padding: collapsed ? '10px 8px' : '10px 14px' }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              title={collapsed ? item.label : undefined}
              style={{
                justifyContent: collapsed ? 'center' : 'flex-start',
                padding: collapsed ? '10px 0' : '10px 14px',
              }}
            >
              <span className="nav-icon">
                <Icon size={18} />
              </span>
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && item.badge ? (
                <span className="nav-badge">{item.badge}</span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>

      {/* Sidebar Footer / System Status */}
      <div className="sidebar-footer" style={{ padding: collapsed ? '12px 6px' : '14px 14px 20px 14px' }}>
        <div className="system-status-card" style={{ padding: collapsed ? '12px 6px' : '16px', textAlign: collapsed ? 'center' : 'left' }}>
          <svg className="system-status-bg-art" viewBox="0 0 200 60" preserveAspectRatio="none">
            <path
              d="M0,60 L0,38 L30,28 L60,40 L100,20 L140,36 L175,22 L200,32 L200,60 Z"
              fill="#1E1B4B"
              opacity="0.8"
            />
            <path
              d="M0,60 L0,48 L45,35 L85,45 L130,28 L170,42 L200,36 L200,60 Z"
              fill="#2E1065"
              opacity="0.7"
            />
          </svg>
          <div className="system-status-header" style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}>
            <span className="status-dot"></span>
            {!collapsed && <span className="status-label">System Online</span>}
          </div>
          {!collapsed && (
            <>
              <div className="status-sub">All systems healthy</div>
              <div className="system-status-quote">
                "Dream Bigger.<br />Build Better."
              </div>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
