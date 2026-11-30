// Shared constants and formatting for the Sales screens.

// Must match LeadStage in backend/app/models/sales.py.
export const STAGES = [
  { id: 'new', label: 'New', color: '#6366F1' },
  { id: 'qualified', label: 'Qualified', color: '#8B5CF6' },
  { id: 'discovery', label: 'Discovery', color: '#06B6D4' },
  { id: 'proposal_sent', label: 'Proposal Sent', color: '#0284C7' },
  { id: 'negotiation', label: 'Negotiation', color: '#F59E0B' },
  { id: 'won', label: 'Won', color: '#10B981' },
  { id: 'lost', label: 'Lost', color: '#94A3B8' },
];

export const stageLabel = (id) => STAGES.find((s) => s.id === id)?.label ?? id;

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export const formatINR = (value) => (value === null || value === undefined ? 'No value set' : inr.format(value));

export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

export function timeAgo(iso) {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / (60 * 24))}d ago`;
}

export const EMAIL_STATUS = {
  draft: 'Draft',
  approved: 'Approved, ready to send',
  sent: 'Sent',
};

// A reminder is a date; it falls due at 9:00 on this computer.
export const toDateInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const fromDateInput = (value) => (value ? new Date(`${value}T09:00`).toISOString() : null);
export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const REVIEW_STATUS = {
  draft: 'Draft',
  approved: 'In the company brain',
};

// Must match KnowledgeKind in backend/app/schemas/proposal.py.
export const KNOWLEDGE_KINDS = {
  win_loss: 'Win/loss',
  objection: 'Objection',
  case_study: 'Case study',
  offer: 'Offer',
  proposal: 'Past proposal',
};

export const isClosed = (stage) => stage === 'won' || stage === 'lost';

export const PROPOSAL_STATUS = {
  draft: 'Draft',
  approved: 'Approved, ready to send',
  sent: 'Sent',
  accepted: 'Accepted',
  rejected: 'Declined by client',
};

// Empty for won and lost leads: the API sends no day count for them.
export function contactAge(lead) {
  const days = lead.days_since_contact;
  if (days === null || days === undefined) return '';
  if (!lead.last_contact_at) return `Never contacted · added ${days < 1 ? 'today' : `${days}d ago`}`;
  return days < 1 ? 'Contacted in the last day' : `Last contact ${days}d ago`;
}

// Only ever link to web addresses: these values come from forms and web search results.
export function externalUrl(value) {
  const text = (value || '').trim();
  if (/^https?:\/\//i.test(text)) return text;
  if (/^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(text)) return `https://${text}`;
  return null;
}

export function errorText(error) {
  if (!error?.status) return "Can't reach the backend. Check that it is running on port 8000.";
  // FastAPI sends a list of problems for invalid input (422) and a string otherwise.
  if (Array.isArray(error.message)) {
    return error.message.map((m) => `${m.loc?.at(-1) ?? 'input'}: ${m.msg}`).join('. ');
  }
  return String(error.message);
}
