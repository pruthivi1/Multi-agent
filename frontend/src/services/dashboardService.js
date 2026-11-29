// src/services/dashboardService.js
// Service layer for executive dashboard data

import api from './api';
import {
  mockKpis,
  mockPerformanceData,
  mockSchedule,
  mockDepartments,
  mockRecentActivities,
} from '../data/mockDashboard';

class DashboardService {
  async getKpis() {
    // Backend endpoint: GET /dashboard/kpis
    return mockKpis;
  }

  async getPerformanceData(timeframe = '30d') {
    // Backend endpoint: GET /dashboard/performance?timeframe=${timeframe}
    return mockPerformanceData;
  }

  async getSchedule() {
    // Backend endpoint: GET /dashboard/schedule
    return mockSchedule;
  }

  async getDepartments() {
    // Backend endpoint: GET /dashboard/departments
    return mockDepartments;
  }

  async getRecentActivities() {
    // Backend endpoint: GET /dashboard/activities
    return mockRecentActivities;
  }
}

export const dashboardService = new DashboardService();
export default dashboardService;
