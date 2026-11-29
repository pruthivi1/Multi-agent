// src/components/layout/Topbar.jsx
import React, { useState, useRef, useEffect } from 'react';
import { Search, Bell, Check, ArrowRight, User, Settings, LogOut, Shield } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useNavigate } from 'react-router-dom';

export default function Topbar() {
  const {
    setIsSearchOpen,
    unreadNotificationsCount,
    notifications,
    isNotificationMenuOpen,
    setIsNotificationMenuOpen,
    markAllNotificationsRead,
  } = useApp();

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const navigate = useNavigate();

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotificationMenuOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [setIsNotificationMenuOpen]);

  return (
    <header className="app-header">
      {/* Search Input Bar (triggers Global Search Modal or searches directly) */}
      <div className="search-bar-container">
        <div
          className="search-input-wrapper"
          onClick={() => setIsSearchOpen(true)}
          style={{ cursor: 'pointer' }}
        >
          <Search size={18} color="#94A3B8" />
          <input
            type="text"
            readOnly
            placeholder="Search anything... (⌘ + K)"
            aria-label="Search"
            style={{ cursor: 'pointer' }}
          />
          <span
            style={{
              fontSize: '11px',
              fontWeight: '700',
              color: '#94A3B8',
              backgroundColor: '#F1F5F9',
              padding: '2px 6px',
              borderRadius: '6px',
            }}
          >
            ⌘K
          </span>
        </div>
      </div>

      {/* Header Actions: Notification & Profile */}
      <div className="header-actions">
        {/* Notification Bell & Dropdown */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            className="header-icon-btn"
            aria-label="Notifications"
            onClick={() => setIsNotificationMenuOpen(!isNotificationMenuOpen)}
          >
            <Bell size={19} />
            {unreadNotificationsCount > 0 && (
              <span className="badge-dot">{unreadNotificationsCount}</span>
            )}
          </button>

          {isNotificationMenuOpen && (
            <div
              style={{
                position: 'absolute',
                top: '50px',
                right: '0',
                width: '320px',
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                boxShadow: '0 15px 35px -5px rgba(0, 0, 0, 0.15)',
                border: '1px solid #E2E8F0',
                padding: '12px',
                zIndex: 100,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: '8px',
                  borderBottom: '1px solid #F1F5F9',
                  marginBottom: '8px',
                }}
              >
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A' }}>
                  Notifications ({unreadNotificationsCount})
                </span>
                {unreadNotificationsCount > 0 && (
                  <button
                    onClick={markAllNotificationsRead}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '11.5px',
                      color: 'var(--primary)',
                      cursor: 'pointer',
                      fontWeight: '600',
                    }}
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {notifications.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => {
                      setIsNotificationMenuOpen(false);
                      navigate(notif.link);
                    }}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      backgroundColor: notif.unread ? '#F5F3FF' : '#F8FAFC',
                      cursor: 'pointer',
                      fontSize: '12px',
                      color: '#334155',
                      lineHeight: '1.4',
                    }}
                  >
                    <div>{notif.text}</div>
                    <div style={{ fontSize: '10px', color: '#94A3B8', marginTop: '4px' }}>
                      {notif.time}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div style={{ position: 'relative' }} ref={profileRef}>
          <div
            className="user-profile"
            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
          >
            <img
              src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80"
              alt="Pruthivi Raj"
              className="user-avatar"
              onError={(e) => {
                e.currentTarget.src =
                  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&h=120&q=80';
              }}
            />
            <div className="user-info">
              <span className="user-name">Pruthivi Raj</span>
              <span className="user-role">Founder &amp; CEO</span>
            </div>
          </div>

          {isProfileMenuOpen && (
            <div
              style={{
                position: 'absolute',
                top: '52px',
                right: '0',
                width: '240px',
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                boxShadow: '0 15px 35px -5px rgba(0, 0, 0, 0.15)',
                border: '1px solid #E2E8F0',
                padding: '12px',
                zIndex: 100,
              }}
            >
              <div style={{ padding: '4px 8px 10px 8px', borderBottom: '1px solid #F1F5F9' }}>
                <div style={{ fontSize: '13px', fontWeight: '800', color: '#0F172A' }}>
                  Pruthivi Raj
                </div>
                <div style={{ fontSize: '11px', color: '#64748B' }}>
                  Sole Decision Maker • Founder
                </div>
                <div style={{ fontSize: '10.5px', color: '#10B981', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span className="status-dot"></span> Workspace: Alpha Venture #1
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '8px' }}>
                <button
                  onClick={() => { setIsProfileMenuOpen(false); navigate('/settings'); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'transparent',
                    fontSize: '12.5px',
                    color: '#334155',
                    cursor: 'pointer',
                    width: '100%',
                    textAlign: 'left',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <Settings size={15} color="#64748B" /> Settings &amp; Preferences
                </button>
                <button
                  onClick={() => { setIsProfileMenuOpen(false); navigate('/capabilities'); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'transparent',
                    fontSize: '12.5px',
                    color: '#334155',
                    cursor: 'pointer',
                    width: '100%',
                    textAlign: 'left',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <Shield size={15} color="#64748B" /> Company Capabilities
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
