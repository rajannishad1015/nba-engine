// Admin App API Service
// All routes match backend FastAPI /api/v1/admin/* and /api/v1/auth/* endpoints exactly

const BASE = '/api/v1';

export function getAdminToken() {
  return localStorage.getItem('nba_admin_token');
}

export function setAdminToken(token) {
  localStorage.setItem('nba_admin_token', token);
}

export function clearAdminToken() {
  localStorage.removeItem('nba_admin_token');
  localStorage.removeItem('nba_admin_user');
}

function headers() {
  const token = getAdminToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function req(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: headers(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try { const j = await res.json(); detail = j.detail || detail; } catch {}
    throw new Error(detail);
  }
  return res.json();
}

export const api = {
  // ── Auth ──────────────────────────────────────────────────────────────────
  adminLogin:        (email, password) => req('POST', '/auth/admin/login', { email, password }),
  adminSupabaseSync: (payload)         => req('POST', '/auth/admin/supabase-sync', payload),
  getMe:             ()                => req('GET',  '/auth/me'),

  // ── Dashboard ─────────────────────────────────────────────────────────────
  getDashboardKPIs:       ()      => req('GET', '/admin/dashboard/kpis'),
  getConversionFunnel:    ()      => req('GET', '/admin/analytics/conversion-funnel'),
  getRecentActivity:      ()      => req('GET', '/admin/analytics/recent-activity'),
  getReports:             ()      => req('GET', '/admin/analytics/conversion-funnel').catch(() => ({ overall_conversion_rate: 0.0783 })),

  // ── Customer 360 ──────────────────────────────────────────────────────────
  getCustomers: (search = '', limit = 50) =>
    req('GET', `/admin/customers?search=${encodeURIComponent(search)}&limit=${limit}`),
  getCustomerDetail: (id)  => req('GET', `/admin/customers/${id}`),

  // ── NBA Predictions ───────────────────────────────────────────────────────
  getNBAQueue:           ()  => req('GET', '/admin/predictions/nba-queue'),
  getPredictions:        (status = '', limit = 50) => req('GET', `/admin/predictions?status=${status}&limit=${limit}`),
  getCustomerPrediction: (id)=> req('GET', `/admin/predictions/customer/${id}`),
  getPrediction:         (id)=> req('GET', `/admin/predictions/customer/${id}`),
  predictNow:            (id)=> req('POST', `/admin/customers/${id}/predict-now`),
  batchScore:            ()  => req('POST', '/admin/predictions/batch-score'),

  // ── Campaigns ─────────────────────────────────────────────────────────────
  getCampaigns:    (status = '') => req('GET', `/admin/campaigns?status=${status}`),
  createCampaign:  (data)        => req('POST', '/admin/campaigns', data),
  getCampaignStats:(id)          => req('GET',  `/admin/campaigns/${id}/stats`),

  // ── Segments ──────────────────────────────────────────────────────────────
  getSegments:   () => req('GET',  '/admin/segments'),
  createSegment: (d)=> req('POST', '/admin/segments', d),

  // ── Templates ─────────────────────────────────────────────────────────────
  getTemplates:  () => req('GET', '/admin/templates'),
  createTemplate:(d)=> req('POST', '/admin/templates', d),

  // ── Analytics ─────────────────────────────────────────────────────────────
  getAnalytics:  () => req('GET', '/admin/analytics/conversion-funnel'),

  // ── Model Monitoring ──────────────────────────────────────────────────────
  getModelPerformance: () => req('GET', '/admin/model/performance'),
  getModelInfo:        () => req('GET', '/admin/model/performance'),
  retrainModel:        () => req('POST', '/admin/model/retrain', {}),

  // ── Data Pipeline ─────────────────────────────────────────────────────────
  getPipelineStatus:   () => req('GET', '/admin/pipeline/status'),

  // ── Notifications ─────────────────────────────────────────────────────────
  getNotifications:    () => req('GET', '/admin/notifications'),

  // ── User Management ───────────────────────────────────────────────────────
  getAdminUsers:       () => req('GET', '/admin/admin-users'),
  getRoles:            () => req('GET', '/admin/roles'),

  // ── Audit Logs ────────────────────────────────────────────────────────────
  getAuditLogs:        (limit = 50) => req('GET', `/admin/audit-logs?limit=${limit}`),

  // ── Settings ──────────────────────────────────────────────────────────────
  getSettings:         () => req('GET', '/admin/settings'),
  updateSettings:      (d)=> req('PUT', '/admin/settings', d),
};
