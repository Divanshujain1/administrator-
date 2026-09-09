const getApiBase = () => {
  if (import.meta.env.VITE_API_URL && !import.meta.env.VITE_API_URL.includes('roxillar-backend')) {
    return `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api`;
  }
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return 'https://administrator-djx4.onrender.com/api';
  }
  return '/api';
};

const API_BASE = getApiBase();

const getHeaders = () => {
  const token = localStorage.getItem('roxillar_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

const handleResponse = async (response) => {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errorMsg = data.message || (data.errors && data.errors[0]?.msg) || 'Request failed';
    throw new Error(errorMsg);
  }
  return data;
};

export const api = {
  login: async (email, password) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse(res);
  },

  signup: async (payload) => {
    const res = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return handleResponse(res);
  },

  googleAuth: async (payload) => {
    const res = await fetch(`${API_BASE}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return handleResponse(res);
  },

  getMe: async () => {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  changePassword: async (currentPassword, newPassword) => {
    const res = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ currentPassword, newPassword })
    });
    return handleResponse(res);
  },

  getStores: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/stores?${query}`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  createStore: async (storeData) => {
    const res = await fetch(`${API_BASE}/stores`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(storeData)
    });
    return handleResponse(res);
  },

  getUsers: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/users?${query}`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  createUser: async (userData) => {
    const res = await fetch(`${API_BASE}/users`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(userData)
    });
    return handleResponse(res);
  },

  getUserDetails: async (userId) => {
    const res = await fetch(`${API_BASE}/users/${userId}`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  getAdminStats: async () => {
    const res = await fetch(`${API_BASE}/admin/stats`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  submitRating: async (storeId, rating) => {
    const res = await fetch(`${API_BASE}/ratings`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ storeId, rating })
    });
    return handleResponse(res);
  },

  getOwnerDashboard: async () => {
    const res = await fetch(`${API_BASE}/ratings/owner-dashboard`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  replyToRating: async (ratingId, ownerReply) => {
    const res = await fetch(`${API_BASE}/ratings/${ratingId}/reply`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ ownerReply })
    });
    return handleResponse(res);
  },

  getAuditLogs: async () => {
    const res = await fetch(`${API_BASE}/admin/audit-logs`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  }
};
