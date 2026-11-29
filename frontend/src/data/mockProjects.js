// src/data/mockProjects.js
// Demonstration data for Products & Projects

export const PIPELINE_STAGES = [
  'Idea',
  'Research',
  'Planning',
  'Development',
  'Testing',
  'Released'
];

export const mockProducts = [
  {
    id: 'prod-1',
    name: 'EduAI Platform',
    tagline: 'Adaptive AI-driven learning paths for STEM academies',
    stage: 'Development',
    owner: 'Pruthivi Raj',
    progress: 68,
    budget: '₹4,50,000',
    spent: '₹2,80,000',
    targetLaunch: 'Q1 2027',
    leadDept: 'Product & R&D',
    priority: 'High',
    milestones: [
      { title: 'Core LLM Tutor Pipeline', status: 'Completed', date: 'Oct 15' },
      { title: 'Interactive Code Sandbox', status: 'In Progress', date: 'Nov 30' },
      { title: 'Beta Testing with 5 Schools', status: 'Pending', date: 'Jan 15' },
    ],
    features: [
      { name: 'Voice-interactive problem solver', status: 'Review' },
      { name: 'Teacher analytics dashboard', status: 'Development' },
      { name: 'Automated quiz generator', status: 'Completed' },
    ],
  },
  {
    id: 'prod-2',
    name: 'FounderOS Core',
    tagline: 'Private, local-first startup orchestrator and executive AI',
    stage: 'Development',
    owner: 'Pruthivi Raj',
    progress: 74,
    budget: '₹6,00,000',
    spent: '₹3,40,000',
    targetLaunch: 'Q4 2026',
    leadDept: 'Strategy',
    priority: 'Urgent',
    milestones: [
      { title: 'Executive Dashboard UI', status: 'Completed', date: 'Nov 20' },
      { title: 'Department Context Modules', status: 'In Progress', date: 'Dec 05' },
      { title: 'Local LangGraph Orchestration', status: 'Planned', date: 'Dec 20' },
    ],
    features: [
      { name: 'Proactive Morning Briefing', status: 'Completed' },
      { name: 'Autonomous Expense Verification', status: 'Development' },
      { name: 'Decision Approval Gate', status: 'Completed' },
    ],
  },
  {
    id: 'prod-3',
    name: 'TalentScout AI',
    tagline: 'Algorithmic candidate ranking and automated screening agent',
    stage: 'Research',
    owner: 'Pruthivi Raj',
    progress: 35,
    budget: '₹1,80,000',
    spent: '₹45,000',
    targetLaunch: 'Q2 2027',
    leadDept: 'Operations & People',
    priority: 'Medium',
    milestones: [
      { title: 'Resume Parsing Benchmark', status: 'Completed', date: 'Nov 02' },
      { title: 'Fairness & Bias Audit', status: 'In Progress', date: 'Dec 15' },
      { title: 'ATS Integration Protocol', status: 'Pending', date: 'Feb 01' },
    ],
    features: [
      { name: 'Blind screening evaluation', status: 'Research' },
      { name: 'GitHub portfolio analyzer', status: 'Planning' },
    ],
  },
  {
    id: 'prod-4',
    name: 'PulseAnalytics Microservice',
    tagline: 'Real-time telemetry and revenue cohort analyzer',
    stage: 'Planning',
    owner: 'Pruthivi Raj',
    progress: 42,
    budget: '₹1,20,000',
    spent: '₹30,000',
    targetLaunch: 'Q1 2027',
    leadDept: 'Finance',
    priority: 'Medium',
    milestones: [
      { title: 'Event Schema Definition', status: 'Completed', date: 'Oct 28' },
      { title: 'TimescaleDB Partition Plan', status: 'In Progress', date: 'Dec 01' },
    ],
    features: [
      { name: 'Churn probability predictor', status: 'Planning' },
      { name: 'Stripe webhook listener', status: 'Testing' },
    ],
  },
  {
    id: 'prod-5',
    name: 'VentureDocs Engine',
    tagline: 'Automated term sheet and investor deck generator',
    stage: 'Idea',
    owner: 'Pruthivi Raj',
    progress: 15,
    budget: '₹90,000',
    spent: '₹10,000',
    targetLaunch: 'Q3 2027',
    leadDept: 'Marketing',
    priority: 'Low',
    milestones: [
      { title: 'Market demand interviews', status: 'In Progress', date: 'Nov 25' },
    ],
    features: [
      { name: 'Notion to Pitch deck exporter', status: 'Idea' },
    ],
  },
];
