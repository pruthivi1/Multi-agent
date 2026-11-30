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
  getTask: (taskId) => api.get(`/sales/agent-tasks/${taskId}`),

  getProposal: (id) => api.get(`/sales/proposals/${id}`),
  updateProposal: (id, patch) => api.patch(`/sales/proposals/${id}`, patch),
  proposalPdf: (id) => api.post(`/sales/proposals/${id}/pdf`, null, { responseType: 'blob', timeout: 30000 }),
  markSent: (id) => api.post(`/sales/proposals/${id}/sent`),
  saveAsTemplate: (id) => api.post(`/sales/proposals/${id}/template`),

  getEmail: (id) => api.get(`/sales/emails/${id}`),
  updateEmail: (id, patch) => api.patch(`/sales/emails/${id}`, patch),
  markEmailSent: (id) => api.post(`/sales/emails/${id}/sent`),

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
