// src/pages/Settings.jsx
import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import CompanySettings from '../components/sales/CompanySettings';
import PastProposals from '../components/sales/PastProposals';
import {
  Settings as SettingsIcon,
  Building2,
  User,
  Sliders,
  Bell,
  Shield,
  Key,
  Database,
  Check,
  Cpu,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Settings() {
  const { addToast } = useApp();
  const [searchParams] = useSearchParams();
  // Links such as /settings?tab=company open that tab directly.
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'profile');
  const [founderProfile, setFounderProfile] = useState({
    name: 'Pruthivi Raj',
    role: 'Founder & CEO',
    email: 'founder@founderos.local',
    startupName: 'FounderOS Ventures',
  });
  const [aiSettings, setAiSettings] = useState({
    modelName: 'Ollama: Qwen2.5-14B-Instruct',
    temperature: '0.4',
    autonomousThreshold: '₹5,000',
    morningBriefingTime: '08:30 AM',
  });

  const handleSaveProfile = (e) => {
    e.preventDefault();
    addToast('Founder profile settings saved.', 'success');
  };

  const handleSaveAi = (e) => {
    e.preventDefault();
    addToast('AI Orchestrator configuration updated.', 'success');
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', letterSpacing: '-0.4px' }}>
          Workspace Settings &amp; Configuration
        </h1>
        <p style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>
          Executive profile, AI agent parameters, backend API connections, and security controls
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '24px', alignItems: 'flex-start' }}>
        {/* Navigation Sidebar */}
        <div className="dashboard-card" style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {[
            { id: 'profile', label: 'Founder Profile', icon: User },
            { id: 'company', label: 'Company & Sales', icon: Building2 },
            { id: 'ai', label: 'AI Configuration', icon: Cpu },
            { id: 'security', label: 'Security & Auth', icon: Shield },
            { id: 'notifications', label: 'Notifications', icon: Bell },
            { id: 'integrations', label: 'API Integrations', icon: Key },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: isActive ? '#EEF2FF' : 'transparent',
                  color: isActive ? 'var(--primary)' : '#475569',
                  fontWeight: isActive ? '700' : '500',
                  fontSize: '13px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Setting Panel Content */}
        <div>
          {activeTab === 'profile' && (
            <div className="dashboard-card">
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A', marginBottom: '4px' }}>
                Founder &amp; Decision-Maker Profile
              </h3>
              <p style={{ fontSize: '12px', color: '#64748B', marginBottom: '18px' }}>
                Primary identity with supreme authority over financial, deployment, and AI actions.
              </p>

              <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '520px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Full Legal Name
                  </label>
                  <input
                    type="text"
                    value={founderProfile.name}
                    onChange={(e) => setFounderProfile({ ...founderProfile, name: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Executive Title
                  </label>
                  <input
                    type="text"
                    value={founderProfile.role}
                    onChange={(e) => setFounderProfile({ ...founderProfile, role: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Registered Startup Entity
                  </label>
                  <input
                    type="text"
                    value={founderProfile.startupName}
                    onChange={(e) => setFounderProfile({ ...founderProfile, startupName: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
                  />
                </div>

                <button type="submit" className="ai-action-btn" style={{ marginTop: '10px', width: 'fit-content', padding: '10px 20px' }}>
                  Save Profile Changes
                </button>
              </form>
            </div>
          )}

          {activeTab === 'company' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <CompanySettings />
              <PastProposals />
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="dashboard-card">
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A', marginBottom: '4px' }}>
                Local AI Strategic Orchestrator Configuration
              </h3>
              <p style={{ fontSize: '12px', color: '#64748B', marginBottom: '18px' }}>
                Parameters governing local Ollama &amp; LangGraph reasoning engines.
              </p>

              <form onSubmit={handleSaveAi} style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '520px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Local Model Architecture
                  </label>
                  <select
                    value={aiSettings.modelName}
                    onChange={(e) => setAiSettings({ ...aiSettings, modelName: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                  >
                    <option value="Ollama: Qwen2.5-14B-Instruct">Ollama: Qwen2.5-14B-Instruct (Recommended)</option>
                    <option value="Ollama: Llama-3.1-8B-Instruct">Ollama: Llama-3.1-8B-Instruct (Fast)</option>
                    <option value="Ollama: DeepSeek-Coder-V2">Ollama: DeepSeek-Coder-V2 (Code Focus)</option>
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                      Temperature
                    </label>
                    <input
                      type="text"
                      value={aiSettings.temperature}
                      onChange={(e) => setAiSettings({ ...aiSettings, temperature: e.target.value })}
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                      Auto-Approval Limit
                    </label>
                    <input
                      type="text"
                      value={aiSettings.autonomousThreshold}
                      onChange={(e) => setAiSettings({ ...aiSettings, autonomousThreshold: e.target.value })}
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
                    />
                  </div>
                </div>

                <button type="submit" className="ai-action-btn" style={{ marginTop: '10px', width: 'fit-content', padding: '10px 20px' }}>
                  Save AI Configuration
                </button>
              </form>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="dashboard-card">
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A', marginBottom: '4px' }}>
                Security &amp; Authorization Gates
              </h3>
              <p style={{ fontSize: '12px', color: '#64748B', marginBottom: '18px' }}>
                Designed for FastAPI backend authentication with strict founder isolation.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', background: '#F8FAFC', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: '700', color: '#0F172A' }}>Hardware Security Token / 2FA</div>
                    <div style={{ fontSize: '11.5px', color: '#64748B' }}>Enforce biometric verification for any approval &gt; ₹10,000</div>
                  </div>
                  <span style={{ fontSize: '12px', color: '#10B981', fontWeight: '700' }}>Active</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', background: '#F8FAFC', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: '700', color: '#0F172A' }}>Zero Silent Execution Policy</div>
                    <div style={{ fontSize: '11.5px', color: '#64748B' }}>AI prohibited from writing to production git or bank accounts without approval</div>
                  </div>
                  <span style={{ fontSize: '12px', color: '#10B981', fontWeight: '700' }}>Enforced</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="dashboard-card">
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A', marginBottom: '4px' }}>
                Notification Preferences
              </h3>
              <p style={{ fontSize: '12px', color: '#64748B', marginBottom: '18px' }}>
                Control cadence for morning briefing and urgent expense alarms.
              </p>
              <div style={{ fontSize: '13px', color: '#334155' }}>
                ✓ Daily Morning Briefing enabled at 08:30 AM.<br />
                ✓ Urgent approvals flagged instantly with browser notification badge.
              </div>
            </div>
          )}

          {activeTab === 'integrations' && (
            <div className="dashboard-card">
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A', marginBottom: '4px' }}>
                Backend API Integrations
              </h3>
              <p style={{ fontSize: '12px', color: '#64748B', marginBottom: '18px' }}>
                Configure connection strings for planned FastAPI &amp; MySQL microservices.
              </p>
              <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px', color: '#475569' }}>
                <strong>VITE_API_URL:</strong> {import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'}<br />
                <strong>Status:</strong> Ready for Docker Compose orchestrator connection.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
