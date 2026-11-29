import React from 'react';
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
  Settings
} from 'lucide-react';

export default function Sidebar({ activeTab, onTabSelect }) {
  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'ai-assistant', label: 'AI Assistant', icon: Sparkles },
    { id: 'strategy', label: 'Strategy & Growth', icon: TrendingUp },
    { id: 'product', label: 'Product & R&D', icon: Package },
    { id: 'marketing', label: 'Marketing', icon: Megaphone },
    { id: 'operations', label: 'Operations & People', icon: Users },
    { id: 'finance', label: 'Finance', icon: CreditCard },
    { id: 'portfolio', label: 'Product Portfolio', icon: LayoutGrid },
    { id: 'capabilities', label: 'Company Capabilities', icon: Star },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart2 },
    { id: 'approvals', label: 'Approvals', icon: CheckCircle2, badge: 3 },
    { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="sidebar">
      {/* Brand Header */}
      <div className="sidebar-logo-container">
        <a href="#home" className="sidebar-brand">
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
          <div>
            <div className="brand-title">FounderOS</div>
            <div className="brand-tagline">Build • Manage • Grow</div>
          </div>
        </a>
      </div>

      {/* Nav List */}
      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = (activeTab || 'home') === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabSelect && onTabSelect(item.id)}
              className={`nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">
                <Icon size={18} strokeWidth={isActive ? 2.3 : 1.9} />
              </span>
              <span>{item.label}</span>
              {item.badge && <span className="nav-badge">{item.badge}</span>}
            </button>
          );
        })}
      </nav>

      {/* Sidebar Footer / System Status */}
      <div className="sidebar-footer">
        <div className="system-status-card">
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
          <div className="system-status-header">
            <span className="status-dot"></span>
            <span className="status-label">System Online</span>
          </div>
          <div className="status-sub">All systems healthy</div>
          <div className="system-status-quote">
            "Dream Bigger.<br />Build Better."
          </div>
        </div>
      </div>
    </aside>
  );
}
