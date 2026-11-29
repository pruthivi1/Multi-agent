// src/pages/Finance.jsx
import React, { useState } from 'react';
import {
  CreditCard,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  AlertCircle,
  FileText,
  Filter,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';
import {
  mockFinancialSummary,
  mockMonthlyFinancialHistory,
  mockTransactions,
  mockExpenseCategories,
} from '../data/mockFinance';
import { useApp } from '../context/AppContext';

export default function Finance() {
  const { setActiveModal, addToast } = useApp();
  const [filterType, setFilterType] = useState('All');

  const filteredTx =
    filterType === 'All'
      ? mockTransactions
      : mockTransactions.filter((tx) => tx.type === filterType);

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', letterSpacing: '-0.4px' }}>
              Financial Command Center
            </h1>
            <span
              style={{
                fontSize: '11px',
                fontWeight: '700',
                backgroundColor: '#FFFBEB',
                color: '#D97706',
                border: '1px solid #FDE68A',
                padding: '2px 8px',
                borderRadius: '6px',
              }}
            >
              Demonstration Dataset
            </span>
          </div>
          <p style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>
            Burn rate monitoring, verified cashflow ledger, and budget allocation
          </p>
        </div>

        <button
          onClick={() => setActiveModal('expense')}
          className="ai-action-btn"
          style={{ padding: '8px 16px' }}
        >
          <Plus size={16} /> Log Expense
        </button>
      </div>

      {/* Top 4 Financial Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '18px' }}>
        <div className="dashboard-card">
          <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', marginBottom: '4px' }}>
            MONTHLY RUN RATE (MRR)
          </div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#0F172A' }}>
            {mockFinancialSummary.monthlyRunRate}
          </div>
          <div style={{ fontSize: '12px', color: '#10B981', fontWeight: '600', marginTop: '4px' }}>
            ↑ +18% vs last month
          </div>
        </div>

        <div className="dashboard-card">
          <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', marginBottom: '4px' }}>
            MONTHLY CASH BURN
          </div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#0F172A' }}>
            {mockFinancialSummary.monthlyBurn}
          </div>
          <div style={{ fontSize: '12px', color: '#10B981', fontWeight: '600', marginTop: '4px' }}>
            -4% budget variance (Healthy)
          </div>
        </div>

        <div className="dashboard-card">
          <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', marginBottom: '4px' }}>
            NET MONTHLY CASHFLOW
          </div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#10B981' }}>
            {mockFinancialSummary.netCashFlow}
          </div>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '500', marginTop: '4px' }}>
            Cash positive operation
          </div>
        </div>

        <div className="dashboard-card">
          <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', marginBottom: '4px' }}>
            CASH RUNWAY
          </div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: 'var(--primary)' }}>
            {mockFinancialSummary.cashRunwayMonths} Months
          </div>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '500', marginTop: '4px' }}>
            Balance: {mockFinancialSummary.cashInBank}
          </div>
        </div>
      </div>

      {/* Revenue vs Expenses Recharts Bar Chart */}
      <div className="dashboard-card">
        <div className="card-header-row">
          <div className="card-title-group">
            <span className="card-title-icon">
              <CreditCard size={20} />
            </span>
            <span className="card-title-text">Revenue vs Expenses (Past 6 Months)</span>
          </div>
        </div>

        <div style={{ width: '100%', height: '240px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={mockMonthlyFinancialHistory}
              margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
            >
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 12 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 12 }} tickFormatter={(v) => `₹${v/1000}k`} />
              <Tooltip formatter={(val) => `₹${val.toLocaleString()}`} />
              <Legend />
              <Bar dataKey="revenue" name="Revenue (INR)" fill="#6366F1" radius={[6, 6, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses (INR)" fill="#F43F5E" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Verified Transaction Ledger */}
      <div className="dashboard-card">
        <div className="card-header-row">
          <div className="card-title-group">
            <span className="card-title-text">Recent Transaction Ledger</span>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            {['All', 'Revenue', 'Expense'].map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  fontSize: '11.5px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  backgroundColor: filterType === t ? 'var(--primary)' : '#FFFFFF',
                  color: filterType === t ? '#FFFFFF' : '#475569',
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {filteredTx.map((tx) => (
            <div
              key={tx.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
              }}
            >
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: '700', color: '#0F172A' }}>
                  {tx.title}
                </div>
                <div style={{ fontSize: '11.5px', color: '#64748B', display: 'flex', gap: '10px', marginTop: '2px' }}>
                  <span>{tx.vendor}</span>
                  <span>•</span>
                  <span>{tx.category}</span>
                  <span>•</span>
                  <span>{tx.date}</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    backgroundColor:
                      tx.status === 'Needs Review'
                        ? '#FEF2F2'
                        : '#ECFDF5',
                    color:
                      tx.status === 'Needs Review'
                        ? '#EF4444'
                        : '#10B981',
                  }}
                >
                  {tx.status}
                </span>

                <div
                  style={{
                    fontSize: '14.5px',
                    fontWeight: '800',
                    color: tx.type === 'Revenue' ? '#10B981' : '#0F172A',
                    minWidth: '85px',
                    textAlign: 'right',
                  }}
                >
                  {tx.type === 'Revenue' ? `+${tx.amount}` : `-${tx.amount}`}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
