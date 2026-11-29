import React from 'react';
import { Search, Bell } from 'lucide-react';

export default function Header() {
  return (
    <header className="app-header">
      {/* Search Input Bar */}
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <Search size={18} color="#94A3B8" />
          <input
            type="text"
            placeholder="Search anything... (⌘ + K)"
            aria-label="Search"
          />
        </div>
      </div>

      {/* Header Actions: Notification & Profile */}
      <div className="header-actions">
        {/* Notification Bell */}
        <button className="header-icon-btn" aria-label="Notifications">
          <Bell size={19} />
          <span className="badge-dot">3</span>
        </button>

        {/* User Profile */}
        <div className="user-profile">
          <img
            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80"
            alt="Pruthivi Raj"
            className="user-avatar"
            onError={(e) => {
              // Fallback avatar in case remote image fails
              e.currentTarget.src = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&h=120&q=80";
            }}
          />
          <div className="user-info">
            <span className="user-name">Pruthivi Raj</span>
            <span className="user-role">Founder &amp; CEO</span>
          </div>
        </div>
      </div>
    </header>
  );
}
