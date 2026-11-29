// src/context/AppContext.jsx
// Global application context for FounderOS UI state, notifications, search, modals, and toasts

import React, { createContext, useContext, useState, useEffect } from 'react';
import { mockProducts } from '../data/mockProjects';
import { mockTransactions } from '../data/mockFinance';
import { mockApprovals } from '../data/mockApprovals';
import { mockCapabilities } from '../data/mockCapabilities';

const AppContext = createContext();

export function AppProvider({ children }) {
  // Global Search Modal State
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  // Notifications State
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(3);
  const [notifications, setNotifications] = useState([
    { id: 'notif-1', text: 'Software expense ₹8,500 needs review and approval', time: '10m ago', unread: true, link: '/approvals' },
    { id: 'notif-2', text: 'EduAI Platform Milestone 1 completed by dev team', time: '1h ago', unread: true, link: '/product' },
    { id: 'notif-3', text: 'Q4 Marketing Campaign draft is awaiting your green light', time: '2h ago', unread: true, link: '/marketing' },
  ]);
  const [isNotificationMenuOpen, setIsNotificationMenuOpen] = useState(false);

  // Active Quick Action Modal State ('project' | 'expense' | 'campaign' | 'idea' | 'task' | 'report' | null)
  const [activeModal, setActiveModal] = useState(null);

  // Toast System State
  const [toasts, setToasts] = useState([]);

  const addToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Keyboard shortcut Ctrl+K / Cmd+K listener for global search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setActiveModal(null);
        setIsNotificationMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Filter local search across entities
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const q = searchQuery.toLowerCase();
    const results = [];

    // Search Products
    mockProducts.forEach((p) => {
      if (p.name.toLowerCase().includes(q) || p.tagline.toLowerCase().includes(q)) {
        results.push({ type: 'Product', title: p.name, subtitle: p.tagline, link: '/product' });
      }
    });

    // Search Finance
    mockTransactions.forEach((tx) => {
      if (tx.title.toLowerCase().includes(q) || tx.category.toLowerCase().includes(q)) {
        results.push({ type: 'Finance', title: tx.title, subtitle: `${tx.amount} • ${tx.category}`, link: '/finance' });
      }
    });

    // Search Approvals
    mockApprovals.forEach((appr) => {
      if (appr.title.toLowerCase().includes(q) || appr.category.toLowerCase().includes(q)) {
        results.push({ type: 'Approval', title: appr.title, subtitle: `${appr.priority} • ${appr.status}`, link: '/approvals' });
      }
    });

    // Search Capabilities
    mockCapabilities.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)) {
        results.push({ type: 'Capability', title: c.name, subtitle: `Level: ${c.currentLevel}`, link: '/capabilities' });
      }
    });

    setSearchResults(results);
  }, [searchQuery]);

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    setUnreadNotificationsCount(0);
    addToast('All notifications marked as read', 'success');
  };

  return (
    <AppContext.Provider
      value={{
        isSearchOpen,
        setIsSearchOpen,
        searchQuery,
        setSearchQuery,
        searchResults,
        unreadNotificationsCount,
        notifications,
        isNotificationMenuOpen,
        setIsNotificationMenuOpen,
        markAllNotificationsRead,
        activeModal,
        setActiveModal,
        toasts,
        addToast,
        removeToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

export default AppContext;
