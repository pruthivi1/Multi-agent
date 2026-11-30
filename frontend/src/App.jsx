// src/App.jsx
import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import SalesProvider from './context/SalesProvider';
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';
import GlobalSearchModal from './components/common/GlobalSearchModal';
import QuickActionModals from './components/common/QuickActionModals';
import ToastContainer from './components/common/ToastContainer';

// Pages
import Home from './pages/Home';
import AIAssistant from './pages/AIAssistant';
import Strategy from './pages/Strategy';
import ProductResearch from './pages/ProductResearch';
import Marketing from './pages/Marketing';
import Operations from './pages/Operations';
import Finance from './pages/Finance';
import Portfolio from './pages/Portfolio';
import Capabilities from './pages/Capabilities';
import Reports from './pages/Reports';
import Approvals from './pages/Approvals';
import KnowledgeBase from './pages/KnowledgeBase';
import Settings from './pages/Settings';
import Sales from './pages/Sales';
import LeadDetail from './pages/LeadDetail';
import ProposalEditor from './pages/ProposalEditor';
import EmailEditor from './pages/EmailEditor';
import ReviewEditor from './pages/ReviewEditor';

export default function App() {
  return (
    <AppProvider>
      <SalesProvider>
        <HashRouter>
          <div className="app-container">
            {/* Left Sidebar Navigation */}
            <Sidebar />

            {/* Main Content Workspace */}
            <div className="main-wrapper">
              {/* Global Topbar with Search, Notifications & Profile */}
              <Topbar />

              {/* Scrollable View Content with React Router */}
              <main style={{ flex: 1 }}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/ai-assistant" element={<AIAssistant />} />
                  <Route path="/strategy" element={<Strategy />} />
                  <Route path="/sales" element={<Sales />} />
                  <Route path="/sales/leads/:id" element={<LeadDetail />} />
                  <Route path="/sales/proposals/:id" element={<ProposalEditor />} />
                  <Route path="/sales/emails/:id" element={<EmailEditor />} />
                  <Route path="/sales/reviews/:id" element={<ReviewEditor />} />
                  <Route path="/product" element={<ProductResearch />} />
                  <Route path="/marketing" element={<Marketing />} />
                  <Route path="/operations" element={<Operations />} />
                  <Route path="/finance" element={<Finance />} />
                  <Route path="/portfolio" element={<Portfolio />} />
                  <Route path="/capabilities" element={<Capabilities />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/approvals" element={<Approvals />} />
                  <Route path="/knowledge" element={<KnowledgeBase />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>

            {/* Interactive Global Modals and Notifications */}
            <GlobalSearchModal />
            <QuickActionModals />
            <ToastContainer />
          </div>
        </HashRouter>
      </SalesProvider>
    </AppProvider>
  );
}
