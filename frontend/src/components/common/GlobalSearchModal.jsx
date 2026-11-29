// src/components/common/GlobalSearchModal.jsx
import React, { useRef, useEffect } from 'react';
import { Search, X, ArrowRight, Package, CreditCard, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useNavigate } from 'react-router-dom';

export default function GlobalSearchModal() {
  const { isSearchOpen, setIsSearchOpen, searchQuery, setSearchQuery, searchResults } = useApp();
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isSearchOpen]);

  if (!isSearchOpen) return null;

  const handleSelect = (link) => {
    setIsSearchOpen(false);
    setSearchQuery('');
    navigate(link);
  };

  const getIcon = (type) => {
    switch (type) {
      case 'Product':
        return <Package size={16} color="#6366F1" />;
      case 'Finance':
        return <CreditCard size={16} color="#10B981" />;
      case 'Approval':
        return <CheckCircle2 size={16} color="#EF4444" />;
      default:
        return <ShieldCheck size={16} color="#8B5CF6" />;
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(12, 16, 36, 0.65)',
        backdropFilter: 'blur(5px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '100px',
      }}
      onClick={() => setIsSearchOpen(false)}
    >
      <div
        style={{
          width: '90%',
          maxWidth: '580px',
          backgroundColor: '#FFFFFF',
          borderRadius: '18px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          border: '1px solid #E2E8F0',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '16px 20px',
            borderBottom: '1px solid #F1F5F9',
            gap: '12px',
          }}
        >
          <Search size={20} color="#94A3B8" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search projects, finance, capabilities, tasks... (ESC to close)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: '15px',
              color: '#0F172A',
              fontFamily: 'inherit',
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Results or Empty State */}
        <div style={{ maxHeight: '380px', overflowY: 'auto', padding: '12px' }}>
          {!searchQuery.trim() ? (
            <div style={{ padding: '24px 16px', textAlign: 'center', color: '#64748B', fontSize: '13px' }}>
              Type to search anything across FounderOS (e.g. "EduAI", "Cursor", "Campaign", "Websites")
            </div>
          ) : searchResults.length === 0 ? (
            <div style={{ padding: '24px 16px', textAlign: 'center', color: '#94A3B8', fontSize: '13.5px' }}>
              No matches found for "{searchQuery}".
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {searchResults.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => handleSelect(item.link)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    backgroundColor: '#F8FAFC',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#EEF2FF';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#F8FAFC';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        background: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {getIcon(item.type)}
                    </div>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: '700', color: '#0F172A' }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                        <span style={{ fontWeight: '600', color: '#6366F1' }}>{item.type}</span> • {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <ArrowRight size={14} color="#94A3B8" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div
          style={{
            padding: '10px 18px',
            backgroundColor: '#F8FAFC',
            borderTop: '1px solid #F1F5F9',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '11px',
            color: '#94A3B8',
          }}
        >
          <span>Use <strong>ESC</strong> to close</span>
          <span>Click item to navigate</span>
        </div>
      </div>
    </div>
  );
}
