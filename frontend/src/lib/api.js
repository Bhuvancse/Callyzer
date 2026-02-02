import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Calls API
export const callsApi = {
  getAll: (params = {}) => axios.get(`${API}/calls`, { params }),
  create: (data) => axios.post(`${API}/calls`, data),
  delete: (id) => axios.delete(`${API}/calls/${id}`),
};

// Leads API
export const leadsApi = {
  getAll: (params = {}) => axios.get(`${API}/leads`, { params }),
  getById: (id) => axios.get(`${API}/leads/${id}`),
  create: (data) => axios.post(`${API}/leads`, data),
  update: (id, data) => axios.put(`${API}/leads/${id}`, data),
  delete: (id) => axios.delete(`${API}/leads/${id}`),
  getCalls: (id) => axios.get(`${API}/leads/${id}/calls`),
};

// Teams API
export const teamsApi = {
  getAll: () => axios.get(`${API}/teams`),
  create: (data) => axios.post(`${API}/teams`, data),
  getMembers: (teamId) => axios.get(`${API}/teams/${teamId}/members`),
  addMember: (teamId, email) => axios.post(`${API}/teams/${teamId}/members`, { user_email: email }),
  removeMember: (teamId, userId) => axios.delete(`${API}/teams/${teamId}/members/${userId}`),
};

// Analytics API
export const analyticsApi = {
  getDashboard: (params = {}) => axios.get(`${API}/analytics/dashboard`, { params }),
  getChart: (days = 7) => axios.get(`${API}/analytics/chart`, { params: { days } }),
  getTopCallers: (limit = 10) => axios.get(`${API}/analytics/top-callers`, { params: { limit } }),
  getEmployeePerformance: () => axios.get(`${API}/analytics/employee-performance`),
};

// Export API
export const exportApi = {
  callsCsv: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    window.open(`${API}/export/calls/csv?${queryString}`, '_blank');
  },
  leadsCsv: () => {
    window.open(`${API}/export/leads/csv`, '_blank');
  },
};

// Format duration (seconds to HH:MM:SS)
export const formatDuration = (seconds) => {
  if (!seconds) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// Format date
export const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// Format short date
export const formatShortDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};
