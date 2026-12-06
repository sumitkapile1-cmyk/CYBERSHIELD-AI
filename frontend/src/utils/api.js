import { localEngine } from './localEngine';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const HEALTH_URL = API_BASE.endsWith('/api/v1') ? `${API_BASE.slice(0, -7)}/health` : '/health';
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

let cachedMode = null;
let inflightModeCheck = null;

async function isEphemeralBackend() {
  if (cachedMode !== null) return cachedMode;
  if (inflightModeCheck) return inflightModeCheck;
  inflightModeCheck = (async () => {
    try {
      const res = await fetch(HEALTH_URL);
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        cachedMode = true;
        return true;
      }
      const data = await res.json();
      cachedMode = data?.database_mode === 'serverless_ephemeral_mongomock';
      return cachedMode;
    } catch {
      cachedMode = true;
      return true;
    } finally {
      inflightModeCheck = null;
    }
  })();
  return inflightModeCheck;
}

async function request(path, options = {}, fallbackFn = null, { stateful = false } = {}) {
  const token = getStoredToken();

  // If running on serverless without persistent MongoDB, keep user auth/history persistent in browser storage
  if (stateful && fallbackFn && ((token && token.startsWith('local_')) || (await isEphemeralBackend()))) {
    return fallbackFn();
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token && !token.startsWith('local_')) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch (networkErr) {
    if (fallbackFn) return fallbackFn();
    throw networkErr;
  }

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if ((!isJson || res.status === 405) && fallbackFn) {
    return fallbackFn();
  }

  const data = isJson ? await res.json() : null;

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

// Helper: run stateless scan on live FastAPI backend, and if user is in ephemeral local session, also persist report locally
async function runScanWithLocalSync(path, payload, fallbackFn) {
  const report = await request(path, { method: 'POST', body: JSON.stringify(payload) }, fallbackFn);
  const token = getStoredToken();
  if (token && token.startsWith('local_') && !report.saved_to_history) {
    try {
      const saved = await fallbackFn();
      return { ...report, id: saved.id, saved_to_history: saved.saved_to_history };
    } catch {
      return report;
    }
  }
  return report;
}

export const api = {
  // Auth (stateful -> persistent localEngine if backend has no persistent MongoDB)
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }, () => localEngine.register(payload), { stateful: true }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }, () => localEngine.login(payload), { stateful: true }),
  logout: () =>
    request('/auth/logout', { method: 'POST' }, () => localEngine.logout(), { stateful: true }),
  getMe: () => request('/auth/me', {}, () => localEngine.getMe(), { stateful: true }),
  updateProfile: (payload) =>
    request('/auth/profile', { method: 'PATCH', body: JSON.stringify(payload) }, () => localEngine.updateProfile(payload), { stateful: true }),
  changePassword: (payload) =>
    request('/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }, () => localEngine.changePassword(payload), { stateful: true }),

  // Scans (always hit live Python FastAPI backend when available!)
  scanMessage: (payload) => runScanWithLocalSync('/scans/scam-message', payload, () => localEngine.scanMessage(payload)),
  scanUrl: (payload) => runScanWithLocalSync('/scans/url', payload, () => localEngine.scanUrl(payload)),
  detectPhishing: (payload) => runScanWithLocalSync('/scans/phishing', payload, () => localEngine.detectPhishing(payload)),
  checkPassword: (payload) =>
    request('/scans/password-check', { method: 'POST', body: JSON.stringify(payload) }, () => localEngine.checkPassword(payload)),
  getHistory: (params = {}) => {
    const q = new URLSearchParams();
    if (params.scan_type) q.set('scan_type', params.scan_type);
    if (params.risk_level) q.set('risk_level', params.risk_level);
    const suffix = q.toString() ? `?${q.toString()}` : '';
    return request(`/scans/history${suffix}`, {}, () => localEngine.getHistory(params), { stateful: true });
  },
  getScanDetail: (id) => request(`/scans/history/${id}`),
  deleteScan: (id) =>
    request(`/scans/history/${id}`, { method: 'DELETE' }, () => localEngine.deleteScan(id), { stateful: true }),
  getDashboardStats: () =>
    request('/scans/dashboard-stats', {}, () => localEngine.getDashboardStats(), { stateful: true }),
  getPublicStats: () =>
    request('/scans/public-stats', {}, () => localEngine.getPublicStats(), { stateful: true }),

  // AI Assistant (live Python FastAPI backend!)
  getAssistantStatus: () =>
    request('/assistant/status', {}, () => localEngine.getAssistantStatus()),
  chatAssistant: (payload) =>
    request('/assistant/chat', { method: 'POST', body: JSON.stringify(payload) }, () => localEngine.chatAssistant(payload)),

  // Awareness & Quiz
  getArticles: (params = {}) => {
    const q = new URLSearchParams();
    if (params.category && params.category !== 'all') q.set('category', params.category);
    if (params.search) q.set('search', params.search);
    const suffix = q.toString() ? `?${q.toString()}` : '';
    return request(`/awareness/articles${suffix}`, {}, () => localEngine.getArticles(params));
  },
  getQuizzes: () => request('/awareness/quizzes', {}, () => localEngine.getQuizzes()),
  submitQuiz: (payload) =>
    request('/awareness/quizzes/submit', { method: 'POST', body: JSON.stringify(payload) }, () => localEngine.submitQuiz(payload), { stateful: true }),
  getQuizAttempts: () =>
    request('/awareness/quiz-attempts', {}, () => localEngine.getQuizAttempts(), { stateful: true }),

  // Admin (requires connected FastAPI + MongoDB backend)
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
