// User App API Service
// All routes match backend FastAPI endpoints exactly

const BASE = '/api/v1';

export function getToken() {
  return localStorage.getItem('nba_token');
}

export function setToken(token) {
  localStorage.setItem('nba_token', token);
}

export function clearToken() {
  localStorage.removeItem('nba_token');
  localStorage.removeItem('nba_user');
}

function headers() {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function req(method, path, body) {
  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: headers(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const j = await res.json();
        if (typeof j.detail === 'string') detail = j.detail;
        else if (Array.isArray(j.detail)) detail = j.detail.map(d => d.msg || JSON.stringify(d)).join(', ');
      } catch {}
      if ((res.status === 500 || res.status === 502 || res.status === 504) && detail === `HTTP ${res.status}`) {
        detail = 'Backend server (port 8000) not responding. Please make sure backend is running.';
      }
      throw new Error(detail);
    }
    return res.json();
  } catch (err) {
    if (err.message && err.message.includes('Failed to fetch')) {
      throw new Error('Backend server (port 8000) is unreachable. Make sure backend is running.');
    }
    throw err;
  }
}

export const api = {
  // ── Auth ──────────────────────────────────────────────────────────────────
  requestOTP:    (phone)      => req('POST', '/auth/otp/request', { phone }),
  verifyOTP:     (phone, otp) => req('POST', '/auth/otp/verify',  { phone, otp }),
  supabaseSync:  (payload)    => req('POST', '/auth/supabase/sync', payload),
  getMe:         ()           => req('GET',  '/auth/me'),

  // ── Profile ───────────────────────────────────────────────────────────────
  getProfile:    ()           => req('GET',  '/users/me'),
  updateProfile: (data)       => req('PUT',  '/users/me', data),


  // ── Accounts ──────────────────────────────────────────────────────────────
  getAccounts:       ()           => req('GET',  '/users/accounts'),
  openAccount:       (data)       => req('POST', '/users/accounts/open', data),
  orderChequeBook:   (data)       => req('POST', '/users/accounts/chequebook/order', data),
  downloadStatement: (data)       => req('POST', '/users/accounts/statement/download', data),

  // ── Transactions ──────────────────────────────────────────────────────────
  getTransactions: (limit = 50, offset = 0) =>
    req('GET', `/users/transactions?limit=${limit}&offset=${offset}`),

  // ── Loans ─────────────────────────────────────────────────────────────────
  getLoans:    ()           => req('GET',  '/users/loans'),
  applyLoan:   (data)       => req('POST', '/users/loans/apply', data),
  payLoanEMI:  (data)       => req('POST', '/users/loans/pay-emi', data),
  disburseLoan:(data)       => req('POST', '/users/loans/disburse', data),

  // ── Cards ─────────────────────────────────────────────────────────────────
  getCards:         ()           => req('GET',  '/users/cards'),
  applyCard:        (data)       => req('POST', '/users/cards/apply', data),
  updateCardStatus: (id, status) => req('POST', `/users/cards/${id}/status`, { status }),
  updateCardPin:    (id, pin)    => req('POST', `/users/cards/${id}/pin`, { pin }),
  payCardBill:      (id, data)   => req('POST', `/users/cards/${id}/pay-bill`, data),

  // ── Offers / Predictions ──────────────────────────────────────────────────
  getOffers:   ()           => req('GET',  '/users/predictions'),
  respondOffer:(id, action) => req('POST', `/users/predictions/${id}/respond`, { action }),

  // ── Operations (Transfer, Bills, Invest, Deposit) ────────────────────────
  transfer:       (data)       => req('POST', '/users/transfer', data),
  openFD:         (data)       => req('POST', '/users/invest/fd', data),
  breakFD:        (id)         => req('POST', `/users/invest/fd/${id}/break`),
  openRD:         (data)       => req('POST', '/users/invest/rd', data),
  orderMF:        (data)       => req('POST', '/users/invest/mf/order', data),
  deposit:        (data)       => req('POST', '/users/deposit', data),
  generateOffers: ()           => req('POST', '/users/predictions/generate', {}),

  // ── Events ────────────────────────────────────────────────────────────────
  logEvent:    (type, meta) => req('POST', '/users/events', { event_type: type, metadata: meta }).catch(() => null),
};
