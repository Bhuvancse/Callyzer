import axios from 'axios';

// ⚠️ UPDATE THIS URL to your backend
const API_BASE_URL = 'https://voiceflow-app-3.preview.emergentagent.com/api';

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

export const api = {
  setAuthToken: (token) => {
    axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  },
  clearAuthToken: () => {
    delete axiosInstance.defaults.headers.common['Authorization'];
  },

  // Auth
  login: (email, password) => axiosInstance.post('/auth/login', { email, password }),
  register: (name, email, password, role) => axiosInstance.post('/auth/register', { name, email, password, role }),
  getProfile: () => axiosInstance.get('/auth/me'),

  // Calls
  getCalls: (params = {}) => axiosInstance.get('/calls', { params }),
  createCall: (data) => axiosInstance.post('/calls', data),
  deleteCall: (id) => axiosInstance.delete(`/calls/${id}`),

  // Leads
  getLeads: (params = {}) => axiosInstance.get('/leads', { params }),
  createLead: (data) => axiosInstance.post('/leads', data),
  updateLead: (id, data) => axiosInstance.put(`/leads/${id}`, data),
  deleteLead: (id) => axiosInstance.delete(`/leads/${id}`),

  // Teams
  getTeams: () => axiosInstance.get('/teams'),
  createTeam: (data) => axiosInstance.post('/teams', data),
  getTeamMembers: (teamId) => axiosInstance.get(`/teams/${teamId}/members`),
  addTeamMember: (teamId, email) => axiosInstance.post(`/teams/${teamId}/members`, { user_email: email }),
  removeTeamMember: (teamId, userId) => axiosInstance.delete(`/teams/${teamId}/members/${userId}`),

  // Analytics
  getDashboardStats: (params = {}) => axiosInstance.get('/analytics/dashboard', { params }),
  getChartData: (days = 7) => axiosInstance.get('/analytics/chart', { params: { days } }),
  getTopCallers: (limit = 10) => axiosInstance.get('/analytics/top-callers', { params: { limit } }),
  getEmployeePerformance: () => axiosInstance.get('/analytics/employee-performance'),
};

export default api;
