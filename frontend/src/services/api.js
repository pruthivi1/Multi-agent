// src/services/api.js
// Centralized Axios client for FounderOS backend integration (FastAPI)

import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Request interceptor for future Auth headers / Session tokens
api.interceptors.request.use(
  (config) => {
    // In production, session tokens from secure storage can be appended
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor with graceful error handling
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const customError = {
      message: error.response?.data?.detail || error.message || 'An unexpected network error occurred.',
      status: error.response?.status,
      timestamp: new Date().toISOString(),
    };
    return Promise.reject(customError);
  }
);

export default api;
