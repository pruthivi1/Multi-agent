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
  startResearch: (id) => api.post(`/sales/leads/${id}/research`),
  startScore: (id) => api.post(`/sales/leads/${id}/score`),
  getTask: (taskId) => api.get(`/sales/agent-tasks/${taskId}`),
  getCompany: () => api.get('/workspace/settings'),
  saveCompany: (body) => api.put('/workspace/settings', body),
};

export default salesService;
