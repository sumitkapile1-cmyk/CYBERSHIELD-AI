const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const TOKEN_KEY = 'cybershield_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const detail = data?.detail;
    const message = Array.isArray(detail)
      ? detail.map((d) => d.msg || String(d)).join(', ')
      : detail || `Request failed with status ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  return data;
}

export const api = {
  // Auth
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  getMe: () => request('/auth/me'),
  updateProfile: (payload) => request('/auth/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  changePassword: (payload) => request('/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),

  // Scans
  scanMessage: (payload) => request('/scans/scam-message', { method: 'POST', body: JSON.stringify(payload) }),
  scanUrl: (payload) => request('/scans/url', { method: 'POST', body: JSON.stringify(payload) }),
  detectPhishing: (payload) => request('/scans/phishing', { method: 'POST', body: JSON.stringify(payload) }),
  checkPassword: (payload) => request('/scans/password-check', { method: 'POST', body: JSON.stringify(payload) }),
  getHistory: (params = {}) => {
    const q = new URLSearchParams();
    if (params.scan_type) q.set('scan_type', params.scan_type);
    if (params.risk_level) q.set('risk_level', params.risk_level);
    const suffix = q.toString() ? `?${q.toString()}` : '';
    return request(`/scans/history${suffix}`);
  },
  getScanDetail: (id) => request(`/scans/history/${id}`),
  deleteScan: (id) => request(`/scans/history/${id}`, { method: 'DELETE' }),
  getDashboardStats: () => request('/scans/dashboard-stats'),
  getPublicStats: () => request('/scans/public-stats'),

  // AI Assistant
  getAssistantStatus: () => request('/assistant/status'),
  chatAssistant: (payload) => request('/assistant/chat', { method: 'POST', body: JSON.stringify(payload) }),

  // Awareness & Quiz
  getArticles: (params = {}) => {
    const q = new URLSearchParams();
    if (params.category && params.category !== 'all') q.set('category', params.category);
    if (params.search) q.set('search', params.search);
    const suffix = q.toString() ? `?${q.toString()}` : '';
    return request(`/awareness/articles${suffix}`);
  },
  getQuizzes: () => request('/awareness/quizzes'),
  submitQuiz: (payload) => request('/awareness/quizzes/submit', { method: 'POST', body: JSON.stringify(payload) }),
  getQuizAttempts: () => request('/awareness/quiz-attempts'),

  // Admin
  getAdminOverview: () => request('/admin/overview'),
  getAdminUsers: () => request('/admin/users'),
  updateAdminUser: (userId, payload) =>
    request(`/admin/users/${userId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  createAdminArticle: (payload) =>
    request('/admin/articles', { method: 'POST', body: JSON.stringify(payload) }),
  deleteAdminArticle: (articleId) =>
    request(`/admin/articles/${articleId}`, { method: 'DELETE' }),
  getAdminHealth: () => request('/admin/health'),
};
