// src/services/salesService.js
// Sales (CRO agent) API. api.js already prefixes /api/v1 and returns response.data.
import api from './api';

export const salesService = {
  listLeads: (params) => api.get('/sales/leads', { params }),
  getLead: (id) => api.get(`/sales/leads/${id}`),
  createLead: (body) => api.post('/sales/leads', body),
  updateLead: (id, patch) => api.patch(`/sales/leads/${id}`, patch),
  deleteLead: (id) => api.delete(`/sales/leads/${id}`),
  addContact: (id, body) => api.post(`/sales/leads/${id}/contacts`, body),
  deleteContact: (id, contactId) => api.delete(`/sales/leads/${id}/contacts/${contactId}`),
  logInteraction: (id, body) => api.post(`/sales/leads/${id}/interactions`, body),
  pipelineSummary: () => api.get('/sales/pipeline/summary'),
  activity: (limit) => api.get('/sales/activity', { params: { limit } }),

  // Agent runs: each returns a task to poll.
  startResearch: (id) => api.post(`/sales/leads/${id}/research`),
  startScore: (id) => api.post(`/sales/leads/${id}/score`),
  startCallPrep: (id) => api.post(`/sales/leads/${id}/call-prep`),
  startProposal: (id) => api.post(`/sales/leads/${id}/proposal`),
  startFollowUp: (id, instruction) => api.post(`/sales/leads/${id}/follow-up`, { instruction }),
  checkFollowUps: () => api.post('/sales/follow-ups/check'),
  closeLead: (id, body) => api.post(`/sales/leads/${id}/close`, body),
  startReview: (id) => api.post(`/sales/leads/${id}/review`),
  startObjections: (id) => api.post(`/sales/leads/${id}/objections`),
  getTask: (taskId) => api.get(`/sales/agent-tasks/${taskId}`),

  recordProposal: (leadId, body) => api.post(`/sales/leads/${leadId}/proposals/past`, body),
  removeProposal: (id) => api.delete(`/sales/proposals/${id}`),
  getProposal: (id) => api.get(`/sales/proposals/${id}`),
  updateProposal: (id, patch) => api.patch(`/sales/proposals/${id}`, patch),
  proposalPdf: (id) => api.post(`/sales/proposals/${id}/pdf`, null, { responseType: 'blob', timeout: 30000 }),
  markSent: (id) => api.post(`/sales/proposals/${id}/sent`),
  saveAsTemplate: (id) => api.post(`/sales/proposals/${id}/template`),

  getEmail: (id) => api.get(`/sales/emails/${id}`),
  updateEmail: (id, patch) => api.patch(`/sales/emails/${id}`, patch),
  markEmailSent: (id) => api.post(`/sales/emails/${id}/sent`),

  getReview: (id) => api.get(`/sales/reviews/${id}`),
  updateReview: (id, patch) => api.patch(`/sales/reviews/${id}`, patch),

  // The company brain
  listKnowledge: (kind) => api.get('/knowledge', { params: { kind } }),
  searchKnowledge: (q, kind) => api.get('/knowledge/search', { params: { q, kind }, timeout: 90000 }),
  addKnowledge: (body) => api.post('/knowledge', body),
  updateKnowledge: (id, patch) => api.patch(`/knowledge/${id}`, patch),
  deleteKnowledge: (id) => api.delete(`/knowledge/${id}`),

  listApprovals: () => api.get('/approvals'),
  approve: (approvalId, revision) => api.post(`/approvals/${approvalId}/approve`, { revision }),
  reject: (approvalId, revision, note) => api.post(`/approvals/${approvalId}/reject`, { revision, note }),

  listTemplates: () => api.get('/knowledge/proposals'),
  addTemplate: (body) => api.post('/knowledge/proposals', body),
  deleteTemplate: (id) => api.delete(`/knowledge/proposals/${id}`),

  getCompany: () => api.get('/workspace/settings'),
  saveCompany: (body) => api.put('/workspace/settings', body),
};

export default salesService;
