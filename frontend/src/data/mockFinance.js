// src/data/mockFinance.js
// Demonstration data for Startup Financials

export const mockFinancialSummary = {
  totalRevenueYTD: '₹9,84,000',
  monthlyRunRate: '₹82,500',
  monthlyBurn: '₹34,200',
  netCashFlow: '+₹48,300',
  cashRunwayMonths: 18.4,
  cashInBank: '₹6,32,000',
  isDemoData: true,
};

export const mockMonthlyFinancialHistory = [
  { month: 'Jun', revenue: 45000, expenses: 31000, profit: 14000 },
  { month: 'Jul', revenue: 52000, expenses: 32500, profit: 19500 },
  { month: 'Aug', revenue: 58000, expenses: 35000, profit: 23000 },
  { month: 'Sep', revenue: 67000, expenses: 33000, profit: 34000 },
  { month: 'Oct', revenue: 74000, expenses: 36000, profit: 38000 },
  { month: 'Nov', revenue: 82500, expenses: 34200, profit: 48300 },
];

export const mockTransactions = [
  {
    id: 'tx-101',
    date: 'Nov 18, 2026',
    title: 'Cursor AI & GitHub Copilot Enterprise',
    category: 'Software Tools',
    amount: '₹8,500',
    type: 'Expense',
    status: 'Needs Review',
    vendor: 'Cursor Corp',
    approvedBy: null,
  },
  {
    id: 'tx-102',
    date: 'Nov 17, 2026',
    title: 'AWS Cloud Compute & GPU Cluster',
    category: 'Infrastructure',
    amount: '₹14,200',
    type: 'Expense',
    status: 'Approved',
    vendor: 'Amazon Web Services',
    approvedBy: 'Pruthivi Raj',
  },
  {
    id: 'tx-103',
    date: 'Nov 15, 2026',
    title: 'Enterprise Pilot Contract: Apex Academy',
    category: 'Subscription Revenue',
    amount: '₹45,000',
    type: 'Revenue',
    status: 'Settled',
    vendor: 'Apex Academy Group',
    approvedBy: 'Pruthivi Raj',
  },
  {
    id: 'tx-104',
    date: 'Nov 12, 2026',
    title: 'OpenAI API Token Credits',
    category: 'Software Tools',
    amount: '₹6,400',
    type: 'Expense',
    status: 'Approved',
    vendor: 'OpenAI LLC',
    approvedBy: 'Pruthivi Raj',
  },
  {
    id: 'tx-105',
    date: 'Nov 10, 2026',
    title: 'Monthly Retainer: Zenith Labs',
    category: 'Consulting Revenue',
    amount: '₹37,500',
    type: 'Revenue',
    status: 'Settled',
    vendor: 'Zenith Labs',
    approvedBy: 'Pruthivi Raj',
  },
  {
    id: 'tx-106',
    date: 'Nov 05, 2026',
    title: 'Google Workspace & Domain Renewals',
    category: 'Operations',
    amount: '₹2,600',
    type: 'Expense',
    status: 'Approved',
    vendor: 'Google Cloud',
    approvedBy: 'Pruthivi Raj',
  },
];

export const mockExpenseCategories = [
  { name: 'Software Tools', budget: 15000, spent: 14900, color: '#8B5CF6' },
  { name: 'Infrastructure (AWS/Cloud)', budget: 20000, spent: 14200, color: '#3B82F6' },
  { name: 'Marketing & Events', budget: 10000, spent: 5100, color: '#10B981' },
  { name: 'Operations & Legal', budget: 5000, spent: 2600, color: '#F59E0B' },
];
