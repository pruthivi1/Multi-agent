// src/services/assistantService.js
// Service layer for FounderOS AI Assistant & LangGraph backend orchestrator

import api from './api';
import { mockAiAssistantWidget } from '../data/mockDashboard';

class AssistantService {
  /**
   * Fetch morning executive briefing / dashboard widget data
   */
  async getMorningBriefing() {
    try {
      // Backend integration endpoint: GET /assistant/briefing
      // Fallback to local demonstration dataset until backend is live
      return mockAiAssistantWidget;
    } catch (error) {
      console.warn('[AssistantService] Falling back to demonstration briefing:', error);
      return mockAiAssistantWidget;
    }
  }

  /**
   * Send a query or directive to the strategic AI assistant
   * @param {string} prompt
   * @param {string} departmentContext - e.g., 'all', 'finance', 'product', 'marketing'
   */
  async sendMessage(prompt, departmentContext = 'all') {
    try {
      // In production:
      // return await api.post('/assistant/chat', { prompt, context: departmentContext });

      // Demonstration mock response
      return {
        id: `msg-${Date.now()}`,
        sender: 'ai',
        text: `Analysis: Evaluated your prompt regarding "${prompt}" across the ${departmentContext} domain. Recommendation: Ensure core milestone constraints are preserved before expanding scope.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        confidence: 0.94,
        isDemoResponse: true,
      };
    } catch (error) {
      console.error('[AssistantService] sendMessage error:', error);
      throw error;
    }
  }

  /**
   * Get available conversation threads
   */
  async getConversations() {
    return [
      { id: 'conv-1', title: 'Q4 Product Roadmap & Milestone Planning', date: 'Today', department: 'Product' },
      { id: 'conv-2', title: 'Budget Allocation & Software Tool Audit', date: 'Yesterday', department: 'Finance' },
      { id: 'conv-3', title: 'Tech Expo 2026 Inbound Lead Strategy', date: 'Nov 17', department: 'Marketing' },
    ];
  }
}

export const assistantService = new AssistantService();
export default assistantService;
