import axios from 'axios';

// IMPORTANT: Update this URL to your backend server
const API_BASE_URL = 'https://voiceflow-app-3.preview.emergentagent.com/api';

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const api = {
  // Set auth token for all requests
  setAuthToken: (token) => {
    axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  },

  // Clear auth token
  clearAuthToken: () => {
    delete axiosInstance.defaults.headers.common['Authorization'];
  },

  // Auth endpoints
  login: (email, password) => 
    axiosInstance.post('/auth/login', {email, password}),
  
  register: (name, email, password, role) => 
    axiosInstance.post('/auth/register', {name, email, password, role}),
  
  getProfile: () => 
    axiosInstance.get('/auth/me'),

  // Calls endpoints
  getCalls: (params = {}) => 
    axiosInstance.get('/calls', {params}),
  
  createCall: (data) => 
    axiosInstance.post('/calls', data),
  
  deleteCall: (id) => 
    axiosInstance.delete(`/calls/${id}`),

  // Leads endpoints
  getLeads: (params = {}) => 
    axiosInstance.get('/leads', {params}),
  
  getLead: (id) => 
    axiosInstance.get(`/leads/${id}`),
  
  createLead: (data) => 
    axiosInstance.post('/leads', data),
  
  updateLead: (id, data) => 
    axiosInstance.put(`/leads/${id}`, data),
  
  deleteLead: (id) => 
    axiosInstance.delete(`/leads/${id}`),
  
  getLeadCalls: (id) => 
    axiosInstance.get(`/leads/${id}/calls`),

  // Teams endpoints
  getTeams: () => 
    axiosInstance.get('/teams'),
  
  createTeam: (data) => 
    axiosInstance.post('/teams', data),
  
  getTeamMembers: (teamId) => 
    axiosInstance.get(`/teams/${teamId}/members`),
  
  addTeamMember: (teamId, email) => 
    axiosInstance.post(`/teams/${teamId}/members`, {user_email: email}),
  
  removeTeamMember: (teamId, userId) => 
    axiosInstance.delete(`/teams/${teamId}/members/${userId}`),

  // Analytics endpoints
  getDashboardStats: (params = {}) => 
    axiosInstance.get('/analytics/dashboard', {params}),
  
  getChartData: (days = 7) => 
    axiosInstance.get('/analytics/chart', {params: {days}}),
  
  getTopCallers: (limit = 10) => 
    axiosInstance.get('/analytics/top-callers', {params: {limit}}),
  
  getEmployeePerformance: () => 
    axiosInstance.get('/analytics/employee-performance'),
};

export default api;
