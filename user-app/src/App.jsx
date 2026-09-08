import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from './supabase.js';

// ─── API SERVICE ──────────────────────────────────────────────────────────────
const BASE = '/api/v1';

function getToken() { return localStorage.getItem('nba_token'); }
function hdrs() {
  const t = getToken();
  return { 'Content-Type': 'application/json', ...(t ? { 'Authorization': `Bearer ${t}` } : {}) };
}

async function apiFetch(method, path, body) {
  try {
    const res = await fetch(`${BASE}${path}`, { method, headers: hdrs(), body: body !== undefined ? JSON.stringify(body) : undefined });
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

const api = {
  login:          (phone, otp) => apiFetch('POST', '/auth/otp/verify',  { phone, otp }),
  requestOTP:     (phone)      => apiFetch('POST', '/auth/otp/request', { phone }),
  supabaseSync:   (payload)    => apiFetch('POST', '/auth/supabase/sync', payload),
  getProfile:     ()           => apiFetch('GET',  '/users/me'),
  updateProfile:  (data)       => apiFetch('PUT',  '/users/me', data),
  getAccounts:       ()           => apiFetch('GET',  '/users/accounts'),
  openAccount:       (data)       => apiFetch('POST', '/users/accounts/open', data),
  orderChequeBook:   (data)       => apiFetch('POST', '/users/accounts/chequebook/order', data),
  downloadStatement: (data)       => apiFetch('POST', '/users/accounts/statement/download', data),
  getTransactions:(limit=50)   => apiFetch('GET',  `/users/transactions?limit=${limit}`),
  getLoans:       ()           => apiFetch('GET',  '/users/loans'),
  getCards:         ()           => apiFetch('GET',  '/users/cards'),
  applyCard:        (data)       => apiFetch('POST', '/users/cards/apply', data),
  updateCardStatus: (id, status) => apiFetch('POST', `/users/cards/${id}/status`, { status }),
  updateCardPin:    (id, pin)    => apiFetch('POST', `/users/cards/${id}/pin`, { pin }),
  payCardBill:      (id, data)   => apiFetch('POST', `/users/cards/${id}/pay-bill`, data),
  getOffers:        ()           => apiFetch('GET',  '/users/predictions'),
  respondOffer:   (id, action) => apiFetch('POST', `/users/predictions/${id}/respond`, { action }),
  applyLoan:      (data)       => apiFetch('POST', '/users/loans/apply', data),
  payLoanEMI:     (data)       => apiFetch('POST', '/users/loans/pay-emi', data),
  disburseLoan:   (data)       => apiFetch('POST', '/users/loans/disburse', data),
  transfer:       (data)       => apiFetch('POST', '/users/transfer', data),
  fetchBill:      (data)       => apiFetch('POST', '/users/bills/fetch', data),
  payBill:        (data)       => apiFetch('POST', '/users/bills/pay', data),
  openFD:         (data)       => apiFetch('POST', '/users/invest/fd', data),
  breakFD:        (id)         => apiFetch('POST', `/users/invest/fd/${id}/break`),
  openRD:         (data)       => apiFetch('POST', '/users/invest/rd', data),
  orderMF:        (data)       => apiFetch('POST', '/users/invest/mf/order', data),
  deposit:        (data)       => apiFetch('POST', '/users/deposit', data),
  generateOffers: ()           => apiFetch('POST', '/users/predictions/generate', {}),
  logEvent:       (type, meta) => apiFetch('POST', '/users/events', { event_type: type, metadata: meta }).catch(() => null),
};


// ─── ICONS ───────────────────────────────────────────────────────────────────
const Icon = ({ d, size = 20, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color || 'currentColor'}
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const IC = {
  home:     'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z',
  accounts: ['M2 20h20','M6 20V10','M12 20V4','M18 20v-6'],
  send:     'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z',
  bills:    ['M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z','M14 2v6h6','M16 13H8','M16 17H8'],
  loans:    ['M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z'],
  cards:    ['M1 4h22v16H1z','M1 10h22'],
  invest:   ['M23 6l-9.5 9.5-5-5L1 18','M17 6h6v6'],
  offers:   'M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z',
  tx:       ['M17 1l4 4-4 4','M3 11V9a4 4 0 014-4h14','M7 23l-4-4 4-4','M21 13v2a4 4 0 01-4 4H3'],
  support:  ['M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z'],
  settings: ['M12 15a3 3 0 100-6 3 3 0 000 6z','M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z'],
  logout:   ['M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4','M16 17l5-5-5-5','M21 12H9'],
  bell:     'M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0',
  chevD:    'M6 9l6 6 6-6',
  chevL:    'M15 18l-6-6 6-6',
  chevR:    'M9 18l6-6-6-6',
  check:    'M20 6L9 17l-5-5',
  x:        ['M18 6L6 18','M6 6l12 12'],
  calc:     ['M4 2h16a2 2 0 012 2v16a2 2 0 01-2 2H4a2 2 0 01-2-2V4a2 2 0 012-2z','M8 6h8','M8 10h2','M12 10h2','M16 10h0','M8 14h2','M12 14h2','M16 14h2','M8 18h2','M12 18h2','M16 18h2'],
  pig:      'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0016.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 002 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z',
  bank:     ['M3 22l18 0','M3 7l18 0','M12 2l9 5H3l9-5z'],
  lock:     ['M5 11V7a7 7 0 0114 0v4','M3 11h18v11H3z'],
  trending: ['M23 6l-9.5 9.5-5-5L1 18'],
  gift:     ['M20 12v10H4V12','M2 7h20v5H2z','M12 22V7','M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7z','M12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z'],
  shield:   ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
  phone:    ['M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z'],
  mail:     ['M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z','M22 6l-10 7L2 6'],
  user:     ['M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2','M12 11a4 4 0 100-8 4 4 0 000 8z'],
  edit:     ['M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7','M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z'],
  arrowR:   ['M5 12h14','M12 5l7 7-7 7'],
  info:     ['M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z','M12 16v-4','M12 8h.01'],
  menu:     ['M3 12h18','M3 6h18','M3 18h18'],
  plus:     ['M12 5v14','M5 12h14'],
  star:     'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
  chart:    ['M18 20V10','M12 20V4','M6 20v-6'],
  zap:      'M13 2L3 14h9l-1 8 10-12h-9l1-8z',
  copy:     ['M20 9h-9a2 2 0 00-2 2v9a2 2 0 002 2h9a2 2 0 002-2v-9a2 2 0 00-2-2z','M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1'],
  upi:      ['M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15H9V8h2v9zm4 0h-2V8h2v9z'],
  eye:      ['M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z', 'M12 9a3 3 0 100 6 3 3 0 000-6z'],
  eyeOff:   ['M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24', 'M1 1l22 22'],
  qr:       ['M3 3h6v6H3z','M15 3h6v6h-6z','M3 15h6v6H3z','M15 15h2v2h-2z','M19 15h2v2h-2z','M15 19h2v2h-2z','M19 19h2v2h-2z'],
  download: ['M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4','M7 10l5 5 5-5','M12 15V3'],
  refresh:  ['M23 4v6h-6','M1 20v-6h6','M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15'],
};

// ─── DESIGN TOKENS ───────────────────────────────────────────────────────────
const c = {
  primary: '#2563EB', primaryDark: '#1d4ed8', primaryLight: '#eff6ff',
  green: '#059669', greenLight: '#d1fae5', greenDark: '#065f46',
  purple: '#7c3aed', purpleLight: '#f5f3ff',
  amber: '#d97706', amberLight: '#fffbeb',
  red: '#ef4444', redLight: '#fef2f2',
  gray50: '#f9fafb', gray100: '#f3f4f6', gray200: '#e5e7eb',
  gray400: '#9ca3af', gray600: '#4b5563', gray700: '#374151', gray900: '#111827',
  border: '#e5e7eb', white: '#ffffff', bg: '#f1f5f9',
};

const sxCard = { background: c.white, borderRadius: 16, border: `1px solid ${c.border}`, padding: '20px 22px' };

// ─── TINY HELPERS ─────────────────────────────────────────────────────────────
const fmt = (n) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
function Badge({ children, color = c.primary, bg }) {
  return <span style={{ fontSize: 11, fontWeight: 700, color, background: bg || color + '22', padding: '3px 10px', borderRadius: 20 }}>{children}</span>;
}
function Spinner() {
  return <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
    <div style={{ width: 36, height: 36, border: `3px solid ${c.gray200}`, borderTop: `3px solid ${c.primary}`, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
  </div>;
}
function ErrorBox({ msg }) {
  return <div style={{ background: c.redLight, border: `1px solid ${c.red}33`, borderRadius: 12, padding: '14px 18px', color: c.red, fontSize: 13, fontWeight: 600 }}>⚠️ {msg}</div>;
}
function SectionHeader({ title, action, onAction }) {
  return <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
    <h2 style={{ margin: 0, fontWeight: 800, fontSize: 17, color: c.gray900 }}>{title}</h2>
    {action && <button onClick={onAction} style={{ fontSize: 13, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer' }}>{action}</button>}
  </div>;
}

// ─── LOGIN PAGE ───────────────────────────────────────────────────────────────
function LoginPage({ onLogin }) {
  const [authMode, setAuthMode]   = useState('supabase'); // supabase | otp
  const [email, setEmail]         = useState('rajannishad1015@gmail.com');
  const [password, setPassword]   = useState('DemoPass@123');
  const [isSignUp, setIsSignUp]   = useState(false);
  const [step, setStep]           = useState('phone'); // phone | otp
  const [phone, setPhone]         = useState('9876543210');
  const [otp, setOtp]             = useState('');
  const [mockOtp, setMockOtp]     = useState('');
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const [info, setInfo]           = useState('');

  async function handleSupabaseAuth(e) {
    e.preventDefault();
    setLoading(true); setError(''); setInfo('');
    try {
      let sbUser = null;
      let sbToken = null;
      if (isSignUp) {
        const { data, error: err } = await supabase.auth.signUp({ email, password });
        if (err) throw err;
        sbUser = data.user;
        sbToken = data.session?.access_token;
        setInfo('Account created! Syncing with banking profile...');
      } else {
        const { data, error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) {
          if (err.message?.toLowerCase().includes('email not confirmed') || err.code === 'email_not_confirmed') {
            throw new Error('Email confirm nahi hua hai. Aap "1-Click Fast Customer Login" se turant bina email confirmation ke login kar sakte hain.');
          }
          // If login failed for another reason, try signing up for instant demo compatibility
          const { data: suData, error: suErr } = await supabase.auth.signUp({ email, password });
          if (suErr) throw err;
          sbUser = suData.user;
          sbToken = suData.session?.access_token;
        } else {
          sbUser = data.user;
          sbToken = data.session?.access_token;
        }
      }

      // Sync Supabase authenticated user with backend database
      const res = await api.supabaseSync({
        email,
        name: email.split('@')[0].replace('.', ' ').replace(/^./, str => str.toUpperCase()) || 'Customer',
        supabase_id: sbUser?.id,
        access_token: sbToken,
      });

      localStorage.setItem('nba_token', res.access_token);
      onLogin(res.user);
    } catch (err) {
      setError(err.message || 'Supabase authentication failed');
    }
    setLoading(false);
  }

  async function handleDemoFastLogin() {
    setLoading(true); setError('');
    try {
      const res = await api.supabaseSync({
        email: 'raj.sharma@example.com',
        phone: '9876543210',
        name: 'Raj Sharma',
      });
      localStorage.setItem('nba_token', res.access_token);
      onLogin(res.user);
    } catch (err) {
      setError(err.message || 'Demo login failed');
    }
    setLoading(false);
  }

  async function sendOTP() {
    setLoading(true); setError('');
    try {
      const res = await api.requestOTP(phone);
      setMockOtp(res.mock_otp || '123456');
      setStep('otp');
    } catch { setError('Failed to send OTP. Make sure backend is running.'); }
    setLoading(false);
  }

  async function verifyOTP() {
    setLoading(true); setError('');
    try {
      const res = await api.login(phone, otp || mockOtp);
      localStorage.setItem('nba_token', res.access_token);
      onLogin(res.user);
    } catch { setError('Invalid OTP. Try: ' + mockOtp); }
    setLoading(false);
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg,#1e3a8a 0%,#2563EB 50%,#7c3aed 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter',system-ui,sans-serif", padding: 20 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: '38px 34px', width: 420, boxShadow: '0 25px 60px rgba(0,0,0,0.25)' }}>
        <div style={{ textAlign: 'center', marginBottom: 26 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: 'linear-gradient(135deg,#2563EB,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
            <Icon d={IC.bank} size={28} color="white" />
          </div>
          <h1 style={{ margin: 0, fontWeight: 900, fontSize: 24, color: c.gray900 }}>Next Best Banking</h1>
          <p style={{ margin: '6px 0 0', color: c.gray400, fontSize: 13 }}>Customer Portal · Supabase Cloud Auth</p>
        </div>

        {/* Tab switcher */}
        <div style={{ display: 'flex', background: c.gray100, borderRadius: 12, padding: 4, marginBottom: 20 }}>
          <button
            type="button"
            onClick={() => setAuthMode('supabase')}
            style={{ flex: 1, padding: '9px 12px', borderRadius: 9, border: 'none', fontWeight: 700, fontSize: 13, cursor: 'pointer', background: authMode === 'supabase' ? c.white : 'transparent', color: authMode === 'supabase' ? c.primary : c.gray600, boxShadow: authMode === 'supabase' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          >
            <span>⚡ Supabase</span>
          </button>
          <button
            type="button"
            onClick={() => setAuthMode('otp')}
            style={{ flex: 1, padding: '9px 12px', borderRadius: 9, border: 'none', fontWeight: 700, fontSize: 13, cursor: 'pointer', background: authMode === 'otp' ? c.white : 'transparent', color: authMode === 'otp' ? c.primary : c.gray600, boxShadow: authMode === 'otp' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none' }}
          >
            📱 Mobile OTP
          </button>
        </div>

        {authMode === 'supabase' ? (
          <form onSubmit={handleSupabaseAuth}>
            <label style={{ display: 'block', marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Email Address</div>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com"
                style={{ width: '100%', border: `2px solid ${c.border}`, borderRadius: 12, padding: '12px 14px', fontSize: 14, fontWeight: 600, outline: 'none', boxSizing: 'border-box' }}
              />
            </label>

            <label style={{ display: 'block', marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Password</div>
              <input
                type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••"
                style={{ width: '100%', border: `2px solid ${c.border}`, borderRadius: 12, padding: '12px 14px', fontSize: 14, fontWeight: 600, outline: 'none', boxSizing: 'border-box' }}
              />
            </label>

            <div style={{ background: '#f8fafc', border: `1px solid ${c.border}`, borderRadius: 10, padding: '10px 14px', fontSize: 12, color: c.gray600, marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>⚡ Supabase Project:</span>
              <span style={{ fontFamily: 'monospace', fontWeight: 700, color: c.primary }}>jmjjymw...ztzq</span>
            </div>

            {error && <div style={{ marginBottom: 14 }}><ErrorBox msg={error} /></div>}
            {info && <div style={{ background: c.greenLight, border: `1px solid ${c.green}33`, borderRadius: 10, padding: '10px 14px', fontSize: 12, color: c.greenDark, marginBottom: 14 }}>{info}</div>}

            <button type="submit" disabled={loading}
              style={{ width: '100%', background: `linear-gradient(135deg,${c.primary},${c.primaryDark})`, color: c.white, border: 'none', borderRadius: 12, padding: '13px', fontWeight: 800, fontSize: 15, cursor: 'pointer', boxShadow: '0 4px 14px rgba(37,99,235,0.4)', opacity: loading ? 0.7 : 1, marginBottom: 12 }}>
              {loading ? 'Connecting Supabase…' : (isSignUp ? '⚡ Create Supabase Account' : '⚡ Sign In with Supabase')}
            </button>

            <div style={{ textAlign: 'center', marginBottom: 12 }}>
              <button
                type="button"
                onClick={() => setIsSignUp(!isSignUp)}
                style={{ background: 'none', border: 'none', color: c.primary, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
              >
                {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up with Supabase"}
              </button>
            </div>

            <button type="button" onClick={handleDemoFastLogin} disabled={loading}
              style={{ width: '100%', background: '#ecfdf5', color: '#059669', border: '1.5px solid #a7f3d0', borderRadius: 12, padding: '11px', fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              🚀 1-Click Fast Customer Login (Raj Sharma)
            </button>
          </form>
        ) : (
          <div>
            {step === 'phone' ? <>
              <label style={{ display: 'block', marginBottom: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 }}>Mobile Number</div>
                <div style={{ display: 'flex', border: `2px solid ${c.border}`, borderRadius: 12, overflow: 'hidden', transition: 'border 0.2s' }}>
                  <span style={{ padding: '13px 14px', background: c.gray50, fontWeight: 700, color: c.gray600, fontSize: 14, borderRight: `1px solid ${c.border}` }}>+91</span>
                  <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="9876543210"
                    style={{ flex: 1, border: 'none', padding: '13px 14px', fontSize: 15, fontWeight: 600, outline: 'none', background: 'transparent' }} />
                </div>
              </label>
              <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '10px 14px', fontSize: 12, color: '#92400e', marginBottom: 20 }}>
                💡 Demo: Use <strong>9876543210</strong> → OTP auto-fills as <strong>123456</strong>
              </div>
              {error && <ErrorBox msg={error} />}
              <button onClick={sendOTP} disabled={loading}
                style={{ width: '100%', background: `linear-gradient(135deg,${c.primary},${c.primaryDark})`, color: c.white, border: 'none', borderRadius: 12, padding: '14px', fontWeight: 800, fontSize: 15, cursor: 'pointer', marginTop: 8, boxShadow: '0 4px 14px rgba(37,99,235,0.4)', opacity: loading ? 0.7 : 1 }}>
                {loading ? 'Sending…' : 'Send OTP →'}
              </button>
            </> : <>
              <div style={{ background: c.greenLight, border: `1px solid ${c.green}33`, borderRadius: 10, padding: '10px 14px', fontSize: 12, color: c.greenDark, marginBottom: 16 }}>
                ✅ OTP sent to +91 {phone} · Dev OTP: <strong>{mockOtp}</strong>
              </div>
              <label style={{ display: 'block', marginBottom: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 }}>Enter OTP</div>
                <input value={otp} onChange={e => setOtp(e.target.value)} placeholder={mockOtp} maxLength={6}
                  style={{ width: '100%', border: `2px solid ${c.border}`, borderRadius: 12, padding: '13px 14px', fontSize: 22, fontWeight: 800, textAlign: 'center', letterSpacing: 8, outline: 'none', boxSizing: 'border-box' }} />
              </label>
              {error && <ErrorBox msg={error} />}
              <button onClick={verifyOTP} disabled={loading}
                style={{ width: '100%', background: `linear-gradient(135deg,${c.primary},${c.primaryDark})`, color: c.white, border: 'none', borderRadius: 12, padding: '14px', fontWeight: 800, fontSize: 15, cursor: 'pointer', marginTop: 8, boxShadow: '0 4px 14px rgba(37,99,235,0.4)', opacity: loading ? 0.7 : 1 }}>
                {loading ? 'Verifying…' : 'Verify & Login'}
              </button>
              <button onClick={() => setStep('phone')} style={{ width: '100%', background: 'none', border: 'none', color: c.gray400, fontSize: 13, cursor: 'pointer', marginTop: 12 }}>← Change Number</button>
            </>}
          </div>
        )}
      </div>
    </div>
  );
}


// ─── EMI CALCULATOR MODAL ────────────────────────────────────────────────────
function EMIModal({ onClose, onApply }) {
  const [amount, setAmount] = useState(500000);
  const [years, setYears] = useState(5);
  const [type, setType] = useState('PERSONAL_LOAN');
  const [applying, setApplying] = useState(false);
  const [done, setDone] = useState(false);
  const rate = type === 'HOME_LOAN' ? 8.40 : type === 'CAR_LOAN' ? 9.25 : 10.49;
  const r = rate / 12 / 100, n = years * 12;
  const emi = Math.round((amount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));

  async function handleApply() {
    setApplying(true);
    try { await api.applyLoan({ product_type: type, amount, tenure: n, interest_rate: rate }); setDone(true); onApply && onApply(); }
    catch {}
    setApplying(false);
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 32, width: '100%', maxWidth: 440, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}><Icon d={IC.x} size={15} /></button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <div style={{ background: c.primaryLight, borderRadius: 12, padding: 10 }}><Icon d={IC.calc} size={22} color={c.primary} /></div>
          <div><h3 style={{ margin: 0, fontWeight: 800, fontSize: 18, color: c.gray900 }}>EMI Calculator</h3><p style={{ margin: 0, fontSize: 12, color: c.gray400 }}>Estimate your monthly payment</p></div>
        </div>
        {done ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>🎉</div>
            <h3 style={{ color: c.green, fontWeight: 800 }}>Application Submitted!</h3>
            <p style={{ color: c.gray600, fontSize: 13 }}>Our team will review and contact you within 24 hours.</p>
            <button onClick={onClose} style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 12, padding: '12px 28px', fontWeight: 700, cursor: 'pointer', marginTop: 8 }}>Done</button>
          </div>
        ) : <>
          <select value={type} onChange={e => setType(e.target.value)} style={{ width: '100%', padding: '11px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 14, fontWeight: 600, marginBottom: 18, outline: 'none' }}>
            <option value="PERSONAL_LOAN">Personal Loan (10.49%)</option>
            <option value="HOME_LOAN">Home Loan (8.40%)</option>
            <option value="CAR_LOAN">Car Loan (9.25%)</option>
          </select>
          <label style={{ display: 'block', marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, color: c.gray700, marginBottom: 8 }}><span>Loan Amount</span><span style={{ color: c.primary, fontWeight: 800 }}>₹{amount.toLocaleString()}</span></div>
            <input type="range" min={50000} max={5000000} step={50000} value={amount} onChange={e => setAmount(+e.target.value)} style={{ width: '100%', accentColor: c.primary }} />
          </label>
          <label style={{ display: 'block', marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, color: c.gray700, marginBottom: 8 }}><span>Tenure</span><span style={{ color: c.primary, fontWeight: 800 }}>{years} Years</span></div>
            <input type="range" min={1} max={20} step={1} value={years} onChange={e => setYears(+e.target.value)} style={{ width: '100%', accentColor: c.primary }} />
          </label>
          <div style={{ background: c.primaryLight, borderRadius: 14, padding: '18px', textAlign: 'center', marginBottom: 20, border: `1px solid ${c.primary}33` }}>
            <div style={{ fontSize: 11, color: c.gray600, fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase' }}>Monthly EMI</div>
            <div style={{ fontSize: 36, fontWeight: 900, color: c.primaryDark, margin: '6px 0' }}>₹{emi.toLocaleString()}</div>
            <div style={{ fontSize: 11, color: c.gray400 }}>@ {rate}% p.a. · {years * 12} months · Total ₹{(emi * n).toLocaleString()}</div>
          </div>
          <button onClick={handleApply} disabled={applying}
            style={{ width: '100%', background: `linear-gradient(135deg,${c.primary},${c.primaryDark})`, color: c.white, border: 'none', borderRadius: 12, padding: '14px', fontWeight: 700, fontSize: 14, cursor: 'pointer', boxShadow: '0 4px 14px rgba(37,99,235,0.3)', opacity: applying ? 0.7 : 1 }}>
            {applying ? 'Applying…' : 'Apply Now'}
          </button>
        </>}
      </div>
    </div>
  );
}

// ─── DEPOSIT / ADD MONEY MODAL ───────────────────────────────────────────────
function DepositModal({ onClose, onSuccess }) {
  const [amount, setAmount] = useState(5000);
  const [source, setSource] = useState('UPI Instant (GPay / PhonePe / Paytm)');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function handleDeposit() {
    if (!amount || amount <= 0) { setError('Please enter a valid amount'); return; }
    setLoading(true); setError('');
    try {
      await api.deposit({ amount: Number(amount), source });
      setDone(true);
      if (onSuccess) onSuccess();
    } catch (e) {
      setError(e.message || 'Deposit failed');
    }
    setLoading(false);
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 32, width: '100%', maxWidth: 440, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}><Icon d={IC.x} size={15} /></button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div style={{ background: '#ecfdf5', borderRadius: 12, padding: 10 }}><Icon d={IC.plus} size={22} color={c.green} /></div>
          <div><h3 style={{ margin: 0, fontWeight: 800, fontSize: 18, color: c.gray900 }}>Add Money / Deposit</h3><p style={{ margin: 0, fontSize: 12, color: c.gray400 }}>Instant funding to Savings Account</p></div>
        </div>

        {done ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>🎉</div>
            <h3 style={{ color: c.green, fontWeight: 800, fontSize: 20, margin: '0 0 6px' }}>₹{Number(amount).toLocaleString('en-IN')} Deposited!</h3>
            <p style={{ color: c.gray600, fontSize: 13, marginBottom: 20 }}>Your Savings Account balance has been updated immediately.</p>
            <button onClick={onClose} style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 12, padding: '12px 32px', fontWeight: 700, cursor: 'pointer' }}>Back to Dashboard</button>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, fontWeight: 700, color: c.gray600, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', marginBottom: 6 }}>Enter Amount (₹)</label>
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="5000"
                style={{ width: '100%', fontSize: 22, fontWeight: 800, padding: '12px 16px', borderRadius: 12, border: `2px solid ${c.border}`, outline: 'none', color: c.gray900 }}
              />
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
              {[1000, 5000, 10000, 25000, 50000].map(v => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setAmount(v)}
                  style={{ background: Number(amount) === v ? c.primary : c.gray100, color: Number(amount) === v ? '#fff' : c.gray700, border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  +₹{v.toLocaleString('en-IN')}
                </button>
              ))}
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 11, fontWeight: 700, color: c.gray600, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', marginBottom: 6 }}>Payment Method</label>
              <select value={source} onChange={e => setSource(e.target.value)} style={{ width: '100%', padding: '12px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 600, outline: 'none' }}>
                <option value="UPI Instant (GPay / PhonePe / Paytm)">⚡ UPI Instant (GPay / PhonePe / Paytm)</option>
                <option value="Net Banking (HDFC / ICICI / SBI)">🏦 Net Banking (Fast Mock)</option>
                <option value="Debit Card (Visa / Mastercard)">💳 Debit Card</option>
              </select>
            </div>

            {error && <div style={{ marginBottom: 14 }}><ErrorBox msg={error} /></div>}

            <button
              onClick={handleDeposit}
              disabled={loading}
              style={{ width: '100%', background: `linear-gradient(135deg,${c.green},${c.greenDark})`, color: c.white, border: 'none', borderRadius: 12, padding: '14px', fontWeight: 800, fontSize: 15, cursor: 'pointer', boxShadow: '0 4px 14px rgba(5,150,105,0.3)', opacity: loading ? 0.7 : 1 }}
            >
              {loading ? 'Processing Deposit…' : `Deposit ₹${Number(amount || 0).toLocaleString('en-IN')} Now →`}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── MORE ACTIONS MODAL ───────────────────────────────────────────────────────
function MoreActionsModal({ onClose, onOpenDeposit, onOpenEMI, onOpenQR, setActive }) {
  const actions = [
    { label: 'Add Money / Deposit', icon: IC.plus, desc: 'Instant account funding', color: c.green, bg: '#ecfdf5', action: () => { onClose(); onOpenDeposit(); } },
    { label: 'Receive via QR Code', icon: IC.qr, desc: 'Display my UPI QR', color: c.purple, bg: '#f5f3ff', action: () => { onClose(); onOpenQR(); } },
    { label: 'Apply for Loan', icon: IC.calc, desc: 'Personal, Home or Car EMI', color: c.primary, bg: '#eff6ff', action: () => { onClose(); onOpenEMI(); } },
    { label: 'Open Fixed Deposit', icon: IC.pig, desc: 'Earn up to 7.50% interest', color: '#d97706', bg: '#fffbeb', action: () => { onClose(); setActive('Investments & FD'); } },
    { label: 'Card Controls & PIN', icon: IC.cards, desc: 'Manage limits & security', color: '#0891b2', bg: '#ecfeff', action: () => { onClose(); setActive('Cards'); } },
    { label: 'Download Statements', icon: IC.download, desc: 'PDF / Excel account records', color: '#4f46e5', bg: '#eef2ff', action: () => { onClose(); setActive('Transactions'); } },
  ];

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 30, width: '100%', maxWidth: 500, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}><Icon d={IC.x} size={15} /></button>
        <h3 style={{ margin: '0 0 6px', fontWeight: 900, fontSize: 19, color: c.gray900 }}>Banking Quick Services</h3>
        <p style={{ margin: '0 0 20px', fontSize: 13, color: c.gray500 }}>Select any instant service below</p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {actions.map((act, i) => (
            <div
              key={i}
              onClick={act.action}
              style={{ padding: '14px', borderRadius: 14, border: `1px solid ${c.border}`, cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: 12, transition: 'all 0.15s', background: c.white }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = c.primary; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = c.border; e.currentTarget.style.transform = ''; }}
            >
              <div style={{ width: 38, height: 38, borderRadius: 10, background: act.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon d={act.icon} size={20} color={act.color} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 13, color: c.gray900 }}>{act.label}</div>
                <div style={{ fontSize: 11, color: c.gray500, marginTop: 2 }}>{act.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── TRANSACTION DETAILS / RECEIPT MODAL ──────────────────────────────────────
function TxDetailsModal({ tx, onClose }) {
  if (!tx) return null;
  const isCredit = tx.type === 'CREDIT' || (tx.amt && tx.amt.startsWith('+'));
  const utr = `UTR${Math.abs(String(tx.id || '').split('-')[0]?.split('').reduce((a,ch) => a + ch.charCodeAt(0), 100000000000) || 884719284729)}`;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 32, width: '100%', maxWidth: 420, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}><Icon d={IC.x} size={15} /></button>

        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', background: isCredit ? '#ecfdf5' : '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
            <Icon d={isCredit ? IC.check : IC.tx} size={28} color={isCredit ? c.green : c.red} />
          </div>
          <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1, color: isCredit ? c.green : c.red }}>
            {isCredit ? 'Credit Received' : 'Payment Debited'}
          </div>
          <div style={{ fontSize: 30, fontWeight: 900, color: c.gray900, marginTop: 4 }}>
            {tx.amt || `₹${Number(tx.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
          </div>
          <div style={{ fontSize: 13, color: c.gray500, marginTop: 2 }}>{tx.name || tx.counterparty || 'Transaction'}</div>
        </div>

        <div style={{ background: c.gray50, borderRadius: 14, padding: '16px', fontSize: 12, display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: c.gray500 }}>Transaction Status</span>
            <span style={{ fontWeight: 800, color: c.green }}>✅ Successful</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: c.gray500 }}>Date & Time</span>
            <span style={{ fontWeight: 700, color: c.gray800 }}>{tx.date || 'Today'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: c.gray500 }}>Reference / UTR</span>
            <span style={{ fontWeight: 700, fontFamily: 'monospace', color: c.primary }}>{utr}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: c.gray500 }}>Channel</span>
            <span style={{ fontWeight: 700, color: c.gray800 }}>Next Best Banking Gateway</span>
          </div>
        </div>

        <button
          onClick={() => { alert(`Receipt downloaded for ${utr}`); onClose(); }}
          style={{ width: '100%', background: c.primary, color: '#fff', border: 'none', borderRadius: 12, padding: '12px', fontWeight: 700, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          <Icon d={IC.download} size={16} /> Download Official Receipt
        </button>
      </div>
    </div>
  );
}

// ─── QR CODE MODAL ────────────────────────────────────────────────────────────
function QRModal({ user, account, onClose }) {
  const upiId = `${user?.email?.split('@')[0] || 'customer'}@nba`;
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 32, width: '100%', maxWidth: 380, textAlign: 'center', boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}><Icon d={IC.x} size={15} /></button>
        <h3 style={{ margin: '0 0 4px', fontWeight: 900, fontSize: 18, color: c.gray900 }}>Receive via UPI QR</h3>
        <p style={{ margin: '0 0 18px', fontSize: 12, color: c.gray500 }}>Scan from any UPI app to deposit funds</p>

        <div style={{ background: '#f8fafc', border: `2px dashed ${c.primary}44`, borderRadius: 16, padding: 24, display: 'inline-block', marginBottom: 16 }}>
          <svg width="180" height="180" viewBox="0 0 100 100">
            <rect width="100" height="100" fill="#fff" />
            <path d="M10 10h30v30h-30z M15 15v20h20v-20z M20 20h10v10h-10z" fill="#1e3a8a" />
            <path d="M60 10h30v30h-30z M65 15v20h20v-20z M70 20h10v10h-10z" fill="#1e3a8a" />
            <path d="M10 60h30v30h-30z M15 65v20h20v-20z M20 70h10v10h-10z" fill="#1e3a8a" />
            <rect x="45" y="15" width="8" height="20" fill="#2563EB" />
            <rect x="15" y="45" width="20" height="8" fill="#2563EB" />
            <rect x="50" y="50" width="15" height="15" fill="#7c3aed" />
            <rect x="75" y="50" width="15" height="8" fill="#1e293b" />
            <rect x="75" y="65" width="10" height="25" fill="#2563EB" />
            <rect x="50" y="75" width="15" height="15" fill="#1e293b" />
          </svg>
        </div>

        <div style={{ fontSize: 12, fontWeight: 700, color: c.gray600 }}>UPI ID:</div>
        <div style={{ fontSize: 14, fontWeight: 900, color: c.primary, fontFamily: 'monospace', margin: '2px 0 14px' }}>{upiId}</div>
        <div style={{ fontSize: 11, color: c.gray400 }}>Linked Account: {account ? `XXXX ${String(account.account_number).slice(-4)}` : 'Primary Savings'}</div>
      </div>
    </div>
  );
}

// ─── NOTIFICATIONS CENTER DRAWER ─────────────────────────────────────────────
function NotificationCenter({ onClose, notifications = [], onClear, setActive }) {
  const defaultNotifs = [
    {
      title: 'KYC Status: Verified',
      desc: 'Your account KYC is active with Tier 1 banking limits.',
      time: 'Live',
      icon: IC.shield,
      color: c.green,
      bg: '#ecfdf5'
    },
    {
      title: 'NBA Engine Active',
      desc: 'Machine learning prediction model is actively monitoring your profile for real-time recommendations.',
      time: '2m ago',
      icon: IC.zap,
      color: c.primary,
      bg: '#eff6ff'
    },
    {
      title: 'Security Alert',
      desc: '256-bit encryption session active. No suspicious login detected.',
      time: '1h ago',
      icon: IC.lock,
      color: c.purple,
      bg: '#f5f3ff'
    }
  ];
  const list = (notifications && notifications.length > 0) ? notifications : defaultNotifs;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 999, display: 'flex', justifyContent: 'flex-end' }} onClick={onClose}>
      <div style={{ background: c.white, width: '100%', maxWidth: 400, height: '100%', padding: '24px', display: 'flex', flexDirection: 'column', boxShadow: '-10px 0 30px rgba(0,0,0,0.15)' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingBottom: 14, borderBottom: `1px solid ${c.border}` }}>
          <div>
            <h3 style={{ margin: 0, fontWeight: 900, fontSize: 18, color: c.gray900 }}>Notifications Center</h3>
            <span style={{ fontSize: 12, color: c.gray400 }}>Live system & transaction updates</span>
          </div>
          <button onClick={onClose} style={{ background: c.gray100, border: 'none', borderRadius: 8, padding: 6, cursor: 'pointer' }}><Icon d={IC.x} size={15} /></button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {list.map((n, i) => (
            <div key={i} style={{ padding: '14px', borderRadius: 12, background: n.bg || c.gray50, border: `1px solid ${c.border}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Icon d={n.icon || IC.bell} size={16} color={n.color || c.primary} />
                <span style={{ fontWeight: 800, fontSize: 13, color: c.gray900 }}>{n.title}</span>
              </div>
              <div style={{ fontSize: 12, color: c.gray600, lineHeight: 1.4 }}>{n.desc}</div>
              <div style={{ fontSize: 10, color: c.gray400, marginTop: 6, textAlign: 'right' }}>{n.time || 'Recent'}</div>
            </div>
          ))}
        </div>

        <div style={{ paddingTop: 16, borderTop: `1px solid ${c.border}`, display: 'flex', gap: 10 }}>
          <button onClick={onClear} style={{ flex: 1, padding: '10px', background: c.gray100, border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
            Mark All Read
          </button>
          <button onClick={() => { onClose(); if (setActive) setActive('Support'); }} style={{ flex: 1, padding: '10px', background: c.primary, color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
            Help & Support
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
function Dashboard({ user, setActive, onOpenNotifs }) {
  const [accounts, setAccounts]           = useState(null);
  const [offers, setOffers]               = useState([]);
  const [transactions, setTransactions]   = useState([]);
  const [offerIdx, setOfferIdx]           = useState(0);
  const [showEMI, setShowEMI]             = useState(false);
  const [showDeposit, setShowDeposit]     = useState(false);
  const [showMore, setShowMore]           = useState(false);
  const [showQR, setShowQR]               = useState(false);
  const [selectedTx, setSelectedTx]       = useState(null);
  const [hideBalance, setHideBalance]     = useState(false);
  const [generatingAI, setGeneratingAI]   = useState(false);
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);
  const [aiMessage, setAiMessage]         = useState('');
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState('');
  const [accepted, setAccepted]           = useState(null);

  const loadDashboardData = useCallback(() => {
    return Promise.all([api.getAccounts(), api.getOffers(), api.getTransactions(5)])
      .then(([acc, ofr, txn]) => {
        setAccounts(acc);
        setOffers(ofr.offers || []);
        setTransactions(txn.transactions || []);
      })
      .catch(() => setError('Failed to load data. Backend might not be running.'));
  }, []);

  useEffect(() => {
    loadDashboardData().finally(() => setLoading(false));
    api.logEvent('PAGE_VIEW', { page: 'dashboard' });
  }, [loadDashboardData]);

  async function handleAccept(offer) {
    try {
      await api.respondOffer(offer.id, 'ACCEPTED');
      setAccepted(offer.id);
    } catch {}
  }

  async function handleGenerateAI() {
    setGeneratingAI(true);
    setAiMessage('');
    try {
      const res = await api.generateOffers();
      await loadDashboardData();
      setAiMessage(`🎉 AI Evaluated: New ${res.predicted_action?.replace(/_/g, ' ')} offer generated with ${Math.round((res.confidence_score || 0.9) * 100)}% match!`);
      setTimeout(() => setAiMessage(''), 7000);
    } catch (e) {
      setAiMessage('Failed to trigger AI recommendations: ' + (e.message || ''));
    }
    setGeneratingAI(false);
  }

  if (loading) return <Spinner />;
  if (error) return <ErrorBox msg={error} />;

  const accs = accounts?.accounts || [];
  const totalBal = accs.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
  const savingsAcc = accs.find(a => a.account_type === 'SAVINGS') || accs[0];
  const currentAcc = accs.find(a => a.account_type === 'CURRENT') || accs[1];
  const fdAcc = accs.find(a => a.account_type === 'FD') || accs[2];

  const dashTx = (transactions || []).slice(0, 5).map(t => {
    const isCredit = t.type === 'CREDIT';
    let logoText = '₹';
    let logoBg = isCredit ? '#059669' : '#e23744';
    const cp = (t.counterparty || 'Transaction').toLowerCase();
    if (cp.includes('zomato')) { logoText = 'Z'; logoBg = '#e23744'; }
    else if (cp.includes('amazon')) { logoText = 'A'; logoBg = '#000000'; }
    else if (cp.includes('flipkart')) { logoText = 'F'; logoBg = '#2874f0'; }
    else if (cp.includes('salary')) { logoText = '₹'; logoBg = '#059669'; }
    else if (cp.includes('bill') || cp.includes('electricity') || cp.includes('water')) { logoText = '⚡'; logoBg = '#d97706'; }
    else if (cp.includes('upi') || cp.includes('transfer')) { logoText = '▲'; logoBg = '#7c3aed'; }
    else if (cp.includes('fd') || cp.includes('deposit')) { logoText = '🏦'; logoBg = '#4338ca'; }

    return {
      id: t.id,
      amount: t.amount,
      type: t.type,
      counterparty: t.counterparty,
      name: t.counterparty || (isCredit ? 'Credit Received' : 'Debit Payment'),
      sub: isCredit ? 'Credited to Savings Account' : 'Debited from Savings Account',
      amt: `${isCredit ? '+' : '-'} ₹${Number(t.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
      date: t.timestamp ? fmtDate(t.timestamp) : 'Recent',
      isCredit,
      logoText,
      logoBg
    };
  });

  const currentHeroOffer = offers.length > 0 ? offers[offerIdx % offers.length] : null;
  const preApprovedLoanOffer = offers.find(o => o.predicted_action && o.predicted_action.toLowerCase().includes('loan'));
  const preApprovedAmount = preApprovedLoanOffer?.offer_amount || 750000;

  const notifsList = [
    {
      title: 'KYC Status: Verified',
      desc: `Your account KYC verification is ${user?.kyc_status || 'VERIFIED'} with Tier 1 banking limits.`,
      time: 'Live',
      icon: IC.shield,
      color: c.green,
      bg: '#ecfdf5'
    },
    {
      title: 'NBA Engine Active',
      desc: 'Machine learning prediction model is actively monitoring your profile for real-time recommendations.',
      time: '2m ago',
      icon: IC.zap,
      color: c.primary,
      bg: '#eff6ff'
    },
    ...(offers.length > 0 ? [{
      title: `Offer: ${offers[0].title || offers[0].predicted_action}`,
      desc: offers[0]?.subtitle || 'Check your personalized offers now.',
      time: 'Live',
      icon: IC.mail,
      color: c.primary,
      bg: '#eff6ff'
    }] : []),
    ...(dashTx.length > 0 ? [{
      title: 'Recent Transaction',
      desc: `${dashTx[0].amt} ${dashTx[0].name}`,
      time: dashTx[0].date,
      icon: IC.tx,
      color: c.green,
      bg: '#ecfdf5'
    }] : []),
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {aiMessage && (
        <div style={{ background: '#ecfdf5', border: '1.5px solid #a7f3d0', borderRadius: 14, padding: '12px 18px', color: '#065f46', fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 4px 12px rgba(5,150,105,0.1)' }}>
          <span>{aiMessage}</span>
          <button onClick={() => setAiMessage('')} style={{ background: 'none', border: 'none', color: '#065f46', cursor: 'pointer', fontWeight: 800 }}>✕</button>
        </div>
      )}

      {/* ── 1. Accounts Overview ── */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontWeight: 900, fontSize: 18, color: c.gray900 }}>Accounts Overview</h2>
          <button onClick={() => setActive('Accounts')} style={{ fontSize: 13, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer' }}>
            View All Accounts →
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 1.2fr 1fr', gap: 16 }}>

          {/* Savings Account */}
          <div
            onClick={() => setActive('Accounts')}
            style={{
              background: 'linear-gradient(135deg, #0b3b95, #1d4ed8)', borderRadius: 16, padding: '18px 20px',
              color: '#fff', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
              boxShadow: '0 4px 14px rgba(29,78,216,0.25)', transition: 'transform 0.15s',
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = ''}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon d={IC.pig} size={18} color="#fff" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 13 }}>Savings Account</div>
                    <div style={{ fontSize: 11, opacity: 0.75, fontFamily: 'monospace', marginTop: 1 }}>
                      {savingsAcc ? `XXXX ${String(savingsAcc.account_number).slice(-4)}` : 'XXXX 1234'}
                    </div>
                  </div>
                </div>
                <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon d={IC.chevR} size={13} color="#fff" />
                </div>
              </div>
            </div>

            <div style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <div style={{ fontSize: 10, opacity: 0.8, textTransform: 'uppercase', letterSpacing: 0.5 }}>Available Balance</div>
                <div style={{ fontWeight: 900, fontSize: 20, marginTop: 3 }}>
                  {hideBalance ? '₹ ••••••' : `₹${savingsAcc ? fmt(savingsAcc.balance) : '0.00'}`}
                </div>
              </div>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon d={IC.chevR} size={15} color="#fff" />
              </div>
            </div>
          </div>

          {/* Current Account */}
          <div
            onClick={() => setActive('Accounts')}
            style={{
              background: 'linear-gradient(135deg, #064e3b, #059669)', borderRadius: 16, padding: '18px 20px',
              color: '#fff', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
              boxShadow: '0 4px 14px rgba(5,150,105,0.25)', transition: 'transform 0.15s',
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = ''}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon d={IC.bank} size={18} color="#fff" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 13 }}>Current Account</div>
                    <div style={{ fontSize: 11, opacity: 0.75, fontFamily: 'monospace', marginTop: 1 }}>
                      {currentAcc ? `XXXX ${String(currentAcc.account_number).slice(-4)}` : 'Not Active'}
                    </div>
                  </div>
                </div>
                <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon d={IC.chevR} size={13} color="#fff" />
                </div>
              </div>
            </div>

            <div style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <div style={{ fontSize: 10, opacity: 0.8, textTransform: 'uppercase', letterSpacing: 0.5 }}>Available Balance</div>
                <div style={{ fontWeight: 900, fontSize: 20, marginTop: 3 }}>
                  {hideBalance ? '₹ ••••••' : `₹${currentAcc ? fmt(currentAcc.balance) : '0.00'}`}
                </div>
              </div>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon d={IC.chevR} size={15} color="#fff" />
              </div>
            </div>
          </div>

          {/* Fixed Deposit */}
          <div
            onClick={() => setActive('Investments & FD')}
            style={{
              background: 'linear-gradient(135deg, #3b0764, #7c3aed)', borderRadius: 16, padding: '18px 20px',
              color: '#fff', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
              boxShadow: '0 4px 14px rgba(124,58,237,0.25)', transition: 'transform 0.15s',
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = ''}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon d={IC.lock} size={18} color="#fff" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 13 }}>Fixed Deposit</div>
                    <div style={{ fontSize: 11, opacity: 0.75, fontFamily: 'monospace', marginTop: 1 }}>
                      {fdAcc ? `XXXX ${String(fdAcc.account_number).slice(-4)}` : 'Earn 7.50%'}
                    </div>
                  </div>
                </div>
                <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon d={IC.chevR} size={13} color="#fff" />
                </div>
              </div>
            </div>

            <div style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <div style={{ fontSize: 10, opacity: 0.8, textTransform: 'uppercase', letterSpacing: 0.5 }}>Maturity Value</div>
                <div style={{ fontWeight: 900, fontSize: 20, marginTop: 3 }}>
                  {hideBalance ? '₹ ••••••' : `₹${fdAcc ? fmt(fdAcc.balance) : '0.00'}`}
                </div>
              </div>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon d={IC.chevR} size={15} color="#fff" />
              </div>
            </div>
          </div>

          {/* Total Balance Card */}
          <div style={{ ...sxCard, padding: '18px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: c.gray600 }}>Total Balance</span>
                  <span style={{ fontSize: 11, color: c.gray400 }}>ⓘ</span>
                </div>
                <button
                  type="button"
                  onClick={() => setHideBalance(!hideBalance)}
                  title={hideBalance ? 'Show Balance' : 'Hide Balance'}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center', color: c.gray500 }}
                >
                  <Icon d={hideBalance ? IC.eyeOff : IC.eye} size={16} />
                </button>
              </div>
              <div style={{ fontWeight: 900, fontSize: 22, color: c.gray900, marginTop: 6 }}>
                {hideBalance ? '₹ ••••••' : `₹${fmt(totalBal)}`}
              </div>
              <div style={{ fontSize: 11, color: c.gray400, marginTop: 2 }}>Across {accs.length} Account{accs.length === 1 ? '' : 's'}</div>
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button
                onClick={() => setShowDeposit(true)}
                style={{
                  flex: 1.2, padding: '9px 0', border: 'none', borderRadius: 10,
                  fontWeight: 700, fontSize: 12, color: '#fff', background: c.green,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                  boxShadow: '0 2px 6px rgba(5,150,105,0.25)', transition: 'background 0.15s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = c.greenDark}
                onMouseLeave={e => e.currentTarget.style.background = c.green}
              >
                <Icon d={IC.plus} size={13} /> Add Money
              </button>
              <button
                onClick={() => setActive('Accounts')}
                style={{
                  flex: 1, padding: '9px 0', border: 'none', borderRadius: 10,
                  fontWeight: 700, fontSize: 12, color: c.primary, background: '#eff6ff',
                  cursor: 'pointer', transition: 'background 0.15s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#dbeafe'}
                onMouseLeave={e => e.currentTarget.style.background = '#eff6ff'}
              >
                Accounts
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* ── 2. Middle Row: Quick Actions + Personalized Offers ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.35fr', gap: 20, alignItems: 'stretch' }}>

        {/* Quick Actions */}
        <div style={{ ...sxCard, padding: '20px' }}>
          <h3 style={{ margin: '0 0 16px', fontWeight: 800, fontSize: 15, color: c.gray900 }}>Quick Actions</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
            {[
              { label: 'Send Money',    icon: IC.send,   act: () => setActive('Send Money'),          bg: '#eff6ff', color: c.primary },
              { label: 'Pay Bills',     icon: IC.bills,  act: () => setActive('Pay Bills & Recharge'),bg: '#eff6ff', color: c.primary },
              { label: 'Recharge',      icon: IC.phone,  act: () => setActive('Pay Bills & Recharge'),bg: '#eff6ff', color: c.primary },
              { label: 'Apply for Loan',icon: IC.calc,   act: () => setShowEMI(true),                 bg: '#eff6ff', color: c.primary },
              { label: 'Open FD',       icon: IC.pig,    act: () => setActive('Investments & FD'),    bg: '#eff6ff', color: c.primary },
              { label: 'More Services', icon: IC.menu,   act: () => setShowMore(true),                bg: '#f3f4f6', color: c.gray600 },
            ].map((qa, i) => (
              <button
                key={i}
                onClick={qa.act}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                  background: 'none', border: 'none', cursor: 'pointer', padding: '6px 2px',
                  borderRadius: 10, transition: 'transform 0.15s',
                }}
                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                onMouseLeave={e => e.currentTarget.style.transform = ''}
              >
                <div style={{
                  width: 48, height: 48, borderRadius: 14, background: qa.bg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: `1px solid ${c.border}`,
                }}>
                  <Icon d={qa.icon} size={20} color={qa.color} />
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, color: c.gray800, textAlign: 'center', lineHeight: 1.2 }}>
                  {qa.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Personalized Offers For You (Hero Banner - Real NBA Engine Predictions) */}
        <div style={{ ...sxCard, padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: `1.5px solid ${c.primary}33` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontWeight: 800, fontSize: 15, color: c.gray900 }}>Personalized Offers For You</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                onClick={handleGenerateAI}
                disabled={generatingAI}
                style={{ fontSize: 11, fontWeight: 700, color: c.purple, background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: 8, padding: '4px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                title="Run XGBoost Machine Learning Model"
              >
                <Icon d={IC.refresh} size={12} /> {generatingAI ? 'Evaluating…' : 'Re-Run AI'}
              </button>
              <button onClick={() => setActive('Offers & Rewards')} style={{ fontSize: 12, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer' }}>
                View All Offers
              </button>
            </div>
          </div>

          {currentHeroOffer ? (
            <div style={{
              background: 'linear-gradient(135deg, #f0fdf4, #eff6ff)', borderRadius: 14,
              padding: '16px 18px', border: `1px solid ${c.primary}22`,
              display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16, alignItems: 'center',
            }}>
              {/* Left offer details */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span style={{ fontSize: 10, fontWeight: 800, color: c.green, background: '#dcfce7', padding: '2px 8px', borderRadius: 20 }}>
                    {currentHeroOffer.tag || '✨ Pre-Approved'}
                  </span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#0369a1', background: '#e0f2fe', padding: '2px 8px', borderRadius: 20 }}>
                    {currentHeroOffer.badge || `${Math.round((currentHeroOffer.confidence_score || 0.9) * 100)}% Match`}
                  </span>
                </div>

                <div style={{ fontWeight: 900, fontSize: 18, color: c.primaryDark, lineHeight: 1.2 }}>
                  {currentHeroOffer.title || currentHeroOffer.predicted_action}
                </div>
                <div style={{ fontSize: 12, color: c.gray600, marginTop: 3, marginBottom: 8 }}>
                  {currentHeroOffer.subtitle || 'Personalized Next Best Action Recommendation'}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 14 }}>
                  {(currentHeroOffer.bullets && currentHeroOffer.bullets.length > 0
                    ? currentHeroOffer.bullets
                    : ['Instant digital approval', 'No collateral required', 'Competitive interest rate']
                  ).map((b, bi) => (
                    <div key={bi} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, color: c.gray700 }}>
                      <span style={{ color: c.green, fontWeight: 900 }}>✓</span>
                      <span>{b}</span>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {accepted === currentHeroOffer.id ? (
                    <span style={{ fontSize: 12, fontWeight: 800, color: c.green, background: c.greenLight, padding: '6px 14px', borderRadius: 8 }}>
                      🎉 Offer Accepted!
                    </span>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          if (currentHeroOffer.predicted_action && currentHeroOffer.predicted_action.toLowerCase().includes('loan')) {
                            setShowEMI(true);
                          } else {
                            handleAccept(currentHeroOffer);
                          }
                        }}
                        style={{
                          background: c.primary, color: '#fff', border: 'none', borderRadius: 8,
                          padding: '8px 16px', fontWeight: 700, fontSize: 12, cursor: 'pointer',
                          boxShadow: '0 2px 8px rgba(37,99,235,0.3)',
                        }}
                      >
                        Claim Offer →
                      </button>
                      <button
                        onClick={async () => {
                          try {
                            await api.respondOffer(currentHeroOffer.id, 'REJECTED');
                            setOffers(prev => prev.filter(o => o.id !== currentHeroOffer.id));
                          } catch {}
                        }}
                        style={{ fontSize: 12, color: c.gray500, background: 'none', border: 'none', cursor: 'pointer' }}
                      >
                        Not Interested
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Right Illustration */}
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative' }}>
                <svg width="140" height="120" viewBox="0 0 160 140" fill="none">
                  <path d="M40 70 L80 35 L120 70 L120 120 L40 120 Z" fill="#3b82f6" />
                  <path d="M30 72 L80 28 L130 72 L120 72 L80 37 L40 72 Z" fill="#1e3a8a" />
                  <rect x="100" y="32" width="14" height="26" fill="#1d4ed8" rx="2" />
                  <rect x="68" y="85" width="24" height="35" fill="#1e293b" rx="2" />
                  <rect x="48" y="80" width="14" height="16" fill="#e0f2fe" rx="2" />
                  <rect x="98" y="80" width="14" height="16" fill="#e0f2fe" rx="2" />
                  <rect x="110" y="95" width="30" height="32" rx="4" fill="#ef4444" />
                  <path d="M118 95 C118 88, 132 88, 132 95" stroke="#fee2e2" strokeWidth="2" fill="none" />
                  <text x="125" y="116" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">%</text>
                </svg>
              </div>
            </div>
          ) : (
            <div style={{ background: 'linear-gradient(135deg, #f0fdf4, #eff6ff)', borderRadius: 14, padding: '24px 20px', border: `1.5px dashed ${c.primary}44`, textAlign: 'center' }}>
              <div style={{ width: 44, height: 44, borderRadius: 14, background: c.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
                <Icon d={IC.zap} size={24} color={c.primary} />
              </div>
              <div style={{ fontWeight: 800, fontSize: 16, color: c.gray900 }}>NBA Machine Learning Recommendations</div>
              <p style={{ fontSize: 12, color: c.gray500, margin: '4px auto 16px', maxWidth: 360 }}>
                Our intelligent Next-Best-Action model hasn't generated offers for your new account yet. Run the engine now!
              </p>
              <button
                onClick={handleGenerateAI}
                disabled={generatingAI}
                style={{ background: c.primary, color: '#fff', border: 'none', borderRadius: 10, padding: '10px 22px', fontWeight: 800, fontSize: 13, cursor: 'pointer', boxShadow: '0 4px 12px rgba(37,99,235,0.3)', opacity: generatingAI ? 0.7 : 1 }}
              >
                {generatingAI ? '🤖 XGBoost Model Evaluating Profile…' : '⚡ Run AI Recommendation Engine'}
              </button>
            </div>
          )}

          {/* Carousel Pagination & Arrows */}
          {offers.length > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
              <div style={{ display: 'flex', gap: 6 }}>
                {offers.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setOfferIdx(i)}
                    style={{
                      width: i === (offerIdx % offers.length) ? 18 : 6, height: 6, borderRadius: 10,
                      background: i === (offerIdx % offers.length) ? c.primary : c.gray200,
                      border: 'none', cursor: 'pointer', transition: 'all 0.2s', padding: 0,
                    }}
                  />
                ))}
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={() => setOfferIdx(p => (p - 1 + offers.length) % offers.length)}
                  style={{ background: c.white, border: `1px solid ${c.border}`, borderRadius: 6, padding: '3px 8px', cursor: 'pointer' }}
                >
                  <Icon d={IC.chevL} size={12} color={c.gray600} />
                </button>
                <button
                  onClick={() => setOfferIdx(p => (p + 1) % offers.length)}
                  style={{ background: c.white, border: `1px solid ${c.border}`, borderRadius: 6, padding: '3px 8px', cursor: 'pointer' }}
                >
                  <Icon d={IC.chevR} size={12} color={c.gray600} />
                </button>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* ── 3. Bottom Row: Recent Transactions + Loan Eligibility + Notifications ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: 20, alignItems: 'stretch' }}>

        {/* Recent Transactions */}
        <div style={{ ...sxCard, padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontWeight: 800, fontSize: 15, color: c.gray900 }}>Recent Transactions</h3>
            <button onClick={() => setActive('Transactions')} style={{ fontSize: 12, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer' }}>
              View All Transactions
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {dashTx.length > 0 ? dashTx.map((tx, i) => (
              <div
                key={tx.id || i}
                onClick={() => setSelectedTx(tx)}
                title="Click to view transaction receipt"
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '9px 6px', borderBottom: i < dashTx.length - 1 ? `1px solid ${c.border}` : 'none',
                  cursor: 'pointer', borderRadius: 8, transition: 'background 0.15s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = c.gray50}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: '50%', background: tx.logoBg,
                    color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 900, fontSize: 12, flexShrink: 0,
                  }}>
                    {tx.logoText}
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 13, color: c.gray900 }}>{tx.name}</div>
                    <div style={{ fontSize: 11, color: c.gray400, marginTop: 1 }}>{tx.sub}</div>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 13, fontWeight: 900, color: tx.isCredit ? c.green : c.red }}>
                    {tx.amt}
                  </div>
                  <div style={{ fontSize: 10, color: c.gray400, marginTop: 1 }}>{tx.date}</div>
                </div>
              </div>
            )) : (
              <div style={{ textAlign: 'center', padding: '24px 10px', color: c.gray400, fontSize: 13 }}>
                <div style={{ fontSize: 28, marginBottom: 6 }}>💳</div>
                <div style={{ fontWeight: 700, color: c.gray600 }}>No recent transactions found</div>
                <div style={{ fontSize: 11, color: c.gray400, marginTop: 2, marginBottom: 12 }}>Fund your account to begin making payments</div>
                <button
                  onClick={() => setShowDeposit(true)}
                  style={{ background: c.green, color: '#fff', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  + Add Money to Account
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Loan Eligibility (Pre-approved) */}
        <div style={{ ...sxCard, padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <div style={{ width: 18, height: 18, borderRadius: '50%', background: c.greenLight, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon d={IC.check} size={11} color={c.green} />
              </div>
              <span style={{ fontWeight: 800, fontSize: 13, color: c.gray900 }}>Loan Eligibility (Pre-approved)</span>
            </div>

            <div style={{ fontSize: 12, color: c.gray600, marginBottom: 2 }}>
              Congratulations! You are eligible for
            </div>
            <div style={{ fontWeight: 900, fontSize: 15, color: c.gray900 }}>
              {preApprovedLoanOffer?.title || 'Personal Loan'} up to
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 24, color: c.greenDark }}>
                  ₹{fmt(preApprovedAmount)}
                </div>
                <div style={{ fontSize: 11, color: c.gray500, marginTop: 2 }}>
                  at 10.49%* p.a. interest rate
                </div>
              </div>

              <div style={{ fontSize: 44, lineHeight: 1, filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' }}>
                💰
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16 }}>
            <button
              onClick={() => setShowEMI(true)}
              style={{
                background: c.primary, color: '#fff', border: 'none', borderRadius: 8,
                padding: '9px 18px', fontWeight: 700, fontSize: 12, cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(37,99,235,0.3)',
              }}
            >
              Apply Now
            </button>
            <button
              onClick={() => setActive('Loans')}
              style={{ fontSize: 12, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer' }}
            >
              View All Loan Offers
            </button>
          </div>
        </div>

        {/* Notifications */}
        <div style={{ ...sxCard, padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontWeight: 800, fontSize: 15, color: c.gray900 }}>Notifications</h3>
              <button
                onClick={() => {
                  if (onOpenNotifs) onOpenNotifs();
                  else setShowNotifDrawer(true);
                }}
                style={{ fontSize: 12, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer' }}
              >
                View All
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {notifsList.slice(0, 3).map((notif, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <div style={{ width: 28, height: 28, borderRadius: 8, background: notif.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                      <Icon d={notif.icon} size={14} color={notif.color} />
                    </div>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: c.gray900 }}>{notif.title}</div>
                      <div style={{ fontSize: 11, color: c.gray500, marginTop: 1 }}>{notif.desc}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    <span style={{ fontSize: 10, color: c.gray400 }}>{notif.time}</span>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: c.green }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <button onClick={() => setActive('Transactions')} style={{ fontSize: 12, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer' }}>
              Go to Transactions
            </button>
          </div>
        </div>

      </div>

      {showDeposit && (
        <DepositModal
          onClose={() => setShowDeposit(false)}
          onSuccess={() => loadDashboardData()}
        />
      )}

      {showMore && (
        <MoreActionsModal
          onClose={() => setShowMore(false)}
          onOpenDeposit={() => setShowDeposit(true)}
          onOpenEMI={() => setShowEMI(true)}
          onOpenQR={() => setShowQR(true)}
          setActive={setActive}
        />
      )}

      {showQR && (
        <QRModal
          user={user}
          account={savingsAcc}
          onClose={() => setShowQR(false)}
        />
      )}

      {selectedTx && (
        <TxDetailsModal
          tx={selectedTx}
          onClose={() => setSelectedTx(null)}
        />
      )}

      {showNotifDrawer && (
        <NotificationCenter
          notifications={notifsList}
          onClose={() => setShowNotifDrawer(false)}
          onClear={() => setShowNotifDrawer(false)}
          setActive={setActive}
        />
      )}

      {showEMI && (
        <EMIModal
          onClose={() => setShowEMI(false)}
          onApply={() => {
            api.getLoans().catch(() => {});
            loadDashboardData();
          }}
        />
      )}
    </div>
  );
}

// ─── ACCOUNTS SECTION ────────────────────────────────────────────────────────

function AccountsSection({ user, setActive }) {
  const [data, setData] = useState(null);
  const [txData, setTxData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('All Accounts');

  // Modals & Interactive States
  const [toast, setToast] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  const [showOpenModal, setShowOpenModal] = useState(false);
  const [openAccType, setOpenAccType] = useState('CURRENT');
  const [showStatementModal, setShowStatementModal] = useState(false);
  const [targetStatementAcc, setTargetStatementAcc] = useState(null);
  const [showNicknameModal, setShowNicknameModal] = useState(false);
  const [targetNicknameAcc, setTargetNicknameAcc] = useState(null);
  const [showChequeModal, setShowChequeModal] = useState(false);
  const [targetChequeAcc, setTargetChequeAcc] = useState(null);
  const [showRatesModal, setShowRatesModal] = useState(false);
  const [selectedAccDetails, setSelectedAccDetails] = useState(null);
  const [selectedTx, setSelectedTx] = useState(null);
  const [depositAcc, setDepositAcc] = useState(null);

  // Nicknames stored in localStorage
  const storageKey = 'nba_nicknames_' + (user?.id || 'demo');
  const [nicknames, setNicknames] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const showToastMsg = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const copyToClipboard = (text, label) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedField(label);
    showToastMsg(`Copied ${label} to clipboard!`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const reloadData = useCallback(async () => {
    try {
      const [acc, tx] = await Promise.all([api.getAccounts(), api.getTransactions(10)]);
      setData(acc);
      setTxData(tx.transactions || []);
    } catch {
      setError('Failed to refresh accounts');
    }
  }, []);

  useEffect(() => {
    Promise.all([api.getAccounts(), api.getTransactions(10)])
      .then(([acc, tx]) => { setData(acc); setTxData(tx.transactions || []); })
      .catch(() => setError('Failed to load accounts'))
      .finally(() => setLoading(false));
  }, []);

  const saveNickname = (accNum, name) => {
    const updated = { ...nicknames, [accNum]: name.trim() };
    setNicknames(updated);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch {}
    showToastMsg('Account nickname saved!');
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorBox msg={error} />;

  const accs = data?.accounts || [];
  const totalBal = data?.total_balance || 0;

  const savingsAccs = accs.filter(a => a.account_type === 'SAVINGS');
  const currentAccs = accs.filter(a => a.account_type === 'CURRENT');
  const fdAccs      = accs.filter(a => a.account_type === 'FD');
  const loanAccs    = accs.filter(a => a.account_type === 'LOAN');

  const savingsBal = savingsAccs.reduce((s, a) => s + (Number(a.balance) || 0), 0);
  const currentBal = currentAccs.reduce((s, a) => s + (Number(a.balance) || 0), 0);
  const fdBal      = fdAccs.reduce((s, a) => s + (Number(a.balance) || 0), 0);

  const accMeta = {
    SAVINGS: { label: 'Savings Account', icon: IC.pig,   grad: ['#1e3a8a','#2563EB'], ifsc: 'NBBK0001234', openedOn: '12 Jan 2024', type: 'Savings',       balLabel: 'Savings Balance' },
    CURRENT: { label: 'Current Account', icon: IC.bank,  grad: ['#065f46','#059669'], ifsc: 'NBBK0001234', openedOn: '05 Feb 2024', type: 'Current',       balLabel: 'Current Balance' },
    FD:      { label: 'Fixed Deposit',   icon: IC.lock,  grad: ['#4c1d95','#7c3aed'], ifsc: 'NBBK0001234', openedOn: '12 Jan 2024', type: 'Fixed Deposit',  balLabel: 'Maturity Value',  extra: { tenure: '24 Months', rate: '6.80% p.a.', matDate: '12 Jan 2026' } },
    LOAN:    { label: 'Loan Account',    icon: IC.loans, grad: ['#92400e','#d97706'], ifsc: 'NBBK0001234', openedOn: '01 Mar 2024', type: 'Loan',           balLabel: 'Outstanding' },
  };

  const tabs = ['All Accounts','Savings Accounts','Current Accounts','Fixed Deposits','Loan Accounts'];
  const tabFilter = { 'All Accounts': null, 'Savings Accounts':'SAVINGS','Current Accounts':'CURRENT','Fixed Deposits':'FD','Loan Accounts':'LOAN' };
  const filteredAccs = activeTab === 'All Accounts' ? accs : accs.filter(a => a.account_type === tabFilter[activeTab]);

  const quickActions = [
    { label: 'Open New Account',         sub: 'Open a Savings, Current, or FD',  icon: IC.plus,     action: () => { setOpenAccType('CURRENT'); setShowOpenModal(true); } },
    { label: 'Download Account Statement', sub: 'Get statement in PDF, CSV or Excel', icon: IC.download, action: () => { setTargetStatementAcc(null); setShowStatementModal(true); } },
    { label: 'Manage Account Nickname',  sub: 'Set custom display name for accounts', icon: IC.edit, action: () => { setTargetNicknameAcc(null); setShowNicknameModal(true); } },
    { label: 'Order Cheque Book',        sub: 'Request leaves to registered address', icon: IC.bills, action: () => { setTargetChequeAcc(null); setShowChequeModal(true); } },
    { label: 'View Interest Rates',      sub: 'Check current deposit & loan rates', icon: IC.info,     action: () => setShowRatesModal(true) },
  ];

  const maskAccNo = (num) => {
    if (!num) return '●●●● ●●●● ●●●●';
    const s = String(num).replace(/\s/g,'');
    return `XXXX ${s.slice(-8,-4)} ${s.slice(-4)}`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0, position: 'relative' }}>

      {/* Floating Toast */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: 28, right: 28, background: c.gray900, color: c.white,
          padding: '12px 22px', borderRadius: 14, boxShadow: '0 12px 28px rgba(0,0,0,0.28)',
          zIndex: 1200, display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, fontWeight: 700,
          animation: 'slideUp 0.2s ease-out'
        }}>
          <span style={{ fontSize: 16 }}>✨</span>
          <span>{toast}</span>
        </div>
      )}

      {/* ── Page Title & Header Actions ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <div>
          <h2 style={{ margin: 0, fontWeight: 900, fontSize: 22, color: c.gray900 }}>My Accounts</h2>
          <p style={{ margin: '3px 0 0', fontSize: 13, color: c.gray400 }}>Manage accounts, track balances, order chequebooks & download statements</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => { setOpenAccType('SAVINGS'); setShowOpenModal(true); }} style={{
            background: c.primaryLight, color: c.primary, border: `1px solid ${c.primary}33`,
            borderRadius: 10, padding: '9px 16px', fontWeight: 700, fontSize: 13, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.15s'
          }}>
            <Icon d={IC.plus} size={15} color={c.primary} />
            <span>+ Open Account</span>
          </button>
          <button onClick={() => { setTargetStatementAcc(null); setShowStatementModal(true); }} style={{
            background: c.white, color: c.gray700, border: `1px solid ${c.border}`,
            borderRadius: 10, padding: '9px 16px', fontWeight: 700, fontSize: 13, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.15s'
          }}>
            <Icon d={IC.download} size={15} color={c.gray700} />
            <span>Download Statement</span>
          </button>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div style={{ display: 'flex', gap: 0, borderBottom: `2px solid ${c.border}`, marginBottom: 22, overflowX: 'auto' }}>
        {tabs.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            padding: '10px 18px', fontSize: 13, fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer',
            color: activeTab === tab ? c.primary : c.gray600,
            borderBottom: activeTab === tab ? `2.5px solid ${c.primary}` : '2.5px solid transparent',
            marginBottom: -2, transition: 'all 0.15s', whiteSpace: 'nowrap'
          }}>
            {tab}
            {tab === 'Savings Accounts' && savingsAccs.length > 0 && <span style={{ marginLeft: 6, fontSize: 11, background: c.primaryLight, color: c.primary, padding: '1px 7px', borderRadius: 10 }}>{savingsAccs.length}</span>}
            {tab === 'Current Accounts' && currentAccs.length > 0 && <span style={{ marginLeft: 6, fontSize: 11, background: '#ecfdf5', color: c.green, padding: '1px 7px', borderRadius: 10 }}>{currentAccs.length}</span>}
            {tab === 'Fixed Deposits' && fdAccs.length > 0 && <span style={{ marginLeft: 6, fontSize: 11, background: '#f5f3ff', color: c.purple, padding: '1px 7px', borderRadius: 10 }}>{fdAccs.length}</span>}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 310px', gap: 20, alignItems: 'start' }}>
        {/* ── Left Column ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* Balance Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
            {/* Total Balance */}
            <div style={{ ...sxCard, display:'flex', alignItems:'center', gap:12 }}>
              <div style={{ width:44,height:44,borderRadius:12,background:c.primaryLight,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
                <Icon d={IC.bank} size={22} color={c.primary} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize:11,color:c.gray600,fontWeight:600 }}>Total Balance</div>
                <div style={{ fontSize:17,fontWeight:900,color:c.gray900,marginTop:2,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis' }}>₹{fmt(totalBal)}</div>
                <div style={{ fontSize:10,color:c.gray400,marginTop:1 }}>Across {accs.length} Accounts</div>
              </div>
            </div>

            {/* Savings Balance */}
            <div style={{ ...sxCard, display:'flex', alignItems:'center', gap:12 }}>
              <div style={{ width:44,height:44,borderRadius:12,background:'#ecfdf5',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
                <Icon d={IC.pig} size={22} color={c.green} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize:11,color:c.gray600,fontWeight:600 }}>Savings</div>
                <div style={{ fontSize:17,fontWeight:900,color:c.gray900,marginTop:2,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis' }}>₹{fmt(savingsBal)}</div>
                <div style={{ fontSize:10,color:c.gray400,marginTop:1 }}>{savingsAccs.length} Account{savingsAccs.length === 1 ? '' : 's'}</div>
              </div>
            </div>

            {/* Current Balance */}
            <div style={{ ...sxCard, display:'flex', alignItems:'center', gap:12 }}>
              <div style={{ width:44,height:44,borderRadius:12,background:'#fffbeb',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
                <Icon d={IC.bank} size={22} color={c.amber} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize:11,color:c.gray600,fontWeight:600 }}>Current</div>
                <div style={{ fontSize:17,fontWeight:900,color:c.gray900,marginTop:2,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis' }}>₹{fmt(currentBal)}</div>
                <div style={{ fontSize:10,color:c.gray400,marginTop:1 }}>{currentAccs.length} Account{currentAccs.length === 1 ? '' : 's'}</div>
              </div>
            </div>

            {/* Fixed Deposits (Upgraded 4th Card) */}
            <div onClick={() => { setOpenAccType('FD'); setShowOpenModal(true); }} style={{
              ...sxCard, display:'flex', alignItems:'center', gap:12, cursor:'pointer',
              border: `1px solid ${c.purple}44`, background: '#faf5ff', transition: 'all 0.15s'
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = c.purple}
            onMouseLeave={e => e.currentTarget.style.borderColor = `${c.purple}44`}>
              <div style={{ width:44,height:44,borderRadius:12,background:'#f3e8ff',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
                <Icon d={IC.lock} size={22} color={c.purple} />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize:11,color:c.purple,fontWeight:700 }}>FD & Deposits</span>
                  <span style={{ fontSize:9,background:c.purple,color:c.white,padding:'1px 5px',borderRadius:4,fontWeight:700 }}>+ NEW</span>
                </div>
                <div style={{ fontSize:17,fontWeight:900,color:c.gray900,marginTop:2,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis' }}>₹{fmt(fdBal)}</div>
                <div style={{ fontSize:10,color:c.purple,marginTop:1 }}>{fdAccs.length} Active Deposits</div>
              </div>
            </div>
          </div>

          {/* ── Your Accounts ── */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin:0, fontWeight:800, fontSize:16, color:c.gray900 }}>
                Your Accounts <span style={{ fontSize: 12, color: c.gray400, fontWeight: 500 }}>({filteredAccs.length})</span>
              </h3>
              <button onClick={() => { setOpenAccType('CURRENT'); setShowOpenModal(true); }} style={{
                fontSize: 12, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 4
              }}>
                <Icon d={IC.plus} size={14} color={c.primary} />
                <span>Open New Account</span>
              </button>
            </div>

            <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              {filteredAccs.map((acc) => {
                const meta = accMeta[acc.account_type] || accMeta['SAVINGS'];
                const isFD = acc.account_type === 'FD';
                const customName = nicknames[acc.account_number];

                return (
                  <div key={acc.id} style={{
                    background: c.white, borderRadius: 16, border: `1px solid ${c.border}`, overflow: 'hidden',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.03)', transition: 'box-shadow 0.15s'
                  }}>
                    {/* Card Top */}
                    <div style={{ padding:'18px 22px', display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:14 }}>
                        <div style={{
                          width:48,height:48,borderRadius:'50%',
                          background:`linear-gradient(135deg,${meta.grad[0]},${meta.grad[1]})`,
                          display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,
                          boxShadow: '0 4px 10px rgba(0,0,0,0.15)'
                        }}>
                          <Icon d={meta.icon} size={22} color="white" />
                        </div>
                        <div>
                          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                            <span style={{ fontWeight:800, fontSize:15, color:c.gray900 }}>
                              {customName || meta.label}
                            </span>
                            {customName && (
                              <span style={{ fontSize:10,fontWeight:700,color:c.gray600,background:c.gray100,padding:'2px 7px',borderRadius:6 }}>
                                {meta.label}
                              </span>
                            )}
                            {acc.account_type === 'SAVINGS' && (
                              <span style={{ fontSize:11,fontWeight:700,color:c.primary,background:c.primaryLight,padding:'2px 10px',borderRadius:20 }}>Primary</span>
                            )}
                          </div>
                          <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:3 }}>
                            <span style={{ fontSize:12,color:c.gray400,fontFamily:'monospace',letterSpacing:0.5 }}>
                              {maskAccNo(acc.account_number)}
                            </span>
                            <button onClick={(e) => { e.stopPropagation(); copyToClipboard(acc.account_number, 'Account Number'); }}
                              title="Copy Full Account Number"
                              style={{ background:'none',border:'none',cursor:'pointer',padding:2,color:copiedField==='Account Number'?c.green:c.gray400 }}>
                              <Icon d={copiedField==='Account Number'?IC.check:IC.copy} size={13} color={copiedField==='Account Number'?c.green:c.gray400} />
                            </button>
                          </div>
                          <div style={{ fontSize:11,color:c.gray400,marginTop:1 }}>NBA Digital Banking · Connaught Place Branch</div>
                        </div>
                      </div>

                      <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                        <div style={{ textAlign:'right' }}>
                          <div style={{ fontSize:11,color:c.gray400,fontWeight:600 }}>{meta.balLabel}</div>
                          <div style={{ fontSize:20,fontWeight:900,color:c.gray900,marginTop:2 }}>₹{fmt(acc.balance)}</div>
                        </div>
                        <button onClick={() => setSelectedAccDetails(acc)}
                          title="View Account Details & Actions"
                          style={{
                            background: c.gray100, border: 'none', cursor: 'pointer', width: 34, height: 34,
                            borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: c.gray700, transition: 'background 0.15s'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = c.gray200}
                          onMouseLeave={e => e.currentTarget.style.background = c.gray100}>
                          <Icon d={IC.chevR} size={16} color={c.gray700} />
                        </button>
                      </div>
                    </div>

                    {/* Divider */}
                    <div style={{ height:1, background:c.border, margin:'0 22px' }} />

                    {/* Card Bottom Details & Quick Links */}
                    <div style={{ padding:'12px 22px', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap: 12 }}>
                      <div style={{ display:'flex', gap:28, flexWrap:'wrap', alignItems:'center' }}>
                        <div>
                          <div style={{ fontSize:10,color:c.gray400,fontWeight:600,textTransform:'uppercase' }}>Account Type</div>
                          <div style={{ fontSize:12,fontWeight:700,color:c.gray700 }}>{meta.type}</div>
                        </div>
                        <div>
                          <div style={{ fontSize:10,color:c.gray400,fontWeight:600,textTransform:'uppercase' }}>IFSC Code</div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span style={{ fontSize:12,fontWeight:700,color:c.gray700,fontFamily:'monospace' }}>{meta.ifsc}</span>
                            <button onClick={(e) => { e.stopPropagation(); copyToClipboard(meta.ifsc, 'IFSC Code'); }}
                              style={{ background:'none',border:'none',cursor:'pointer',padding:1 }}>
                              <Icon d={IC.copy} size={11} color={c.gray400} />
                            </button>
                          </div>
                        </div>
                        {isFD && meta.extra ? (
                          <>
                            <div>
                              <div style={{ fontSize:10,color:c.gray400,fontWeight:600,textTransform:'uppercase' }}>Tenure</div>
                              <div style={{ fontSize:12,fontWeight:700,color:c.gray700 }}>{meta.extra.tenure}</div>
                            </div>
                            <div>
                              <div style={{ fontSize:10,color:c.gray400,fontWeight:600,textTransform:'uppercase' }}>Rate</div>
                              <div style={{ fontSize:12,fontWeight:700,color:c.purple }}>{meta.extra.rate}</div>
                            </div>
                          </>
                        ) : (
                          <div>
                            <div style={{ fontSize:10,color:c.gray400,fontWeight:600,textTransform:'uppercase' }}>Opened On</div>
                            <div style={{ fontSize:12,fontWeight:700,color:c.gray700 }}>{meta.openedOn}</div>
                          </div>
                        )}
                        <div>
                          <div style={{ fontSize:10,color:c.gray400,fontWeight:600,textTransform:'uppercase' }}>Status</div>
                          <span style={{ fontSize:11,fontWeight:700,color:c.green,background:c.greenLight,padding:'2px 8px',borderRadius:20 }}>
                            {acc.status || 'Active'}
                          </span>
                        </div>
                      </div>

                      {/* Micro actions on card */}
                      <div style={{ display:'flex', gap:6 }}>
                        <button onClick={() => setDepositAcc(acc)} style={{
                          background: c.gray100, border: 'none', borderRadius: 8, padding: '5px 10px',
                          fontSize: 11, fontWeight: 700, color: c.gray700, cursor: 'pointer'
                        }}>
                          + Deposit
                        </button>
                        <button onClick={() => { setTargetStatementAcc(acc); setShowStatementModal(true); }} style={{
                          background: c.gray100, border: 'none', borderRadius: 8, padding: '5px 10px',
                          fontSize: 11, fontWeight: 700, color: c.gray700, cursor: 'pointer'
                        }}>
                          Statement
                        </button>
                        <button onClick={() => setSelectedAccDetails(acc)} style={{
                          background: c.primaryLight, border: 'none', borderRadius: 8, padding: '5px 10px',
                          fontSize: 11, fontWeight: 700, color: c.primary, cursor: 'pointer'
                        }}>
                          Details
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredAccs.length === 0 && (
                <div style={{ ...sxCard, textAlign:'center', padding:40, color:c.gray400, fontSize:14 }}>
                  <p style={{ margin: '0 0 12px' }}>No accounts found in this category.</p>
                  <button onClick={() => {
                    if (activeTab === 'Fixed Deposits') setOpenAccType('FD');
                    else if (activeTab === 'Current Accounts') setOpenAccType('CURRENT');
                    else setOpenAccType('SAVINGS');
                    setShowOpenModal(true);
                  }} style={{
                    background: c.primary, color: c.white, border: 'none', borderRadius: 10,
                    padding: '8px 18px', fontWeight: 700, fontSize: 13, cursor: 'pointer'
                  }}>
                    + Open {activeTab.replace(' Accounts', '')} Now
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Right Column ── */}
        <div style={{ display:'flex', flexDirection:'column', gap:18 }}>

          {/* Quick Actions */}
          <div style={sxCard}>
            <div style={{ fontWeight:800, fontSize:15, color:c.gray900, marginBottom:14 }}>Quick Actions</div>
            <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
              {quickActions.map((qa, i) => (
                <button key={i} onClick={qa.action} style={{
                  display:'flex', alignItems:'center', justifyContent:'space-between', padding:'11px 12px',
                  border:'none', background:'none', borderRadius:10, cursor:'pointer', textAlign:'left',
                  transition:'background 0.15s'
                }}
                onMouseEnter={e=>e.currentTarget.style.background=c.gray50}
                onMouseLeave={e=>e.currentTarget.style.background='none'}>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <div style={{ width:34,height:34,borderRadius:10,background:c.primaryLight,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
                      <Icon d={qa.icon} size={16} color={c.primary} />
                    </div>
                    <div>
                      <div style={{ fontSize:13,fontWeight:700,color:c.gray900 }}>{qa.label}</div>
                      <div style={{ fontSize:11,color:c.gray400,marginTop:1 }}>{qa.sub}</div>
                    </div>
                  </div>
                  <Icon d={IC.chevR} size={15} color={c.gray400} />
                </button>
              ))}
            </div>
          </div>

          {/* Recent Transactions */}
          <div style={sxCard}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
              <div style={{ fontWeight:800, fontSize:15, color:c.gray900 }}>
                Recent Activity
              </div>
              <button onClick={() => setActive && setActive('Transactions')} style={{ fontSize:12,fontWeight:700,color:c.primary,background:'none',border:'none',cursor:'pointer' }}>
                View All
              </button>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {txData.slice(0,5).map((tx, i) => (
                <div key={i} onClick={() => setSelectedTx(tx)} style={{
                  display:'flex', justifyContent:'space-between', alignItems:'center', padding: '6px 8px',
                  borderRadius: 8, cursor: 'pointer', transition: 'background 0.15s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = c.gray50}
                onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                  <div style={{ display:'flex', alignItems:'center', gap:10, minWidth: 0 }}>
                    <div style={{ width:34,height:34,borderRadius:'50%',background:tx.type==='CREDIT'?'#dcfce7':'#fef2f2',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
                      <Icon d={tx.type==='CREDIT'?IC.trending:IC.arrowR} size={14} color={tx.type==='CREDIT'?c.green:c.red} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize:12,fontWeight:700,color:c.gray900,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis' }}>
                        {tx.counterparty}
                      </div>
                      <div style={{ fontSize:10,color:c.gray400 }}>{fmtDate(tx.timestamp)}</div>
                    </div>
                  </div>
                  <div style={{ fontWeight:800,fontSize:13,color:tx.type==='CREDIT'?c.green:c.red,whiteSpace:'nowrap',marginLeft:8 }}>
                    {tx.type==='CREDIT'?'+':'-'}₹{fmt(tx.amount)}
                  </div>
                </div>
              ))}
              {txData.length === 0 && <p style={{ color:c.gray400,fontSize:13,textAlign:'center',padding:'12px 0' }}>No transactions recorded</p>}
            </div>
            <button onClick={() => setActive && setActive('Transactions')} style={{
              width:'100%',marginTop:14,padding:'10px',border:`1.5px solid ${c.border}`,borderRadius:10,
              fontWeight:700,fontSize:13,color:c.gray700,background:c.white,cursor:'pointer',transition:'all 0.15s'
            }}
            onMouseEnter={e => e.currentTarget.style.background = c.gray50}
            onMouseLeave={e => e.currentTarget.style.background = c.white}>
              View All Transactions →
            </button>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 1: OPEN NEW ACCOUNT                                             */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {showOpenModal && (
        <OpenAccountModal
          initialType={openAccType}
          existingAccounts={accs}
          onClose={() => setShowOpenModal(false)}
          onSuccess={(newAcc) => {
            setShowOpenModal(false);
            showToastMsg(`🎉 New ${newAcc.account_type} Account (${newAcc.account_number}) opened!`);
            reloadData();
          }}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 2: DOWNLOAD ACCOUNT STATEMENT                                   */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {showStatementModal && (
        <StatementModal
          accounts={accs}
          selectedAcc={targetStatementAcc}
          txData={txData}
          user={user}
          onClose={() => setShowStatementModal(false)}
          onSuccess={(msg) => {
            setShowStatementModal(false);
            showToastMsg(msg || 'Account statement downloaded!');
          }}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 3: MANAGE ACCOUNT NICKNAME                                      */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {showNicknameModal && (
        <NicknameModal
          accounts={accs}
          selectedAcc={targetNicknameAcc}
          currentNicknames={nicknames}
          onClose={() => setShowNicknameModal(false)}
          onSave={(accNum, name) => {
            saveNickname(accNum, name);
            setShowNicknameModal(false);
          }}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 4: ORDER CHEQUE BOOK                                            */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {showChequeModal && (
        <ChequeBookModal
          accounts={accs.filter(a => a.account_type !== 'FD')}
          selectedAcc={targetChequeAcc}
          user={user}
          onClose={() => setShowChequeModal(false)}
          onSuccess={(msg) => {
            showToastMsg(msg);
          }}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 5: INTEREST RATES CARD                                          */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {showRatesModal && (
        <InterestRatesModal
          onClose={() => setShowRatesModal(false)}
          onOpenFD={() => {
            setShowRatesModal(false);
            setOpenAccType('FD');
            setShowOpenModal(true);
          }}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 6: ACCOUNT DETAILS & FULL ACTIONS MODAL                         */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {selectedAccDetails && (
        <AccountDetailsModal
          account={selectedAccDetails}
          user={user}
          nickname={nicknames[selectedAccDetails.account_number]}
          onClose={() => setSelectedAccDetails(null)}
          onCopy={copyToClipboard}
          copiedField={copiedField}
          onDeposit={() => {
            const acc = selectedAccDetails;
            setSelectedAccDetails(null);
            setDepositAcc(acc);
          }}
          onTransfer={() => {
            setSelectedAccDetails(null);
            if (setActive) setActive('Send Money');
          }}
          onStatement={() => {
            const acc = selectedAccDetails;
            setSelectedAccDetails(null);
            setTargetStatementAcc(acc);
            setShowStatementModal(true);
          }}
          onEditNickname={() => {
            const acc = selectedAccDetails;
            setSelectedAccDetails(null);
            setTargetNicknameAcc(acc);
            setShowNicknameModal(true);
          }}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 7: QUICK DEPOSIT MODAL                                          */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {depositAcc && (
        <DepositAccountModal
          account={depositAcc}
          onClose={() => setDepositAcc(null)}
          onSuccess={(amt) => {
            setDepositAcc(null);
            showToastMsg(`₹${fmt(amt)} deposited successfully!`);
            reloadData();
          }}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 8: TRANSACTION RECEIPT DETAILS MODAL                            */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {selectedTx && (
        <TxReceiptModal
          tx={selectedTx}
          onClose={() => setSelectedTx(null)}
          onCopy={copyToClipboard}
          copiedField={copiedField}
        />
      )}
    </div>
  );
}

// ─── MODAL COMPONENTS FOR ACCOUNTS SECTION ───────────────────────────────────

function OpenAccountModal({ initialType = 'CURRENT', existingAccounts = [], onClose, onSuccess }) {
  const [type, setType] = useState(initialType);
  const [deposit, setDeposit] = useState('1000');
  const [sourceAccId, setSourceAccId] = useState(existingAccounts[0]?.id || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const accountTypes = [
    {
      id: 'CURRENT',
      title: 'Current Account',
      desc: 'Ideal for business, trade & high-volume daily payments. Unlimited transactions with zero maintenance charge.',
      badge: '0% Balance Maintenance',
      icon: IC.bank,
      color: c.amber,
      minBal: 0,
    },
    {
      id: 'SAVINGS',
      title: 'Savings Account',
      desc: 'Earn 4.00% p.a. interest calculated daily and credited quarterly. Comes with complimentary virtual Debit Card.',
      badge: '4.00% p.a. Interest',
      icon: IC.pig,
      color: c.green,
      minBal: 0,
    },
    {
      id: 'FD',
      title: 'Fixed Deposit (FD)',
      desc: 'Lock in safe, guaranteed returns at up to 7.10% p.a. Flexible tenures from 7 days to 5 years.',
      badge: 'Up to 7.10% Returns',
      icon: IC.lock,
      color: c.purple,
      minBal: 1000,
    },
  ];

  const presets = [0, 1000, 5000, 10000, 25000];

  const handleOpen = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const depAmount = parseFloat(deposit) || 0;
    if (type === 'FD' && depAmount < 1000) {
      setError('Fixed Deposit requires a minimum deposit of ₹1,000');
      setLoading(false);
      return;
    }

    try {
      const res = await api.openAccount({
        account_type: type,
        initial_deposit: depAmount,
        source_account_id: depAmount > 0 ? sourceAccId : undefined,
      });
      onSuccess(res.account);
    } catch (err) {
      setError(err.message || 'Failed to open account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 30, width: '100%', maxWidth: 520, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 18, right: 18, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div style={{ background: c.primaryLight, borderRadius: 12, padding: 10 }}>
            <Icon d={IC.plus} size={22} color={c.primary} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontWeight: 900, fontSize: 18, color: c.gray900 }}>Open New Bank Account</h3>
            <p style={{ margin: 0, fontSize: 12, color: c.gray400 }}>Choose your account tier & fund initial balance</p>
          </div>
        </div>

        {error && <div style={{ marginBottom: 16 }}><ErrorBox msg={error} /></div>}

        <form onSubmit={handleOpen}>
          {/* Account Type Selector Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
            {accountTypes.map(t => {
              const isSelected = type === t.id;
              return (
                <div key={t.id} onClick={() => setType(t.id)} style={{
                  border: `2px solid ${isSelected ? c.primary : c.border}`,
                  borderRadius: 14, padding: '12px 14px', cursor: 'pointer',
                  background: isSelected ? c.primaryLight + '44' : c.white,
                  display: 'flex', gap: 12, alignItems: 'flex-start', transition: 'all 0.15s'
                }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: t.color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon d={t.icon} size={20} color={t.color} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>{t.title}</span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: t.color, background: t.color + '22', padding: '2px 8px', borderRadius: 12 }}>
                        {t.badge}
                      </span>
                    </div>
                    <p style={{ margin: '3px 0 0', fontSize: 12, color: c.gray600, lineHeight: 1.3 }}>{t.desc}</p>
                  </div>
                  <div style={{ width: 18, height: 18, borderRadius: '50%', border: `2px solid ${isSelected ? c.primary : c.gray400}`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>
                    {isSelected && <div style={{ width: 10, height: 10, borderRadius: '50%', background: c.primary }} />}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Initial Deposit Input */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>
              Initial Deposit Amount (₹)
            </label>
            <input
              type="number" min="0" step="100" value={deposit}
              onChange={e => setDeposit(e.target.value)}
              placeholder="0.00"
              style={{ width: '100%', padding: '12px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 16, fontWeight: 700, outline: 'none' }}
            />
            {/* Quick chips */}
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              {presets.map(amt => (
                <button type="button" key={amt} onClick={() => setDeposit(String(amt))} style={{
                  padding: '5px 10px', fontSize: 12, fontWeight: 700, borderRadius: 8, border: `1px solid ${c.border}`,
                  background: deposit === String(amt) ? c.primaryLight : c.white,
                  color: deposit === String(amt) ? c.primary : c.gray700, cursor: 'pointer'
                }}>
                  {amt === 0 ? 'Zero Balance' : `+₹${amt.toLocaleString()}`}
                </button>
              ))}
            </div>
          </div>

          {/* Source Account (if deposit > 0) */}
          {parseFloat(deposit) > 0 && existingAccounts.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>
                Fund From Existing Account
              </label>
              <select value={sourceAccId} onChange={e => setSourceAccId(e.target.value)} style={{
                width: '100%', padding: '11px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`,
                fontSize: 13, fontWeight: 600, outline: 'none'
              }}>
                {existingAccounts.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.account_type} Account ({a.account_number}) — Available: ₹{fmt(a.balance)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button type="submit" disabled={loading} style={{
            width: '100%', background: `linear-gradient(135deg,${c.primary},${c.primaryDark})`,
            color: c.white, border: 'none', borderRadius: 12, padding: '14px', fontWeight: 700,
            fontSize: 14, cursor: 'pointer', boxShadow: '0 4px 14px rgba(37,99,235,0.3)', opacity: loading ? 0.7 : 1
          }}>
            {loading ? 'Creating Account…' : `Confirm & Open ${type === 'CURRENT' ? 'Current' : type === 'FD' ? 'Fixed Deposit' : 'Savings'} Account`}
          </button>
        </form>
      </div>
    </div>
  );
}

function StatementModal({ accounts = [], selectedAcc = null, txData = [], user, onClose, onSuccess }) {
  const [accId, setAccId] = useState(selectedAcc?.id || (accounts[0]?.id || ''));
  const [period, setPeriod] = useState('Last 3 Months');
  const [format, setFormat] = useState('PDF');
  const [downloading, setDownloading] = useState(false);

  const periods = ['Current Month (May 2026)', 'Last 3 Months', 'Last 6 Months', 'Financial Year 2025-26', 'All Time Records'];
  const formats = [
    { id: 'PDF', label: 'PDF Document (.pdf)', desc: 'Official print-ready statement with bank seal & tax summary' },
    { id: 'CSV', label: 'Excel SpreadSheet (.csv)', desc: 'Structured data for tally, excel, accounting & tax software' },
    { id: 'JSON', label: 'Developer JSON (.json)', desc: 'Full API payload format with metadata & verification hashes' },
  ];

  const handleDownload = async (e) => {
    e.preventDefault();
    setDownloading(true);

    try {
      const activeAccount = accounts.find(a => a.id === accId) || accounts[0];
      const accNumber = activeAccount ? activeAccount.account_number : 'ALL';

      // Call download statement endpoint
      await api.downloadStatement({
        account_id: activeAccount?.id,
        period,
        format,
      });

      // Filter transactions for this account
      const relevantTx = txData.filter(t => !activeAccount || t.account_id === activeAccount.id || !t.account_id);
      const rows = relevantTx.length > 0 ? relevantTx : txData;

      let fileContent = '';
      let mimeType = 'text/plain';
      let extension = 'txt';

      if (format === 'CSV') {
        mimeType = 'text/csv;charset=utf-8;';
        extension = 'csv';
        const headers = ['Transaction ID', 'Date & Time', 'Counterparty / Description', 'Type', 'Amount (INR)', 'Status', 'Account Number'];
        const csvLines = [headers.join(',')];
        rows.forEach(r => {
          csvLines.push([
            r.id || 'TXN-' + Math.floor(Math.random() * 89999 + 10000),
            `"${fmtDate(r.timestamp)}"`,
            `"${(r.counterparty || '').replace(/"/g, '""')}"`,
            r.type || 'DEBIT',
            r.amount || 0,
            r.status || 'COMPLETED',
            accNumber
          ].join(','));
        });
        fileContent = csvLines.join('\n');
      } else if (format === 'JSON') {
        mimeType = 'application/json;charset=utf-8;';
        extension = 'json';
        fileContent = JSON.stringify({
          bank: 'Next Best Action (NBA) Bank of India',
          statement_period: period,
          account_number: accNumber,
          customer_name: user?.name || 'Authorized Customer',
          ifsc_code: 'NBBK0001234',
          generated_at: new Date().toISOString(),
          transactions: rows,
        }, null, 2);
      } else {
        // PDF / Formatted HTML Print Statement
        mimeType = 'text/html;charset=utf-8;';
        extension = 'html';
        fileContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>NBA Bank Statement - ${accNumber}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, sans-serif; padding: 40px; color: #1e293b; }
    .header { border-bottom: 2px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; }
    .logo { font-size: 24px; font-weight: 900; color: #2563eb; }
    .meta-box { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; background: #f8fafc; padding: 20px; border-radius: 10px; margin-bottom: 30px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 13px; }
    th { background: #f1f5f9; padding: 10px; text-align: left; border-bottom: 2px solid #cbd5e1; font-weight: 700; }
    td { padding: 10px; border-bottom: 1px solid #e2e8f0; }
    .credit { color: #059669; font-weight: 700; }
    .debit { color: #ef4444; font-weight: 700; }
    .footer { margin-top: 50px; font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo">NBA DIGITAL BANK</div>
      <div style="color: #64748b; font-size: 12px; margin-top: 4px;">Next Best Action Intelligent Core Banking</div>
    </div>
    <div style="text-align: right; font-size: 12px; color: #64748b;">
      <div>Statement Date: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
      <div>Period: <strong>${period}</strong></div>
    </div>
  </div>

  <div class="meta-box">
    <div>
      <div style="font-size: 11px; color: #64748b;">ACCOUNT HOLDER</div>
      <div style="font-size: 15px; font-weight: 700;">${user?.name || 'Raj Sharma'}</div>
      <div style="font-size: 12px; color: #64748b;">Phone: +91 ${user?.phone || '9876543210'} · Email: ${user?.email || 'customer@example.com'}</div>
    </div>
    <div>
      <div style="font-size: 11px; color: #64748b;">ACCOUNT NUMBER</div>
      <div style="font-size: 15px; font-weight: 700; font-family: monospace;">${accNumber}</div>
      <div style="font-size: 12px; color: #64748b;">IFSC: NBBK0001234 · Branch: Connaught Place, New Delhi</div>
    </div>
  </div>

  <h3>Transaction History (${rows.length} records)</h3>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Description / Counterparty</th>
        <th>Type</th>
        <th style="text-align: right;">Amount (INR)</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${rows.map(r => `
        <tr>
          <td>${fmtDate(r.timestamp)}</td>
          <td><strong>${r.counterparty || 'Transfer'}</strong></td>
          <td><span class="${r.type === 'CREDIT' ? 'credit' : 'debit'}">${r.type || 'DEBIT'}</span></td>
          <td style="text-align: right; font-weight: 700;" class="${r.type === 'CREDIT' ? 'credit' : 'debit'}">
            ${r.type === 'CREDIT' ? '+' : '-'}₹${fmt(r.amount || 0)}
          </td>
          <td>${r.status || 'COMPLETED'}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="footer">
    This is a system-generated electronic bank statement secured by 256-bit cryptographic seal of NBA Banking Engine. No physical signature required.
  </div>
</body>
</html>
        `;
      }

      // Trigger browser download
      const blob = new Blob([fileContent], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `NBA_Statement_${accNumber}_${period.replace(/\s+/g, '_')}.${extension}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      onSuccess(`Statement for ${accNumber} downloaded (${format})!`);
    } catch (err) {
      alert('Failed to generate statement: ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 30, width: '100%', maxWidth: 480, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 18, right: 18, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div style={{ background: c.primaryLight, borderRadius: 12, padding: 10 }}>
            <Icon d={IC.download} size={22} color={c.primary} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontWeight: 900, fontSize: 18, color: c.gray900 }}>Download Account Statement</h3>
            <p style={{ margin: 0, fontSize: 12, color: c.gray400 }}>Official statement with verified cryptographic seal</p>
          </div>
        </div>

        <form onSubmit={handleDownload}>
          {/* Account Selector */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>
              Select Account
            </label>
            <select value={accId} onChange={e => setAccId(e.target.value)} style={{
              width: '100%', padding: '11px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 600, outline: 'none'
            }}>
              {accounts.map(a => (
                <option key={a.id} value={a.id}>
                  {a.account_type} Account ({a.account_number}) — ₹{fmt(a.balance)}
                </option>
              ))}
            </select>
          </div>

          {/* Statement Period */}
          <div style={{ marginBottom: 18 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>
              Statement Period
            </label>
            <select value={period} onChange={e => setPeriod(e.target.value)} style={{
              width: '100%', padding: '11px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 600, outline: 'none'
            }}>
              {periods.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          {/* Format Radio Cards */}
          <div style={{ marginBottom: 22 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 8 }}>
              Export Format
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {formats.map(f => {
                const isSel = format === f.id;
                return (
                  <div key={f.id} onClick={() => setFormat(f.id)} style={{
                    border: `1.5px solid ${isSel ? c.primary : c.border}`, borderRadius: 10, padding: '10px 14px',
                    background: isSel ? c.primaryLight + '55' : c.white, cursor: 'pointer',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                  }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: c.gray900 }}>{f.label}</div>
                      <div style={{ fontSize: 11, color: c.gray400 }}>{f.desc}</div>
                    </div>
                    <div style={{ width: 16, height: 16, borderRadius: '50%', border: `2px solid ${isSel ? c.primary : c.gray400}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {isSel && <div style={{ width: 8, height: 8, borderRadius: '50%', background: c.primary }} />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button type="submit" disabled={downloading} style={{
            width: '100%', background: `linear-gradient(135deg,${c.primary},${c.primaryDark})`,
            color: c.white, border: 'none', borderRadius: 12, padding: '14px', fontWeight: 700,
            fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
          }}>
            <Icon d={IC.download} size={16} color={c.white} />
            <span>{downloading ? 'Preparing File…' : `Download ${format} Statement`}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

function NicknameModal({ accounts = [], selectedAcc = null, currentNicknames = {}, onClose, onSave }) {
  const [accNum, setAccNum] = useState(selectedAcc?.account_number || (accounts[0]?.account_number || ''));
  const [nickname, setNickname] = useState(currentNicknames[accNum] || '');

  const suggestions = ['Primary Expenses', 'Emergency Reserve', 'Salary Account', 'Business CA', 'Tax Savings', 'Family Budget'];

  const handleAccChange = (num) => {
    setAccNum(num);
    setNickname(currentNicknames[num] || '');
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!accNum) return;
    onSave(accNum, nickname);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 30, width: '100%', maxWidth: 440, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 18, right: 18, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div style={{ background: c.primaryLight, borderRadius: 12, padding: 10 }}>
            <Icon d={IC.edit} size={22} color={c.primary} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontWeight: 900, fontSize: 18, color: c.gray900 }}>Manage Account Nickname</h3>
            <p style={{ margin: 0, fontSize: 12, color: c.gray400 }}>Give your account a custom friendly name</p>
          </div>
        </div>

        <form onSubmit={handleSave}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>
              Select Account
            </label>
            <select value={accNum} onChange={e => handleAccChange(e.target.value)} style={{
              width: '100%', padding: '11px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 600, outline: 'none'
            }}>
              {accounts.map(a => (
                <option key={a.id} value={a.account_number}>
                  {a.account_type} ({a.account_number}) {currentNicknames[a.account_number] ? `[${currentNicknames[a.account_number]}]` : ''}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: 18 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>
              Custom Nickname
            </label>
            <input
              type="text" value={nickname} onChange={e => setNickname(e.target.value)}
              placeholder="e.g. Primary Savings, Business Fund" maxLength={30}
              style={{ width: '100%', padding: '12px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 14, fontWeight: 600, outline: 'none' }}
            />
            {/* Suggestions */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {suggestions.map(s => (
                <button type="button" key={s} onClick={() => setNickname(s)} style={{
                  padding: '4px 8px', fontSize: 11, fontWeight: 600, borderRadius: 6, border: `1px solid ${c.border}`,
                  background: c.gray50, color: c.gray700, cursor: 'pointer'
                }}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" style={{
            width: '100%', background: `linear-gradient(135deg,${c.primary},${c.primaryDark})`,
            color: c.white, border: 'none', borderRadius: 12, padding: '13px', fontWeight: 700,
            fontSize: 14, cursor: 'pointer'
          }}>
            Save Nickname
          </button>
        </form>
      </div>
    </div>
  );
}

function ChequeBookModal({ accounts = [], selectedAcc = null, user, onClose, onSuccess }) {
  const [accId, setAccId] = useState(selectedAcc?.id || (accounts[0]?.id || ''));
  const [leaves, setLeaves] = useState(25);
  const [address, setAddress] = useState('H.No 42, Green Park Avenue, Near Metro Station, New Delhi - 110016');
  const [ordering, setOrdering] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const leavesOptions = [
    { leaves: 25, label: '25 Leaves', price: 'FREE (Complimentary)', charge: 0 },
    { leaves: 50, label: '50 Leaves', price: '₹100 + GST', charge: 100 },
    { leaves: 100, label: '100 Leaves', price: '₹180 + GST', charge: 180 },
  ];

  const handleOrder = async (e) => {
    e.preventDefault();
    setOrdering(true);
    try {
      const res = await api.orderChequeBook({
        account_id: accId,
        leaves,
        delivery_address: address,
      });
      setConfirmedOrder(res);
      onSuccess(`Cheque book ordered! Tracking: ${res.order_id}`);
    } catch (err) {
      alert('Failed to place order: ' + err.message);
    } finally {
      setOrdering(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 30, width: '100%', maxWidth: 460, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 18, right: 18, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        {confirmedOrder ? (
          <div style={{ textAlign: 'center', padding: '10px 0' }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <Icon d={IC.check} size={30} color={c.green} />
            </div>
            <h3 style={{ fontWeight: 900, fontSize: 20, color: c.gray900, margin: '0 0 6px' }}>Order Placed Successfully!</h3>
            <p style={{ fontSize: 13, color: c.gray600, margin: '0 0 20px' }}>Your Personalized Cheque Book is scheduled for priority dispatch.</p>

            <div style={{ background: c.gray50, borderRadius: 14, padding: 18, textAlign: 'left', marginBottom: 20, border: `1px solid ${c.border}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 12, color: c.gray400 }}>Tracking Reference</span>
                <span style={{ fontSize: 13, fontWeight: 800, color: c.primary, fontFamily: 'monospace' }}>{confirmedOrder.order_id}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 12, color: c.gray400 }}>Account Number</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: c.gray800 }}>{confirmedOrder.account_number}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 12, color: c.gray400 }}>Cheque Leaves</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: c.gray800 }}>{confirmedOrder.leaves} Leaves</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 12, color: c.gray400 }}>Estimated Delivery</span>
                <span style={{ fontSize: 13, fontWeight: 800, color: c.green }}>{confirmedOrder.estimated_delivery}</span>
              </div>
              <div style={{ fontSize: 11, color: c.gray400, marginTop: 8, borderTop: `1px solid ${c.border}`, paddingTop: 8 }}>
                Delivering to: {confirmedOrder.delivery_address}
              </div>
            </div>

            <button onClick={onClose} style={{
              width: '100%', background: c.primary, color: c.white, border: 'none', borderRadius: 12,
              padding: '12px', fontWeight: 700, cursor: 'pointer'
            }}>
              Done
            </button>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
              <div style={{ background: c.primaryLight, borderRadius: 12, padding: 10 }}>
                <Icon d={IC.bills} size={22} color={c.primary} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontWeight: 900, fontSize: 18, color: c.gray900 }}>Order Cheque Book</h3>
                <p style={{ margin: 0, fontSize: 12, color: c.gray400 }}>CTS-2010 compliant personalized security cheques</p>
              </div>
            </div>

            <form onSubmit={handleOrder}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>
                  Select Account
                </label>
                <select value={accId} onChange={e => setAccId(e.target.value)} style={{
                  width: '100%', padding: '11px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 600, outline: 'none'
                }}>
                  {accounts.map(a => (
                    <option key={a.id} value={a.id}>
                      {a.account_type} Account ({a.account_number})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: 18 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 8 }}>
                  Cheque Leaves & Booklet Size
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                  {leavesOptions.map(opt => (
                    <div key={opt.leaves} onClick={() => setLeaves(opt.leaves)} style={{
                      border: `1.5px solid ${leaves === opt.leaves ? c.primary : c.border}`,
                      borderRadius: 10, padding: '12px 8px', textAlign: 'center', cursor: 'pointer',
                      background: leaves === opt.leaves ? c.primaryLight : c.white,
                    }}>
                      <div style={{ fontWeight: 800, fontSize: 13, color: c.gray900 }}>{opt.label}</div>
                      <div style={{ fontSize: 10, color: leaves === opt.leaves ? c.primary : c.gray400, marginTop: 4, fontWeight: 600 }}>{opt.price}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>
                  Delivery Address (Registered KYC Address)
                </label>
                <textarea
                  rows={2} value={address} onChange={e => setAddress(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 12, fontWeight: 500, outline: 'none', resize: 'vertical' }}
                />
              </div>

              <button type="submit" disabled={ordering} style={{
                width: '100%', background: `linear-gradient(135deg,${c.primary},${c.primaryDark})`,
                color: c.white, border: 'none', borderRadius: 12, padding: '13px', fontWeight: 700,
                fontSize: 14, cursor: 'pointer'
              }}>
                {ordering ? 'Placing Order…' : 'Confirm & Request Cheque Book'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function InterestRatesModal({ onClose, onOpenFD }) {
  const savingsTiers = [
    { balance: 'Daily balance up to ₹1 Lakh', rate: '3.50% p.a.', freq: 'Quarterly Credit' },
    { balance: 'Daily balance above ₹1 Lakh up to ₹10 Lakhs', rate: '4.00% p.a.', freq: 'Quarterly Credit' },
    { balance: 'Daily balance above ₹10 Lakhs', rate: '5.25% p.a.', freq: 'Quarterly Credit' },
  ];

  const fdTiers = [
    { tenure: '7 Days to 45 Days', regRate: '4.50% p.a.', srRate: '5.00% p.a.' },
    { tenure: '46 Days to 180 Days', regRate: '5.75% p.a.', srRate: '6.25% p.a.' },
    { tenure: '181 Days to 364 Days', regRate: '6.25% p.a.', srRate: '6.75% p.a.' },
    { tenure: '1 Year Special (High Yield)', regRate: '7.10% p.a.', srRate: '7.60% p.a.', featured: true },
    { tenure: '2 Years to 3 Years', regRate: '6.80% p.a.', srRate: '7.30% p.a.' },
    { tenure: '5 Years Tax Saver (Sec 80C)', regRate: '7.00% p.a.', srRate: '7.50% p.a.' },
  ];

  const loanTiers = [
    { type: 'Home Loan', rate: '8.40% p.a. onwards', feature: 'Zero processing fee' },
    { type: 'Auto / Car Loan', rate: '8.85% p.a. onwards', feature: 'Up to 100% on-road funding' },
    { type: 'Personal Loan', rate: '10.49% p.a. onwards', feature: 'Instant disbursement' },
  ];

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 30, width: '100%', maxWidth: 540, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 18, right: 18, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div style={{ background: c.primaryLight, borderRadius: 12, padding: 10 }}>
            <Icon d={IC.info} size={22} color={c.primary} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontWeight: 900, fontSize: 18, color: c.gray900 }}>Interest Rates Rate Card</h3>
            <p style={{ margin: 0, fontSize: 12, color: c.gray400 }}>Effective Rates: FY 2025-26 (RBI Regulated)</p>
          </div>
        </div>

        {/* 1. Fixed Deposits */}
        <div style={{ marginBottom: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>Fixed Deposits (Term Deposits)</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: c.purple, background: '#f5f3ff', padding: '2px 8px', borderRadius: 10 }}>Senior Citizen +0.50%</span>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: c.gray50, borderBottom: `1.5px solid ${c.border}` }}>
                <th style={{ padding: '8px 10px', textAlign: 'left', color: c.gray600 }}>Tenure</th>
                <th style={{ padding: '8px 10px', textAlign: 'right', color: c.gray600 }}>General</th>
                <th style={{ padding: '8px 10px', textAlign: 'right', color: c.purple }}>Senior Citizen</th>
              </tr>
            </thead>
            <tbody>
              {fdTiers.map((t, idx) => (
                <tr key={idx} style={{ borderBottom: `1px solid ${c.border}`, background: t.featured ? '#faf5ff' : 'none' }}>
                  <td style={{ padding: '8px 10px', fontWeight: t.featured ? 800 : 500, color: t.featured ? c.purple : c.gray800 }}>
                    {t.tenure} {t.featured && <span style={{ fontSize: 10, background: c.purple, color: c.white, padding: '1px 5px', borderRadius: 4, marginLeft: 4 }}>HOT</span>}
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: c.gray900 }}>{t.regRate}</td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 800, color: c.purple }}>{t.srRate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 2. Savings Bank Deposits */}
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900, marginBottom: 10 }}>Savings Account Deposit Tiers</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {savingsTiers.map((s, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: c.gray50, borderRadius: 8, fontSize: 12 }}>
                <span style={{ color: c.gray700 }}>{s.balance}</span>
                <span style={{ fontWeight: 800, color: c.green }}>{s.rate}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Retail Loans */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900, marginBottom: 10 }}>Retail Loan Interest Rates</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {loanTiers.map((l, idx) => (
              <div key={idx} style={{ border: `1px solid ${c.border}`, borderRadius: 10, padding: '10px 8px', textAlign: 'center' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: c.gray800 }}>{l.type}</div>
                <div style={{ fontSize: 13, fontWeight: 900, color: c.primary, margin: '4px 0 2px' }}>{l.rate}</div>
                <div style={{ fontSize: 10, color: c.gray400 }}>{l.feature}</div>
              </div>
            ))}
          </div>
        </div>

        <button onClick={onOpenFD} style={{
          width: '100%', background: `linear-gradient(135deg,${c.purple},#6b21a8)`, color: c.white,
          border: 'none', borderRadius: 12, padding: '13px', fontWeight: 700, fontSize: 14, cursor: 'pointer'
        }}>
          + Open High Return Fixed Deposit Now
        </button>
      </div>
    </div>
  );
}

function AccountDetailsModal({ account, user, nickname, onClose, onCopy, copiedField, onDeposit, onTransfer, onStatement, onEditNickname }) {
  const isFD = account.account_type === 'FD';
  const upiId = `${user?.phone || '9876543210'}@nbabank`;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 30, width: '100%', maxWidth: 500, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 18, right: 18, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
          <div style={{ width: 50, height: 50, borderRadius: 14, background: c.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={isFD ? IC.lock : account.account_type === 'CURRENT' ? IC.bank : IC.pig} size={26} color={c.primary} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h3 style={{ margin: 0, fontWeight: 900, fontSize: 19, color: c.gray900 }}>
                {nickname || `${account.account_type} Account`}
              </h3>
              <span style={{ fontSize: 11, fontWeight: 700, color: c.green, background: c.greenLight, padding: '2px 8px', borderRadius: 12 }}>
                {account.status || 'Active'}
              </span>
            </div>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: c.gray400 }}>Next Best Action Digital Banking Core</p>
          </div>
        </div>

        {/* Balance Card Banner */}
        <div style={{
          background: `linear-gradient(135deg,#1e3a8a,#2563EB)`, borderRadius: 16, padding: '18px 22px',
          color: c.white, marginBottom: 20, boxShadow: '0 8px 20px rgba(37,99,235,0.25)'
        }}>
          <div style={{ fontSize: 12, opacity: 0.85, fontWeight: 600 }}>Available Balance</div>
          <div style={{ fontSize: 28, fontWeight: 900, marginTop: 4 }}>₹{fmt(account.balance)}</div>
          <div style={{ fontSize: 11, opacity: 0.75, marginTop: 4 }}>Calculated with live core ledger synchronization</div>
        </div>

        {/* Detailed Attributes Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14, marginBottom: 22, background: c.gray50, padding: 18, borderRadius: 14, border: `1px solid ${c.border}` }}>
          <div>
            <div style={{ fontSize: 11, color: c.gray400, fontWeight: 600 }}>ACCOUNT NUMBER</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <span style={{ fontSize: 14, fontWeight: 800, color: c.gray900, fontFamily: 'monospace' }}>{account.account_number}</span>
              <button onClick={() => onCopy(account.account_number, 'Account Number')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
                <Icon d={copiedField === 'Account Number' ? IC.check : IC.copy} size={13} color={copiedField === 'Account Number' ? c.green : c.primary} />
              </button>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: c.gray400, fontWeight: 600 }}>IFSC CODE</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <span style={{ fontSize: 14, fontWeight: 800, color: c.gray900, fontFamily: 'monospace' }}>NBBK0001234</span>
              <button onClick={() => onCopy('NBBK0001234', 'IFSC Code')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
                <Icon d={copiedField === 'IFSC Code' ? IC.check : IC.copy} size={13} color={copiedField === 'IFSC Code' ? c.green : c.primary} />
              </button>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: c.gray400, fontWeight: 600 }}>UPI VIRTUAL ADDRESS</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: c.gray800 }}>{upiId}</span>
              <button onClick={() => onCopy(upiId, 'UPI ID')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
                <Icon d={copiedField === 'UPI ID' ? IC.check : IC.copy} size={13} color={copiedField === 'UPI ID' ? c.green : c.primary} />
              </button>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: c.gray400, fontWeight: 600 }}>BRANCH & MICR</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: c.gray800, marginTop: 2 }}>Connaught Place (110229045)</div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: c.gray400, fontWeight: 600 }}>ACCOUNT HOLDER</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: c.gray800, marginTop: 2 }}>{user?.name || 'Customer'}</div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: c.gray400, fontWeight: 600 }}>CUSTOM NICKNAME</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: nickname ? c.gray900 : c.gray400 }}>{nickname || 'None set'}</span>
              <button onClick={onEditNickname} style={{ fontSize: 11, color: c.primary, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}>[Edit]</button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          <button onClick={onDeposit} style={{
            background: c.primaryLight, color: c.primary, border: `1px solid ${c.primary}33`,
            borderRadius: 12, padding: '11px', fontWeight: 700, fontSize: 13, cursor: 'pointer'
          }}>
            + Deposit Money
          </button>
          <button onClick={onTransfer} style={{
            background: c.gray100, color: c.gray800, border: 'none',
            borderRadius: 12, padding: '11px', fontWeight: 700, fontSize: 13, cursor: 'pointer'
          }}>
            Transfer Money
          </button>
          <button onClick={onStatement} style={{
            background: c.gray100, color: c.gray800, border: 'none',
            borderRadius: 12, padding: '11px', fontWeight: 700, fontSize: 13, cursor: 'pointer'
          }}>
            Statement
          </button>
        </div>
      </div>
    </div>
  );
}

function DepositAccountModal({ account, onClose, onSuccess }) {
  const [amount, setAmount] = useState('2000');
  const [source, setSource] = useState('UPI / Instant Transfer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const chips = [500, 1000, 2000, 5000, 10000];

  const handleDeposit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const amt = parseFloat(amount) || 0;
    if (amt <= 0) {
      setError('Please enter a valid deposit amount');
      setLoading(false);
      return;
    }

    try {
      await api.deposit({
        amount: amt,
        source,
      });
      onSuccess(amt);
    } catch (err) {
      setError(err.message || 'Deposit failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 30, width: '100%', maxWidth: 440, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 18, right: 18, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div style={{ background: '#ecfdf5', borderRadius: 12, padding: 10 }}>
            <Icon d={IC.trending} size={22} color={c.green} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontWeight: 900, fontSize: 18, color: c.gray900 }}>Deposit Money</h3>
            <p style={{ margin: 0, fontSize: 12, color: c.gray400 }}>Instantly credit funds into {account.account_number}</p>
          </div>
        </div>

        {error && <div style={{ marginBottom: 16 }}><ErrorBox msg={error} /></div>}

        <form onSubmit={handleDeposit}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>
              Deposit Amount (₹)
            </label>
            <input
              type="number" min="1" step="50" value={amount} onChange={e => setAmount(e.target.value)}
              placeholder="0.00"
              style={{ width: '100%', padding: '12px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 18, fontWeight: 800, outline: 'none' }}
            />
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              {chips.map(ch => (
                <button type="button" key={ch} onClick={() => setAmount(String(ch))} style={{
                  padding: '5px 8px', fontSize: 11, fontWeight: 700, borderRadius: 6, border: `1px solid ${c.border}`,
                  background: amount === String(ch) ? '#ecfdf5' : c.white, color: amount === String(ch) ? c.green : c.gray700, cursor: 'pointer'
                }}>
                  +₹{ch.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>
              Deposit Channel / Source
            </label>
            <select value={source} onChange={e => setSource(e.target.value)} style={{
              width: '100%', padding: '11px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 600, outline: 'none'
            }}>
              <option value="UPI / Instant Transfer">UPI Instant Deposit (GPay / PhonePe)</option>
              <option value="Net Banking / IMPS">Net Banking / IMPS Core Transfer</option>
              <option value="Debit Card Gateway">Debit Card Virtual Payment</option>
              <option value="Cash Deposit Machine (CDM)">Cash Deposit Machine (CDM)</option>
            </select>
          </div>

          <button type="submit" disabled={loading} style={{
            width: '100%', background: `linear-gradient(135deg,${c.green},#047857)`,
            color: c.white, border: 'none', borderRadius: 12, padding: '13px', fontWeight: 700,
            fontSize: 14, cursor: 'pointer'
          }}>
            {loading ? 'Processing Deposit…' : `Confirm Deposit of ₹${Number(amount || 0).toLocaleString()}`}
          </button>
        </form>
      </div>
    </div>
  );
}

function TxReceiptModal({ tx, onClose, onCopy, copiedField }) {
  const isCredit = tx.type === 'CREDIT';
  const refNo = tx.id ? `UTR-${String(tx.id).slice(0, 10).toUpperCase()}` : `UTR-984210${Math.floor(Math.random() * 89999 + 10000)}`;

  const handleDownloadReceipt = () => {
    const receiptText = `
========================================
       NBA DIGITAL BANKING RECEIPT      
========================================
Status: ${tx.status || 'COMPLETED'}
Date: ${fmtDate(tx.timestamp)}
Type: ${tx.type || 'DEBIT'}
Amount: INR ${Number(tx.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
Counterparty: ${tx.counterparty || 'Transfer'}
UTR / Reference: ${refNo}
========================================
Thank you for banking with NBA Digital Core!
`;
    const blob = new Blob([receiptText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Receipt_${refNo}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 30, width: '100%', maxWidth: 420, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 18, right: 18, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{
            width: 52, height: 52, borderRadius: '50%',
            background: isCredit ? '#dcfce7' : '#fef2f2',
            display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px'
          }}>
            <Icon d={isCredit ? IC.trending : IC.arrowR} size={24} color={isCredit ? c.green : c.red} />
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, color: isCredit ? c.green : c.red, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            {isCredit ? 'Money Received / Credited' : 'Payment Sent / Debited'}
          </div>
          <div style={{ fontSize: 28, fontWeight: 900, color: c.gray900, marginTop: 4 }}>
            {isCredit ? '+' : '-'}₹{fmt(tx.amount)}
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: c.gray700, marginTop: 4 }}>
            {tx.counterparty}
          </div>
        </div>

        {/* Receipt Details Box */}
        <div style={{ background: c.gray50, borderRadius: 14, padding: 18, marginBottom: 20, border: `1px solid ${c.border}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 12 }}>
            <span style={{ color: c.gray400 }}>Date & Time</span>
            <span style={{ fontWeight: 700, color: c.gray800 }}>{fmtDate(tx.timestamp)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 12 }}>
            <span style={{ color: c.gray400 }}>Transaction Status</span>
            <span style={{ fontWeight: 800, color: c.green, background: c.greenLight, padding: '1px 8px', borderRadius: 8 }}>
              {tx.status || 'COMPLETED'}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 12 }}>
            <span style={{ color: c.gray400 }}>Reference UTR</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ fontWeight: 700, color: c.gray800, fontFamily: 'monospace' }}>{refNo}</span>
              <button onClick={() => onCopy(refNo, 'Reference UTR')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 1 }}>
                <Icon d={copiedField === 'Reference UTR' ? IC.check : IC.copy} size={12} color={copiedField === 'Reference UTR' ? c.green : c.gray400} />
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: c.gray400 }}>Payment Method</span>
            <span style={{ fontWeight: 700, color: c.gray800 }}>UPI Core / IMPS Fast Transfer</span>
          </div>
        </div>

        <button onClick={handleDownloadReceipt} style={{
          width: '100%', background: c.primaryLight, color: c.primary, border: `1px solid ${c.primary}33`,
          borderRadius: 12, padding: '12px', fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
        }}>
          <Icon d={IC.download} size={15} color={c.primary} />
          <span>Download Receipt</span>
        </button>
      </div>
    </div>
  );
}

// ─── LOANS SECTION ───────────────────────────────────────────────────────────
function LoansSection({ user, setActive }) {
  const [data, setData]               = useState([]);
  const [accounts, setAccounts]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [activeTab, setActiveTab]     = useState('Overview');
  
  // Modals
  const [payModalLoan, setPayModalLoan]             = useState(null);
  const [scheduleModalLoan, setScheduleModalLoan]   = useState(null);
  const [statementModalLoan, setStatementModalLoan] = useState(null);
  const [disburseModalOffer, setDisburseModalOffer] = useState(null);
  const [uploadDocsApp, setUploadDocsApp]           = useState(null);
  const [receiptData, setReceiptData]               = useState(null);

  // Apply Wizard State
  const [applyStep, setApplyStep]                     = useState(1);
  const [applyProduct, setApplyProduct]               = useState('PERSONAL_LOAN');
  const [applyAmount, setApplyAmount]                 = useState(500000);
  const [applyTenure, setApplyTenure]                 = useState(36);
  const [applyEmployment, setApplyEmployment]         = useState('Salaried');
  const [applyIncome, setApplyIncome]                 = useState('75000');
  const [applyEmployer, setApplyEmployer]             = useState('Tata Consultancy Services');
  const [applyExistingEMI, setApplyExistingEMI]       = useState('0');
  const [applyPAN, setApplyPAN]                       = useState('ABCDE1234F');
  const [applyAccountId, setApplyAccountId]           = useState('');
  const [applyInstantDisburse, setApplyInstantDisburse] = useState(true);
  const [applySubmitting, setApplySubmitting]         = useState(false);
  const [applySuccess, setApplySuccess]               = useState(null);

  // Loan Calculator State
  const [calcAmount, setCalcAmount]       = useState(750000);
  const [calcRate, setCalcRate]           = useState(10.49);
  const [calcTenure, setCalcTenure]       = useState(36);
  const [calcView, setCalcView]           = useState('yearly'); // 'yearly' | 'monthly'

  // Load Loans & Accounts
  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.getLoans().catch(() => ({ loans: [] })),
      api.getAccounts().catch(() => ({ accounts: [] })),
    ]).then(([lRes, aRes]) => {
      setData(lRes.loans || []);
      const accs = aRes.accounts || [];
      setAccounts(accs);
      if (accs.length > 0 && !applyAccountId) {
        setApplyAccountId(accs[0].id);
      }
    }).finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  // Log real-time NBA EMI Calculator interaction
  useEffect(() => {
    if (activeTab === 'Loan Calculator') {
      const timer = setTimeout(() => {
        const evt = calcAmount >= 1500000 ? 'HOME_LOAN_CALCULATOR_USED' : 'PERSONAL_LOAN_CALCULATOR_USED';
        api.logEvent(evt, { amount: calcAmount, rate: calcRate, tenure: calcTenure });
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [activeTab, calcAmount, calcTenure]);

  // Helper EMI Calculator
  const calcEMI = (p, r, t) => {
    if (!p || !t || t <= 0) return 0;
    const monthlyRate = (r / 12) / 100;
    try {
      const emi = (p * monthlyRate * Math.pow(1 + monthlyRate, t)) / (Math.pow(1 + monthlyRate, t) - 1);
      return Math.round(emi);
    } catch {
      return Math.round(p / t);
    }
  };

  // Generate Amortization Schedule
  const getAmortization = (principal, annualRate, months) => {
    const monthlyRate = (annualRate / 12) / 100;
    const emi = calcEMI(principal, annualRate, months);
    let balance = principal;
    const schedule = [];

    for (let m = 1; m <= months; m++) {
      const interest = Math.round(balance * monthlyRate);
      const prinPaid = Math.min(balance, emi - interest);
      balance = Math.max(0, balance - prinPaid);
      schedule.push({
        month: m,
        year: Math.ceil(m / 12),
        opening: Math.round(balance + prinPaid),
        emi,
        principal: prinPaid,
        interest,
        closing: Math.round(balance),
      });
      if (balance <= 0) break;
    }
    return schedule;
  };

  // Product metadata
  const loanProducts = [
    {
      id: 'PERSONAL_LOAN',
      title: 'Personal Loan',
      rate: 10.49,
      maxAmt: 1500000,
      defaultAmt: 500000,
      defaultTenure: 36,
      badge: '⚡ Instant Disbursal',
      badgeColor: c.primary,
      desc: 'All-purpose collateral-free cash for travel, wedding, or emergencies.',
      features: ['Disbursal in 60 seconds', 'Zero physical paperwork', 'Flexible tenure up to 5 yrs'],
      icon: IC.user,
    },
    {
      id: 'HOME_LOAN',
      title: 'Home Loan',
      rate: 8.40,
      maxAmt: 10000000,
      defaultAmt: 5000000,
      defaultTenure: 240,
      badge: '🏠 Low Interest',
      badgeColor: c.green,
      desc: 'Turn your dream home into reality with industry-lowest interest rates.',
      features: ['Up to 90% property value', 'Tenure up to 30 years', 'Tax benefit under 80C & 24b'],
      icon: IC.home,
    },
    {
      id: 'CAR_LOAN',
      title: 'Auto / Car Loan',
      rate: 8.95,
      maxAmt: 2500000,
      defaultAmt: 800000,
      defaultTenure: 60,
      badge: '🚗 100% On-road',
      badgeColor: c.purple,
      desc: 'Drive your dream car home today with custom zero-downpayment plans.',
      features: ['Up to 100% on-road funding', 'Fast-track approval in 2 hrs', 'Minimal documentation'],
      icon: IC.loans,
    },
    {
      id: 'EDUCATION_LOAN',
      title: 'Education Loan',
      rate: 9.15,
      maxAmt: 5000000,
      defaultAmt: 2000000,
      defaultTenure: 84,
      badge: '🎓 Study Abroad',
      badgeColor: c.amber,
      desc: 'Fund higher studies in India and top premier international universities.',
      features: ['Covers tuition & living expenses', 'Repayment holiday (Moratorium)', 'Tax deduction under 80E'],
      icon: IC.invest,
    },
    {
      id: 'BUSINESS_LOAN',
      title: 'Business Growth Loan',
      rate: 11.25,
      maxAmt: 4000000,
      defaultAmt: 1500000,
      defaultTenure: 48,
      badge: '💼 SME Working Capital',
      badgeColor: '#0284c7',
      desc: 'Scale your business with collateral-free working capital infusion.',
      features: ['No collateral required', 'Overdraft & Term loan options', 'GST-linked fast approval'],
      icon: IC.bank,
    },
    {
      id: 'GOLD_LOAN',
      title: 'Instant Gold Loan',
      rate: 8.75,
      maxAmt: 2000000,
      defaultAmt: 400000,
      defaultTenure: 12,
      badge: '✨ Instant Cash',
      badgeColor: '#eab308',
      desc: 'Pledge physical gold jewellery for lowest rate instant liquidity.',
      features: ['Instant valuation in 15 mins', 'Pay interest-only till maturity', 'Complete safety in bank vault'],
      icon: IC.gift,
    },
  ];

  const preApprovedOffers = [
    {
      id: 'PA-PL-750K',
      product_type: 'PERSONAL_LOAN',
      title: 'Pre-Approved Personal Loan',
      sub: 'Algorithmically pre-approved for your salary profile',
      amount: 750000,
      rate: 10.49,
      tenure: 48,
      color: c.purple,
      bg: '#fdf4ff',
      icon: IC.user,
      tag: '✨ 60-Sec Disbursal',
      features: ['Zero processing fee waiver', 'No physical verification required', 'Instant credit to Savings Account'],
    },
    {
      id: 'PA-HL-1500K',
      product_type: 'HOME_LOAN',
      title: 'Pre-Approved Home Loan Top-Up',
      sub: 'Exclusive festive top-up for prime customers',
      amount: 1500000,
      rate: 8.40,
      tenure: 120,
      color: c.primary,
      bg: '#eff6ff',
      icon: IC.home,
      tag: '🏠 Lowest Rate',
      features: ['Nil prepayment penalties', 'Multi-year tax optimization', 'Pre-sanctioned credit check done'],
    },
    {
      id: 'PA-CAR-1000K',
      product_type: 'CAR_LOAN',
      title: 'Express Car Loan Voucher',
      sub: 'Pre-cleared credit limit for car purchase',
      amount: 1000000,
      rate: 8.95,
      tenure: 60,
      color: c.green,
      bg: '#f0fdf4',
      icon: IC.loans,
      tag: '🚗 100% Funding',
      features: ['Dealership direct settlement', 'Complimentary fastag & insurance bundle', 'Flexible foreclosure options'],
    },
  ];

  // Active Loans & Applications separation
  const activeLoans = data.filter(l => l.status === 'APPROVED' || l.status === 'DISBURSED');
  const applicationLoans = data.filter(l => l.status === 'APPLIED' || l.status === 'IN_REVIEW');
  const allApplications = data; // show full list in My Applications

  const totalOutstanding = activeLoans.reduce((s, l) => s + (Number(l.outstanding) || Number(l.amount) || 0), 0);
  const totalEMI = activeLoans.reduce((s, l) => s + (Number(l.emi) || 0), 0);

  // Handle Apply Loan Submission
  const handleApplySubmit = async () => {
    setApplySubmitting(true);
    const selectedProd = loanProducts.find(p => p.id === applyProduct) || loanProducts[0];
    try {
      const res = await api.applyLoan({
        product_type: applyProduct,
        amount: Number(applyAmount),
        tenure: Number(applyTenure),
        interest_rate: selectedProd.rate,
        instant_disburse: applyInstantDisburse,
        account_id: applyAccountId,
        employment_type: applyEmployment,
        monthly_income: applyIncome,
        employer_name: applyEmployer,
      });
      setApplySuccess({
        ...res,
        productTitle: selectedProd.title,
        amount: applyAmount,
        tenure: applyTenure,
        rate: selectedProd.rate,
        emi: calcEMI(applyAmount, selectedProd.rate, applyTenure),
      });
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to submit loan application');
    } finally {
      setApplySubmitting(false);
    }
  };

  // Tabs list with counts
  const tabs = [
    { id: 'Overview', label: 'Overview', count: activeLoans.length },
    { id: 'Apply for Loan', label: 'Apply for Loan', count: null },
    { id: 'My Applications', label: 'My Applications', count: allApplications.length },
    { id: 'Loan Calculator', label: 'Loan Calculator', count: null },
    { id: 'Pre-approved Offers', label: 'Pre-approved Offers', count: preApprovedOffers.length },
  ];

  if (loading) return <Spinner />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {/* ── Page Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontWeight: 900, fontSize: 22, color: c.gray900, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span>Loans & Credit Hub</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: c.primary, background: c.primaryLight, padding: '3px 10px', borderRadius: 20 }}>
              CIBIL 785 • Excellent
            </span>
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: c.gray500 }}>
            Instant digital sanctions, pre-approved preferential rates & 60-second account disbursals
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => { setActiveTab('Loan Calculator'); }}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', background: c.white, border: `1.5px solid ${c.border}`, borderRadius: 10, fontWeight: 700, fontSize: 13, color: c.gray700, cursor: 'pointer' }}
          >
            <Icon d={IC.calc} size={15} color={c.primary} /> Calculate EMI
          </button>
          <button
            onClick={() => { setApplyStep(1); setActiveTab('Apply for Loan'); }}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: c.primary, border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, color: c.white, cursor: 'pointer', boxShadow: '0 3px 10px rgba(37,99,235,0.25)' }}
          >
            <Icon d={IC.plus} size={15} color={c.white} /> Apply New Loan
          </button>
        </div>
      </div>

      {/* ── Tabs Navigation ── */}
      <div style={{ display: 'flex', gap: 6, borderBottom: `2px solid ${c.border}`, marginBottom: 22, overflowX: 'auto' }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '11px 18px',
              fontSize: 13,
              fontWeight: 700,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: activeTab === tab.id ? c.primary : c.gray600,
              borderBottom: activeTab === tab.id ? `2.5px solid ${c.primary}` : '2.5px solid transparent',
              marginBottom: -2,
              transition: 'all 0.15s',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {tab.label}
            {tab.count !== null && (
              <span style={{
                fontSize: 11,
                fontWeight: 800,
                background: activeTab === tab.id ? c.primaryLight : c.gray100,
                color: activeTab === tab.id ? c.primary : c.gray600,
                padding: '1px 8px',
                borderRadius: 10,
              }}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── TAB 1: OVERVIEW ─────────────────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 310px', gap: 20, alignItems: 'start' }}>
          {/* Left Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            
            {/* 4 Summary Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
              {[
                { icon: IC.bills, iconBg: '#eff6ff', iconColor: c.primary, label: 'Total Loan Outstanding', sub: `Across ${activeLoans.length} Active Loans`, value: `₹${fmt(totalOutstanding)}`, action: null },
                { icon: IC.check, iconBg: c.greenLight, iconColor: c.green, label: 'Active Loans', sub: 'In Good Standing', value: String(activeLoans.length), action: () => setActiveTab('My Applications') },
                { icon: IC.calc, iconBg: '#fffbeb', iconColor: c.amber, label: 'Monthly EMI Commitment', sub: 'Auto-Debit Configured', value: `₹${fmt(totalEMI)}`, action: null },
                { icon: IC.bell, iconBg: '#fdf4ff', iconColor: c.purple, label: 'Next Due Date', sub: 'Auto-debit on 10th', value: '10 Oct 2026', action: null },
              ].map((s, i) => (
                <div key={i} style={{ ...sxCard, padding: '16px 18px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: s.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon d={s.icon} size={18} color={s.iconColor} />
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 11, color: c.gray500, fontWeight: 600, marginBottom: 4 }}>{s.label}</div>
                      <div style={{ fontSize: 17, fontWeight: 900, color: c.gray900 }}>{s.value}</div>
                      {s.sub && <div style={{ fontSize: 11, color: c.gray400, marginTop: 2 }}>{s.sub}</div>}
                      {s.action && (
                        <button onClick={s.action} style={{ fontSize: 11, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginTop: 4 }}>
                          View Details →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* ── My Active Loans ── */}
            <div style={sxCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                <div>
                  <h3 style={{ margin: 0, fontWeight: 800, fontSize: 16, color: c.gray900 }}>My Active Loans</h3>
                  <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>Real-time balance, EMI schedules & online repayment</div>
                </div>
                <button
                  onClick={() => { setApplyStep(1); setActiveTab('Apply for Loan'); }}
                  style={{ fontSize: 12, fontWeight: 700, color: c.primary, background: c.primaryLight, border: 'none', padding: '6px 12px', borderRadius: 8, cursor: 'pointer' }}
                >
                  + Apply Another Loan
                </button>
              </div>

              {activeLoans.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '36px 20px', background: c.gray50, borderRadius: 12 }}>
                  <div style={{ fontSize: 36, marginBottom: 10 }}>🎉</div>
                  <div style={{ fontWeight: 800, fontSize: 15, color: c.gray900, marginBottom: 4 }}>No Active Loans</div>
                  <div style={{ fontSize: 13, color: c.gray500, marginBottom: 16 }}>You do not have any ongoing loan repayments right now.</div>
                  <button
                    onClick={() => { setApplyStep(1); setActiveTab('Apply for Loan'); }}
                    style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 10, padding: '10px 20px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
                  >
                    Check Pre-Approved Loan Eligibility
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {activeLoans.map((loan, idx) => {
                    const lType = (loan.product_type || 'PERSONAL_LOAN').replace(/_/g, ' ');
                    const lAcNo = loan.account_no || ('LN-' + (loan.id || '000').slice(0, 8).toUpperCase());
                    const lSanctioned = fmtDate(loan.applied_at);
                    const lOutstanding = Number(loan.outstanding) || Number(loan.amount) || 0;
                    const lAmount = Number(loan.amount) || 0;
                    const lRate = loan.interest_rate ? `${loan.interest_rate}% p.a.` : '10.49% p.a.';
                    const lEMI = Number(loan.emi) || calcEMI(lAmount, Number(loan.interest_rate || 10.5), loan.tenure || 12);
                    const lDue = loan.next_emi_date || '10 Oct 2026';
                    const lProgress = loan.progress || 25;
                    const lPaid = loan.emis_paid || 3;
                    const lTotal = loan.total_emis || loan.tenure || 12;

                    return (
                      <div key={loan.id || idx} style={{ border: `1.5px solid ${c.border}`, borderRadius: 14, padding: '18px 20px', background: idx === 0 ? '#fcfdfe' : c.white, transition: 'box-shadow 0.2s' }}>
                        {/* Header Row */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{ width: 44, height: 44, borderRadius: 12, background: idx === 0 ? '#eff6ff' : '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Icon d={idx === 0 ? IC.home : IC.user} size={22} color={idx === 0 ? c.primary : c.green} />
                            </div>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontWeight: 800, fontSize: 16, color: c.gray900, textTransform: 'capitalize' }}>{lType}</span>
                                <span style={{ fontSize: 11, fontWeight: 700, color: c.green, background: c.greenLight, padding: '2px 10px', borderRadius: 20 }}>Active</span>
                              </div>
                              <div style={{ fontSize: 11, color: c.gray500, marginTop: 2 }}>
                                Loan A/C: <span style={{ fontFamily: 'monospace', fontWeight: 700, color: c.gray700 }}>{lAcNo}</span> • Sanctioned on {lSanctioned}
                              </div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              onClick={() => setPayModalLoan(loan)}
                              style={{ display: 'flex', alignItems: 'center', gap: 6, background: c.primary, color: c.white, border: 'none', borderRadius: 8, padding: '8px 14px', fontWeight: 700, fontSize: 12, cursor: 'pointer', boxShadow: '0 2px 8px rgba(37,99,235,0.25)' }}
                            >
                              <Icon d={IC.zap} size={14} color={c.white} /> Pay EMI Now
                            </button>
                            <button
                              onClick={() => setScheduleModalLoan(loan)}
                              style={{ background: c.gray100, color: c.gray700, border: 'none', borderRadius: 8, padding: '8px 12px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}
                            >
                              Repayment Schedule
                            </button>
                            <button
                              onClick={() => setStatementModalLoan(loan)}
                              style={{ background: c.gray100, color: c.gray700, border: 'none', borderRadius: 8, padding: '8px 12px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}
                            >
                              Statement
                            </button>
                          </div>
                        </div>

                        {/* Metric Grid */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, background: c.gray50, borderRadius: 10, padding: '12px 16px', marginBottom: 14 }}>
                          <div>
                            <div style={{ fontSize: 11, color: c.gray500, fontWeight: 600, marginBottom: 2 }}>Outstanding Principal</div>
                            <div style={{ fontSize: 16, fontWeight: 900, color: c.gray900 }}>₹{fmt(lOutstanding)}</div>
                            <div style={{ fontSize: 10, color: c.gray400 }}>Sanctioned: ₹{fmt(lAmount)}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: 11, color: c.gray500, fontWeight: 600, marginBottom: 2 }}>Interest Rate</div>
                            <div style={{ fontSize: 16, fontWeight: 900, color: c.gray900 }}>{lRate}</div>
                            <div style={{ fontSize: 10, color: c.green, fontWeight: 600 }}>Fixed Annual Rate</div>
                          </div>
                          <div>
                            <div style={{ fontSize: 11, color: c.gray500, fontWeight: 600, marginBottom: 2 }}>Monthly EMI</div>
                            <div style={{ fontSize: 16, fontWeight: 900, color: c.primary }}>₹{fmt(lEMI)}</div>
                            <div style={{ fontSize: 10, color: c.gray500 }}>Next due: {lDue}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: 11, color: c.gray500, fontWeight: 600, marginBottom: 2 }}>Tenure Progress</div>
                            <div style={{ fontSize: 16, fontWeight: 900, color: c.gray900 }}>{lPaid} / {lTotal} Months</div>
                            <div style={{ fontSize: 10, color: c.gray400 }}>{lTotal - lPaid} EMIs remaining</div>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 600, color: c.gray600, marginBottom: 6 }}>
                            <span>Repayment Progress</span>
                            <span style={{ fontWeight: 800, color: c.primary }}>{lProgress}% Repaid</span>
                          </div>
                          <div style={{ width: '100%', height: 7, background: c.gray200, borderRadius: 10, overflow: 'hidden' }}>
                            <div style={{ width: `${lProgress}%`, height: '100%', background: `linear-gradient(90deg, ${c.primary}, ${c.primaryDark})`, borderRadius: 10, transition: 'width 0.6s ease' }} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ── Pre-Approved Banner Card ── */}
            <div style={{ ...sxCard, background: 'linear-gradient(135deg, #1e3a8a 0%, #1e1b4b 100%)', color: c.white, border: 'none', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span style={{ background: 'rgba(255,255,255,0.2)', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 800, letterSpacing: 0.5 }}>
                    ✨ EXCLUSIVE PRE-APPROVED OFFER
                  </span>
                  <span style={{ fontSize: 11, color: '#93c5fd' }}>Verified against salary records</span>
                </div>
                <h3 style={{ margin: '0 0 6px 0', fontWeight: 900, fontSize: 20, color: c.white }}>
                  Get ₹7,50,000 Instant Personal Loan @ 10.49% p.a.
                </h3>
                <p style={{ margin: '0 0 16px 0', fontSize: 13, color: '#bfdbfe', maxWidth: 520 }}>
                  Funds credited to your primary Savings Account in under 60 seconds. Zero paperwork, zero foreclosure charges after 6 months.
                </p>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => setDisburseModalOffer(preApprovedOffers[0])}
                    style={{ background: c.white, color: '#1e3a8a', border: 'none', borderRadius: 10, padding: '11px 22px', fontWeight: 800, fontSize: 13, cursor: 'pointer', boxShadow: '0 4px 14px rgba(0,0,0,0.2)' }}
                  >
                    ⚡ Claim & Disburse Instantly
                  </button>
                  <button
                    onClick={() => setActiveTab('Pre-approved Offers')}
                    style={{ background: 'rgba(255,255,255,0.15)', color: c.white, border: '1px solid rgba(255,255,255,0.3)', borderRadius: 10, padding: '11px 18px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
                  >
                    View All 3 Offers →
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* EMI Calendar */}
            <div style={sxCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ fontWeight: 800, fontSize: 15, color: c.gray900 }}>EMI Calendar</div>
                <span style={{ fontSize: 11, fontWeight: 700, color: c.primary, background: c.primaryLight, padding: '2px 8px', borderRadius: 6 }}>October 2026</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, marginBottom: 6 }}>
                {['M','T','W','T','F','S','S'].map((d, i) => (
                  <div key={i} style={{ textAlign: 'center', fontSize: 10, fontWeight: 700, color: c.gray400, padding: '2px 0' }}>{d}</div>
                ))}
              </div>
              {/* Calendar Days */}
              {[[28,29,30,1,2,3,4],[5,6,7,8,9,10,11],[12,13,14,15,16,17,18],[19,20,21,22,23,24,25],[26,27,28,29,30,31,1]].map((row, ri) => (
                <div key={ri} style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, marginBottom: 2 }}>
                  {row.map((d, di) => {
                    const isDue = d === 10 && ri === 1;
                    const isOther = (ri === 0 && d > 20) || (ri === 4 && d < 10);
                    return (
                      <div
                        key={di}
                        onClick={isDue && activeLoans.length > 0 ? () => setPayModalLoan(activeLoans[0]) : undefined}
                        title={isDue ? 'EMI Due Date: Click to pay' : undefined}
                        style={{
                          textAlign: 'center',
                          fontSize: 11,
                          fontWeight: isDue ? 900 : 500,
                          color: isOther ? c.gray300 : isDue ? c.white : c.gray700,
                          background: isDue ? c.primary : 'none',
                          borderRadius: '50%',
                          width: 26,
                          height: 26,
                          lineHeight: '26px',
                          margin: '0 auto',
                          cursor: isDue ? 'pointer' : 'default',
                          boxShadow: isDue ? '0 2px 6px rgba(37,99,235,0.4)' : 'none',
                        }}
                      >
                        {d}
                      </div>
                    );
                  })}
                </div>
              ))}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 12, padding: '8px 10px', background: c.gray50, borderRadius: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: c.primary }} />
                <span style={{ fontSize: 11, color: c.gray600, fontWeight: 600 }}>Next EMI Due on 10 Oct 2026</span>
              </div>
            </div>

            {/* Credit Score Widget */}
            <div style={sxCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>Credit Health</div>
                <Badge color={c.green}>EXCELLENT</Badge>
              </div>
              <div style={{ textAlign: 'center', padding: '10px 0' }}>
                <div style={{ fontSize: 36, fontWeight: 900, color: c.green, lineHeight: 1 }}>785</div>
                <div style={{ fontSize: 11, color: c.gray400, marginTop: 4 }}>CIBIL TransUnion Score (out of 900)</div>
              </div>
              <div style={{ width: '100%', height: 6, background: c.gray200, borderRadius: 6, overflow: 'hidden', margin: '10px 0' }}>
                <div style={{ width: '87%', height: '100%', background: 'linear-gradient(90deg, #10b981, #059669)', borderRadius: 6 }} />
              </div>
              <div style={{ fontSize: 11, color: c.gray500, textAlign: 'center' }}>
                Top 5% borrower tier • Eligible for lowest prime lending rates
              </div>
            </div>

            {/* Quick Actions List */}
            <div style={sxCard}>
              <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900, marginBottom: 12 }}>Quick Actions</div>
              {[
                { icon: IC.plus, label: 'Apply for New Loan', act: () => { setApplyStep(1); setActiveTab('Apply for Loan'); } },
                { icon: IC.calc, label: 'Calculate Loan EMI', act: () => setActiveTab('Loan Calculator') },
                { icon: IC.gift, label: 'Pre-approved Offers', act: () => setActiveTab('Pre-approved Offers') },
                { icon: IC.download, label: 'Download Interest Certificate', act: () => alert('Interest Certificate (IT Form 16A) downloaded for FY 2025-26.') },
              ].map((qa, i) => (
                <button
                  key={i}
                  onClick={qa.act}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '9px 10px',
                    border: 'none',
                    background: 'none',
                    borderRadius: 8,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = c.gray50}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 28, height: 28, borderRadius: 6, background: c.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon d={qa.icon} size={14} color={c.primary} />
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: c.gray900 }}>{qa.label}</span>
                  </div>
                  <Icon d={IC.chevR} size={14} color={c.gray400} />
                </button>
              ))}
            </div>

            {/* Dedicated Loan Manager */}
            <div style={{ ...sxCard, background: 'linear-gradient(135deg, #f8faff 0%, #eff6ff 100%)' }}>
              <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900, marginBottom: 4 }}>Loan Concierge</div>
              <div style={{ fontSize: 12, color: c.gray500, marginBottom: 12 }}>
                Assigned Priority Manager: <strong>Vikram Sharma</strong>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <a
                  href="tel:18004195959"
                  style={{ flex: 1, textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, background: c.white, border: `1.5px solid ${c.border}`, borderRadius: 8, padding: '8px', fontWeight: 700, fontSize: 12, color: c.gray700 }}
                >
                  <Icon d={IC.phone} size={13} color={c.primary} /> Call Desk
                </a>
                <button
                  onClick={() => alert('Callback request logged! Vikram Sharma will call you within 15 minutes.')}
                  style={{ flex: 1, background: c.primary, color: c.white, border: 'none', borderRadius: 8, padding: '8px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}
                >
                  Request Callback
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── TAB 2: APPLY FOR LOAN (4-STEP GUIDED WIZARD) ─────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Apply for Loan' && (
        <div style={{ maxWidth: 880, margin: '0 auto', width: '100%' }}>
          {/* Stepper Progress Bar */}
          <div style={{ ...sxCard, marginBottom: 20, padding: '16px 24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
              {[
                { step: 1, label: '1. Select Loan Type' },
                { step: 2, label: '2. Amount & Tenure' },
                { step: 3, label: '3. Income & KYC' },
                { step: 4, label: '4. Disbursal & Sanction' },
              ].map(s => (
                <div
                  key={s.step}
                  onClick={() => { if (s.step < applyStep) setApplyStep(s.step); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    cursor: s.step < applyStep ? 'pointer' : 'default',
                    opacity: applyStep === s.step ? 1 : applyStep > s.step ? 0.9 : 0.45,
                  }}
                >
                  <div style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: applyStep > s.step ? c.green : applyStep === s.step ? c.primary : c.gray200,
                    color: c.white,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: 12,
                  }}>
                    {applyStep > s.step ? '✓' : s.step}
                  </div>
                  <span style={{ fontSize: 13, fontWeight: applyStep === s.step ? 800 : 600, color: applyStep === s.step ? c.primary : c.gray700 }}>
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Success Screen if submitted */}
          {applySuccess ? (
            <div style={{ ...sxCard, textAlign: 'center', padding: '40px 30px' }}>
              <div style={{ width: 68, height: 68, borderRadius: '50%', background: c.greenLight, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px auto' }}>
                <Icon d={IC.check} size={36} color={c.green} />
              </div>
              <h2 style={{ margin: '0 0 8px 0', fontWeight: 900, fontSize: 24, color: c.gray900 }}>
                {applySuccess.disbursed ? 'Loan Sanctioned & Disbursed! 🎉' : 'Application Submitted Successfully! 🎉'}
              </h2>
              <p style={{ margin: '0 auto 24px auto', fontSize: 14, color: c.gray600, maxWidth: 520 }}>
                {applySuccess.disbursed
                  ? `Congratulations! ₹${fmt(applySuccess.amount)} has been credited instantly to your bank account. Your first EMI will be auto-debited on 10 Oct 2026.`
                  : `Your application has been received with Application Ref: ${applySuccess.ref_no}. Our underwriting desk is evaluating your sanction.`}
              </p>

              <div style={{ background: c.gray50, borderRadius: 12, padding: '18px 24px', maxWidth: 480, margin: '0 auto 28px auto', textAlign: 'left', border: `1px solid ${c.border}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: `1px solid ${c.border}`, fontSize: 13 }}>
                  <span style={{ color: c.gray500 }}>Application Ref No.</span>
                  <span style={{ fontWeight: 800, fontFamily: 'monospace', color: c.gray900 }}>{applySuccess.ref_no}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: `1px solid ${c.border}`, fontSize: 13 }}>
                  <span style={{ color: c.gray500 }}>Sanctioned Amount</span>
                  <span style={{ fontWeight: 900, color: c.green }}>₹{fmt(applySuccess.amount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: `1px solid ${c.border}`, fontSize: 13 }}>
                  <span style={{ color: c.gray500 }}>Tenure</span>
                  <span style={{ fontWeight: 700, color: c.gray900 }}>{applySuccess.tenure} Months</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: `1px solid ${c.border}`, fontSize: 13 }}>
                  <span style={{ color: c.gray500 }}>Interest Rate</span>
                  <span style={{ fontWeight: 700, color: c.gray900 }}>{applySuccess.rate}% p.a.</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13 }}>
                  <span style={{ color: c.gray500 }}>Status</span>
                  <span style={{ fontWeight: 800, color: applySuccess.disbursed ? c.green : c.amber }}>
                    {applySuccess.disbursed ? 'DISBURSED' : 'IN_REVIEW'}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
                <button
                  onClick={() => { setApplySuccess(null); setApplyStep(1); setActiveTab('Overview'); }}
                  style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 10, padding: '12px 24px', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}
                >
                  View Active Loans
                </button>
                <button
                  onClick={() => { setApplySuccess(null); setApplyStep(1); setActiveTab('My Applications'); }}
                  style={{ background: c.gray100, color: c.gray800, border: 'none', borderRadius: 10, padding: '12px 24px', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}
                >
                  Track in Applications
                </button>
              </div>
            </div>
          ) : (
            <div style={sxCard}>
              {/* STEP 1: CHOOSE LOAN PRODUCT */}
              {applyStep === 1 && (
                <div>
                  <h3 style={{ margin: '0 0 6px 0', fontWeight: 900, fontSize: 18, color: c.gray900 }}>Step 1: Choose Loan Category</h3>
                  <p style={{ margin: '0 0 20px 0', fontSize: 13, color: c.gray500 }}>Select the credit product designed for your specific financing need.</p>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
                    {loanProducts.map(p => {
                      const isSelected = applyProduct === p.id;
                      return (
                        <div
                          key={p.id}
                          onClick={() => {
                            setApplyProduct(p.id);
                            setApplyAmount(p.defaultAmt);
                            setApplyTenure(p.defaultTenure);
                          }}
                          style={{
                            border: isSelected ? `2px solid ${c.primary}` : `1.5px solid ${c.border}`,
                            borderRadius: 14,
                            padding: '16px 18px',
                            background: isSelected ? '#f8faff' : c.white,
                            cursor: 'pointer',
                            position: 'relative',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div style={{ width: 38, height: 38, borderRadius: 10, background: isSelected ? c.primaryLight : c.gray100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Icon d={p.icon} size={18} color={isSelected ? c.primary : c.gray600} />
                              </div>
                              <div>
                                <div style={{ fontWeight: 800, fontSize: 15, color: c.gray900 }}>{p.title}</div>
                                <div style={{ fontSize: 12, fontWeight: 700, color: c.primary }}>From {p.rate}% p.a.</div>
                              </div>
                            </div>
                            <span style={{ fontSize: 11, fontWeight: 700, color: p.badgeColor, background: `${p.badgeColor}18`, padding: '2px 8px', borderRadius: 10 }}>
                              {p.badge}
                            </span>
                          </div>
                          <p style={{ margin: '0 0 10px 0', fontSize: 12, color: c.gray600 }}>{p.desc}</p>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {p.features.map((feat, fi) => (
                              <div key={fi} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: c.gray500 }}>
                                <span style={{ color: c.green, fontWeight: 800 }}>✓</span> {feat}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24 }}>
                    <button
                      onClick={() => setApplyStep(2)}
                      style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 10, padding: '12px 28px', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}
                    >
                      Continue to Amount & Tenure →
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: AMOUNT & TENURE */}
              {applyStep === 2 && (() => {
                const curProd = loanProducts.find(p => p.id === applyProduct) || loanProducts[0];
                const calculatedEMI = calcEMI(applyAmount, curProd.rate, applyTenure);
                const totalPayable = calculatedEMI * applyTenure;
                const totalInterest = totalPayable - applyAmount;

                return (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <div>
                        <h3 style={{ margin: '0 0 4px 0', fontWeight: 900, fontSize: 18, color: c.gray900 }}>Step 2: Configure Amount & Tenure</h3>
                        <p style={{ margin: 0, fontSize: 13, color: c.gray500 }}>Customize your borrowing limit and monthly installment comfort.</p>
                      </div>
                      <Badge color={c.primary}>{curProd.title} @ {curProd.rate}% p.a.</Badge>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 24, alignItems: 'start' }}>
                      {/* Left: Sliders */}
                      <div>
                        {/* Amount Slider */}
                        <div style={{ marginBottom: 24 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                            <span style={{ fontSize: 13, fontWeight: 700, color: c.gray700 }}>Required Loan Amount</span>
                            <span style={{ fontSize: 20, fontWeight: 900, color: c.primary }}>₹{fmt(applyAmount)}</span>
                          </div>
                          <input
                            type="range"
                            min={50000}
                            max={curProd.maxAmt}
                            step={25000}
                            value={applyAmount}
                            onChange={e => setApplyAmount(Number(e.target.value))}
                            style={{ width: '100%', accentColor: c.primary, height: 6, cursor: 'pointer' }}
                          />
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: c.gray400, marginTop: 4 }}>
                            <span>Min: ₹50,000</span>
                            <span>Max: ₹{fmt(curProd.maxAmt)}</span>
                          </div>
                          {/* Quick Chips */}
                          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                            {[100000, 300000, 500000, 1000000, 2500000].filter(v => v <= curProd.maxAmt).map(v => (
                              <button
                                key={v}
                                onClick={() => setApplyAmount(v)}
                                style={{
                                  padding: '5px 10px',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  background: applyAmount === v ? c.primary : c.gray100,
                                  color: applyAmount === v ? c.white : c.gray700,
                                  border: 'none',
                                  borderRadius: 6,
                                  cursor: 'pointer',
                                }}
                              >
                                ₹{v >= 100000 ? `${v / 100000}L` : `${v / 1000}k`}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Tenure Slider */}
                        <div style={{ marginBottom: 20 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                            <span style={{ fontSize: 13, fontWeight: 700, color: c.gray700 }}>Loan Tenure</span>
                            <span style={{ fontSize: 18, fontWeight: 900, color: c.gray900 }}>
                              {applyTenure} Months ({Math.round((applyTenure / 12) * 10) / 10} Yrs)
                            </span>
                          </div>
                          <input
                            type="range"
                            min={12}
                            max={applyProduct === 'HOME_LOAN' ? 240 : 84}
                            step={6}
                            value={applyTenure}
                            onChange={e => setApplyTenure(Number(e.target.value))}
                            style={{ width: '100%', accentColor: c.primary, height: 6, cursor: 'pointer' }}
                          />
                          {/* Tenure Chips */}
                          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                            {[12, 24, 36, 48, 60, 120, 240].filter(t => t <= (applyProduct === 'HOME_LOAN' ? 240 : 84)).map(t => (
                              <button
                                key={t}
                                onClick={() => setApplyTenure(t)}
                                style={{
                                  padding: '5px 10px',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  background: applyTenure === t ? c.primary : c.gray100,
                                  color: applyTenure === t ? c.white : c.gray700,
                                  border: 'none',
                                  borderRadius: 6,
                                  cursor: 'pointer',
                                }}
                              >
                                {t}m
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Right: Live Calculation Card */}
                      <div style={{ background: '#f8faff', border: `1.5px solid ${c.primary}33`, borderRadius: 14, padding: 20 }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: c.gray500, textTransform: 'uppercase', letterSpacing: 0.5 }}>Estimated Monthly EMI</div>
                        <div style={{ fontSize: 32, fontWeight: 900, color: c.primary, margin: '6px 0 12px 0' }}>
                          ₹{fmt(calculatedEMI)}
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, borderTop: `1px solid ${c.border}`, paddingTop: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                            <span style={{ color: c.gray500 }}>Principal Amount</span>
                            <span style={{ fontWeight: 800, color: c.gray900 }}>₹{fmt(applyAmount)}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                            <span style={{ color: c.gray500 }}>Total Interest</span>
                            <span style={{ fontWeight: 800, color: c.amber }}>₹{fmt(totalInterest)}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                            <span style={{ color: c.gray500 }}>Total Repayment</span>
                            <span style={{ fontWeight: 800, color: c.gray900 }}>₹{fmt(totalPayable)}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                            <span style={{ color: c.gray500 }}>Processing Fee</span>
                            <span style={{ fontWeight: 800, color: c.green }}>₹0 (Waiver Active)</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24, borderTop: `1px solid ${c.border}`, paddingTop: 16 }}>
                      <button
                        onClick={() => setApplyStep(1)}
                        style={{ background: c.gray100, color: c.gray700, border: 'none', borderRadius: 10, padding: '12px 22px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
                      >
                        ← Back
                      </button>
                      <button
                        onClick={() => setApplyStep(3)}
                        style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 10, padding: '12px 28px', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}
                      >
                        Continue to Income & KYC →
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* STEP 3: INCOME & KYC */}
              {applyStep === 3 && (
                <div>
                  <h3 style={{ margin: '0 0 6px 0', fontWeight: 900, fontSize: 18, color: c.gray900 }}>Step 3: Income & Employment Details</h3>
                  <p style={{ margin: '0 0 20px 0', fontSize: 13, color: c.gray500 }}>Provide your financial details for automated instant underwriting.</p>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 18, marginBottom: 20 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Employment Type</label>
                      <select
                        value={applyEmployment}
                        onChange={e => setApplyEmployment(e.target.value)}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 600, outline: 'none' }}
                      >
                        <option value="Salaried">Salaried (MNC / Pvt Ltd / Govt)</option>
                        <option value="Self-Employed">Self-Employed Professional (Doctor, CA, Architect)</option>
                        <option value="Business Owner">Business Owner / Proprietor</option>
                        <option value="Partnership">Director / Partner</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Monthly In-Hand Net Income (₹)</label>
                      <input
                        type="number"
                        value={applyIncome}
                        onChange={e => setApplyIncome(e.target.value)}
                        placeholder="e.g. 75000"
                        style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 700, outline: 'none' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Employer / Organization Name</label>
                      <input
                        type="text"
                        value={applyEmployer}
                        onChange={e => setApplyEmployer(e.target.value)}
                        placeholder="e.g. Infosys, TCS, HDFC"
                        style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 600, outline: 'none' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Permanent Account Number (PAN)</label>
                      <input
                        type="text"
                        value={applyPAN}
                        onChange={e => setApplyPAN(e.target.value.toUpperCase())}
                        maxLength={10}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 700, fontFamily: 'monospace', outline: 'none' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Existing Ongoing Monthly EMIs (₹)</label>
                      <input
                        type="number"
                        value={applyExistingEMI}
                        onChange={e => setApplyExistingEMI(e.target.value)}
                        placeholder="0"
                        style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 600, outline: 'none' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Automated Bureau Verification</label>
                      <div style={{ background: c.greenLight, border: `1px solid ${c.green}44`, borderRadius: 8, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Icon d={IC.check} size={16} color={c.green} />
                        <span style={{ fontSize: 12, fontWeight: 700, color: c.greenDark }}>CIBIL 785 Linked to PAN Verified</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `1px solid ${c.border}`, paddingTop: 16 }}>
                    <button
                      onClick={() => setApplyStep(2)}
                      style={{ background: c.gray100, color: c.gray700, border: 'none', borderRadius: 10, padding: '12px 22px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
                    >
                      ← Back
                    </button>
                    <button
                      onClick={() => setApplyStep(4)}
                      style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 10, padding: '12px 28px', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}
                    >
                      Proceed to Disbursal Setup →
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4: DISBURSAL ACCOUNT & INSTANT SANCTION */}
              {applyStep === 4 && (() => {
                const curProd = loanProducts.find(p => p.id === applyProduct) || loanProducts[0];
                const calculatedEMI = calcEMI(applyAmount, curProd.rate, applyTenure);

                return (
                  <div>
                    <h3 style={{ margin: '0 0 6px 0', fontWeight: 900, fontSize: 18, color: c.gray900 }}>Step 4: Disbursal Bank Account & Final Review</h3>
                    <p style={{ margin: '0 0 20px 0', fontSize: 13, color: c.gray500 }}>Select the account to receive funds and authorize e-Mandate auto-debit.</p>

                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 24, marginBottom: 24 }}>
                      {/* Left: Account select & Disbursal Toggle */}
                      <div>
                        <div style={{ marginBottom: 18 }}>
                          <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: c.gray800, marginBottom: 8 }}>
                            Credit Funds To Account
                          </label>
                          <select
                            value={applyAccountId}
                            onChange={e => setApplyAccountId(e.target.value)}
                            style={{ width: '100%', padding: '12px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 14, fontWeight: 700, outline: 'none' }}
                          >
                            {accounts.map(acc => (
                              <option key={acc.id} value={acc.id}>
                                {acc.account_type} ({acc.account_number}) — Balance: ₹{fmt(acc.balance)}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Instant Disbursal Switch */}
                        <div style={{ background: '#eff6ff', border: `1.5px solid ${c.primary}44`, borderRadius: 12, padding: '16px', marginBottom: 16 }}>
                          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={applyInstantDisburse}
                              onChange={e => setApplyInstantDisburse(e.target.checked)}
                              style={{ width: 18, height: 18, accentColor: c.primary, marginTop: 2 }}
                            />
                            <div>
                              <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900, display: 'flex', alignItems: 'center', gap: 6 }}>
                                ⚡ Enable Instant Disbursal (Funds credited immediately)
                              </div>
                              <div style={{ fontSize: 12, color: c.gray600, marginTop: 4 }}>
                                Bypass branch processing. As a pre-qualified customer, the full loan amount will be credited to your selected account right now!
                              </div>
                            </div>
                          </label>
                        </div>

                        {/* e-Mandate Consent */}
                        <div style={{ background: c.gray50, borderRadius: 10, padding: '12px 14px', fontSize: 11, color: c.gray600 }}>
                          By proceeding, I authorize NBA Bank to establish a recurring NACH e-Mandate of <strong>₹{fmt(calculatedEMI)}/month</strong> on the selected account for loan repayment.
                        </div>
                      </div>

                      {/* Right: Sanction Sheet Summary */}
                      <div style={{ background: '#fcfcfd', border: `1.5px solid ${c.border}`, borderRadius: 14, padding: 20 }}>
                        <div style={{ fontSize: 12, fontWeight: 800, color: c.primary, textTransform: 'uppercase', marginBottom: 10 }}>Sanction Summary</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                            <span style={{ color: c.gray500 }}>Loan Type</span>
                            <span style={{ fontWeight: 800, color: c.gray900 }}>{curProd.title}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                            <span style={{ color: c.gray500 }}>Loan Amount</span>
                            <span style={{ fontWeight: 900, color: c.primary }}>₹{fmt(applyAmount)}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                            <span style={{ color: c.gray500 }}>Tenure</span>
                            <span style={{ fontWeight: 700, color: c.gray900 }}>{applyTenure} Months</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                            <span style={{ color: c.gray500 }}>Interest Rate</span>
                            <span style={{ fontWeight: 700, color: c.gray900 }}>{curProd.rate}% p.a.</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                            <span style={{ color: c.gray500 }}>Monthly Installment</span>
                            <span style={{ fontWeight: 900, color: c.green }}>₹{fmt(calculatedEMI)} / mo</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                            <span style={{ color: c.gray500 }}>First EMI Date</span>
                            <span style={{ fontWeight: 700, color: c.gray900 }}>10 Oct 2026</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `1px solid ${c.border}`, paddingTop: 16 }}>
                      <button
                        onClick={() => setApplyStep(3)}
                        disabled={applySubmitting}
                        style={{ background: c.gray100, color: c.gray700, border: 'none', borderRadius: 10, padding: '12px 22px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
                      >
                        ← Back
                      </button>
                      <button
                        onClick={handleApplySubmit}
                        disabled={applySubmitting}
                        style={{
                          background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
                          color: c.white,
                          border: 'none',
                          borderRadius: 10,
                          padding: '12px 32px',
                          fontWeight: 800,
                          fontSize: 14,
                          cursor: 'pointer',
                          boxShadow: '0 4px 14px rgba(37,99,235,0.35)',
                          opacity: applySubmitting ? 0.7 : 1,
                        }}
                      >
                        {applySubmitting ? 'Sanctioning & Disbursing…' : applyInstantDisburse ? '⚡ Confirm & Disburse Loan' : 'Submit Application'}
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── TAB 3: MY APPLICATIONS ──────────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'My Applications' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ margin: 0, fontWeight: 800, fontSize: 17, color: c.gray900 }}>Loan Applications & Tracking</h3>
              <p style={{ margin: '3px 0 0', fontSize: 13, color: c.gray500 }}>Track real-time underwriting milestones and submit additional compliance documents.</p>
            </div>
            <button
              onClick={() => { setApplyStep(1); setActiveTab('Apply for Loan'); }}
              style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 8, padding: '9px 16px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
            >
              + New Application
            </button>
          </div>

          {allApplications.length === 0 ? (
            <div style={{ ...sxCard, textAlign: 'center', padding: '40px 20px' }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>📁</div>
              <div style={{ fontWeight: 800, fontSize: 16, color: c.gray900, marginBottom: 4 }}>No Applications Yet</div>
              <div style={{ fontSize: 13, color: c.gray500, marginBottom: 16 }}>You haven't submitted any loan requests. Apply today with instant eligibility check!</div>
              <button
                onClick={() => { setApplyStep(1); setActiveTab('Apply for Loan'); }}
                style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 8, padding: '10px 20px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
              >
                Start Loan Application
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {allApplications.map((app, idx) => {
                const prodName = (app.product_type || 'PERSONAL_LOAN').replace(/_/g, ' ');
                const appRef = `APP-LN-${(app.id || '94821').slice(0, 5).toUpperCase()}`;
                const appAmt = Number(app.amount) || 0;
                const appDate = fmtDate(app.applied_at);
                const isDisbursed = app.status === 'DISBURSED';
                const isApproved = app.status === 'APPROVED';
                const isInReview = app.status === 'IN_REVIEW' || app.status === 'APPLIED';

                // 4-step timeline status
                const step1 = true;
                const step2 = isApproved || isDisbursed || isInReview;
                const step3 = isApproved || isDisbursed;
                const step4 = isDisbursed;

                return (
                  <div key={app.id || idx} style={sxCard}>
                    {/* Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 44, height: 44, borderRadius: 12, background: c.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Icon d={IC.bills} size={20} color={c.primary} />
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontWeight: 800, fontSize: 16, color: c.gray900, textTransform: 'capitalize' }}>{prodName}</span>
                            <span style={{
                              fontSize: 11,
                              fontWeight: 800,
                              color: isDisbursed ? c.green : isApproved ? c.primary : c.amber,
                              background: isDisbursed ? c.greenLight : isApproved ? c.primaryLight : c.amberLight,
                              padding: '2px 10px',
                              borderRadius: 20,
                            }}>
                              {app.status}
                            </span>
                          </div>
                          <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>
                            Ref: <strong style={{ fontFamily: 'monospace', color: c.gray800 }}>{appRef}</strong> • Applied on {appDate}
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 11, color: c.gray400, fontWeight: 600 }}>Sanctioned Amount</div>
                        <div style={{ fontSize: 18, fontWeight: 900, color: c.gray900 }}>₹{fmt(appAmt)}</div>
                        <div style={{ fontSize: 11, color: c.gray500 }}>{app.tenure}m @ {app.interest_rate}% p.a.</div>
                      </div>
                    </div>

                    {/* Stepper Timeline */}
                    <div style={{ background: c.gray50, borderRadius: 12, padding: '16px 20px', marginBottom: 16 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, position: 'relative' }}>
                        {[
                          { title: 'Application Submitted', sub: 'Details Received', active: step1 },
                          { title: 'Document & KYC', sub: 'Instant CIBIL Match', active: step2 },
                          { title: 'Underwriting', sub: 'Credit Sanction Ready', active: step3 },
                          { title: 'Disbursal to Account', sub: isDisbursed ? 'Funds Credited' : 'Pending Disbursal', active: step4 },
                        ].map((st, si) => (
                          <div key={si} style={{ textAlign: 'center', opacity: st.active ? 1 : 0.45 }}>
                            <div style={{
                              width: 28,
                              height: 28,
                              borderRadius: '50%',
                              background: st.active ? c.green : c.gray300,
                              color: c.white,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              margin: '0 auto 6px auto',
                              fontWeight: 800,
                              fontSize: 12,
                            }}>
                              {st.active ? '✓' : si + 1}
                            </div>
                            <div style={{ fontSize: 12, fontWeight: 700, color: st.active ? c.gray900 : c.gray500 }}>{st.title}</div>
                            <div style={{ fontSize: 10, color: c.gray400 }}>{st.sub}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                      {isApproved && (
                        <button
                          onClick={() => setDisburseModalOffer({
                            id: app.id,
                            product_type: app.product_type,
                            title: prodName,
                            amount: appAmt,
                            rate: app.interest_rate || 10.49,
                            tenure: app.tenure || 36,
                          })}
                          style={{ background: c.green, color: c.white, border: 'none', borderRadius: 8, padding: '8px 16px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}
                        >
                          ⚡ Claim & Disburse to Account
                        </button>
                      )}
                      {isInReview && (
                        <button
                          onClick={() => setUploadDocsApp(app)}
                          style={{ background: c.primaryLight, color: c.primary, border: `1px solid ${c.primary}44`, borderRadius: 8, padding: '8px 16px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}
                        >
                          📄 Upload Additional Documents
                        </button>
                      )}
                      {isDisbursed && (
                        <button
                          onClick={() => setActiveTab('Overview')}
                          style={{ background: c.gray100, color: c.gray700, border: 'none', borderRadius: 8, padding: '8px 16px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}
                        >
                          View in Active Loans →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── TAB 4: LOAN CALCULATOR ──────────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Loan Calculator' && (() => {
        const monthlyEMI = calcEMI(calcAmount, calcRate, calcTenure);
        const totalPayable = monthlyEMI * calcTenure;
        const totalInterest = Math.max(0, totalPayable - calcAmount);
        const principalPct = totalPayable > 0 ? Math.round((calcAmount / totalPayable) * 100) : 100;
        const interestPct = 100 - principalPct;

        const schedule = getAmortization(calcAmount, calcRate, calcTenure);
        
        // Group by year if yearly view
        const yearlySchedule = [];
        if (calcView === 'yearly') {
          const yearsCount = Math.ceil(calcTenure / 12);
          for (let y = 1; y <= yearsCount; y++) {
            const monthsInYear = schedule.filter(s => s.year === y);
            if (monthsInYear.length > 0) {
              const opening = monthsInYear[0].opening;
              const closing = monthsInYear[monthsInYear.length - 1].closing;
              const prin = monthsInYear.reduce((acc, m) => acc + m.principal, 0);
              const intPaid = monthsInYear.reduce((acc, m) => acc + m.interest, 0);
              const totalEmiYear = prin + intPaid;
              yearlySchedule.push({ year: y, opening, emi: totalEmiYear, principal: prin, interest: intPaid, closing });
            }
          }
        }

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Top Cards Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20 }}>
              
              {/* Sliders Input Panel */}
              <div style={sxCard}>
                <h3 style={{ margin: '0 0 16px 0', fontWeight: 800, fontSize: 17, color: c.gray900 }}>Interactive EMI Calculator</h3>
                
                {/* Product Preset Buttons */}
                <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
                  {[
                    { label: 'Personal Loan', rate: 10.49, amt: 500000, tenure: 36 },
                    { label: 'Home Loan', rate: 8.40, amt: 5000000, tenure: 240 },
                    { label: 'Car Loan', rate: 8.95, amt: 800000, tenure: 60 },
                    { label: 'Education', rate: 9.15, amt: 2000000, tenure: 84 },
                  ].map((preset, pi) => (
                    <button
                      key={pi}
                      onClick={() => {
                        setCalcRate(preset.rate);
                        setCalcAmount(preset.amt);
                        setCalcTenure(preset.tenure);
                      }}
                      style={{
                        padding: '6px 12px',
                        fontSize: 12,
                        fontWeight: 700,
                        background: calcRate === preset.rate ? c.primaryLight : c.gray100,
                        color: calcRate === preset.rate ? c.primary : c.gray700,
                        border: calcRate === preset.rate ? `1px solid ${c.primary}` : 'none',
                        borderRadius: 8,
                        cursor: 'pointer',
                      }}
                    >
                      {preset.label} ({preset.rate}%)
                    </button>
                  ))}
                </div>

                {/* Amount Slider */}
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: c.gray700 }}>Loan Amount</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 13, color: c.gray400 }}>₹</span>
                      <input
                        type="number"
                        value={calcAmount}
                        onChange={e => setCalcAmount(Number(e.target.value))}
                        style={{ width: 140, padding: '4px 8px', borderRadius: 6, border: `1px solid ${c.border}`, fontSize: 14, fontWeight: 800, color: c.primary, textAlign: 'right' }}
                      />
                    </div>
                  </div>
                  <input
                    type="range"
                    min={50000}
                    max={10000000}
                    step={25000}
                    value={calcAmount}
                    onChange={e => setCalcAmount(Number(e.target.value))}
                    style={{ width: '100%', accentColor: c.primary, height: 6, cursor: 'pointer' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: c.gray400, marginTop: 4 }}>
                    <span>₹50,000</span>
                    <span>₹50 Lakhs</span>
                    <span>₹1 Crore</span>
                  </div>
                </div>

                {/* Interest Rate Slider */}
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: c.gray700 }}>Interest Rate (% p.a.)</span>
                    <input
                      type="number"
                      step={0.05}
                      value={calcRate}
                      onChange={e => setCalcRate(Number(e.target.value))}
                      style={{ width: 80, padding: '4px 8px', borderRadius: 6, border: `1px solid ${c.border}`, fontSize: 14, fontWeight: 800, color: c.gray900, textAlign: 'right' }}
                    />
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={20}
                    step={0.1}
                    value={calcRate}
                    onChange={e => setCalcRate(Number(e.target.value))}
                    style={{ width: '100%', accentColor: c.primary, height: 6, cursor: 'pointer' }}
                  />
                </div>

                {/* Tenure Slider */}
                <div style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: c.gray700 }}>Tenure (Months)</span>
                    <span style={{ fontSize: 14, fontWeight: 800, color: c.gray900 }}>
                      {calcTenure} Months ({Math.round((calcTenure / 12) * 10) / 10} Yrs)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={360}
                    step={6}
                    value={calcTenure}
                    onChange={e => setCalcTenure(Number(e.target.value))}
                    style={{ width: '100%', accentColor: c.primary, height: 6, cursor: 'pointer' }}
                  />
                </div>
              </div>

              {/* Summary Results & Split Card */}
              <div style={{ ...sxCard, background: '#f8faff', border: `1.5px solid ${c.primary}33`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: c.gray500, textTransform: 'uppercase', letterSpacing: 0.5 }}>Monthly Installment (EMI)</div>
                  <div style={{ fontSize: 36, fontWeight: 900, color: c.primary, margin: '8px 0 16px 0' }}>
                    ₹{fmt(monthlyEMI)}
                  </div>

                  {/* Ratio bar */}
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>
                      <span style={{ color: c.primary }}>Principal: {principalPct}%</span>
                      <span style={{ color: c.amber }}>Interest: {interestPct}%</span>
                    </div>
                    <div style={{ width: '100%', height: 10, borderRadius: 10, background: c.gray200, display: 'flex', overflow: 'hidden' }}>
                      <div style={{ width: `${principalPct}%`, background: c.primary, height: '100%' }} />
                      <div style={{ width: `${interestPct}%`, background: c.amber, height: '100%' }} />
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ color: c.gray500 }}>Principal Amount</span>
                      <span style={{ fontWeight: 800, color: c.gray900 }}>₹{fmt(calcAmount)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ color: c.gray500 }}>Total Interest Payable</span>
                      <span style={{ fontWeight: 800, color: c.amber }}>₹{fmt(totalInterest)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, borderTop: `1px solid ${c.border}`, paddingTop: 10 }}>
                      <span style={{ fontWeight: 800, color: c.gray900 }}>Total Amount Payable</span>
                      <span style={{ fontWeight: 900, fontSize: 16, color: c.gray900 }}>₹{fmt(totalPayable)}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setApplyAmount(calcAmount);
                    setApplyTenure(calcTenure);
                    setApplyStep(2);
                    setActiveTab('Apply for Loan');
                  }}
                  style={{
                    background: c.primary,
                    color: c.white,
                    border: 'none',
                    borderRadius: 10,
                    padding: '12px',
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer',
                    marginTop: 20,
                    boxShadow: '0 3px 12px rgba(37,99,235,0.3)',
                  }}
                >
                  Apply with these Parameters →
                </button>
              </div>
            </div>

            {/* Amortization Schedule Table */}
            <div style={sxCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div>
                  <h4 style={{ margin: 0, fontWeight: 800, fontSize: 15, color: c.gray900 }}>Amortization Repayment Schedule</h4>
                  <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>Breakdown of principal vs interest across installments</div>
                </div>
                <div style={{ display: 'flex', background: c.gray100, borderRadius: 8, padding: 3 }}>
                  <button
                    onClick={() => setCalcView('yearly')}
                    style={{
                      padding: '5px 12px',
                      fontSize: 12,
                      fontWeight: 700,
                      background: calcView === 'yearly' ? c.white : 'none',
                      color: calcView === 'yearly' ? c.primary : c.gray600,
                      border: 'none',
                      borderRadius: 6,
                      cursor: 'pointer',
                      boxShadow: calcView === 'yearly' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    }}
                  >
                    Yearly View
                  </button>
                  <button
                    onClick={() => setCalcView('monthly')}
                    style={{
                      padding: '5px 12px',
                      fontSize: 12,
                      fontWeight: 700,
                      background: calcView === 'monthly' ? c.white : 'none',
                      color: calcView === 'monthly' ? c.primary : c.gray600,
                      border: 'none',
                      borderRadius: 6,
                      cursor: 'pointer',
                      boxShadow: calcView === 'monthly' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    }}
                  >
                    Monthly View
                  </button>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: c.gray50, borderBottom: `2px solid ${c.border}` }}>
                      <th style={{ padding: '10px 12px', fontWeight: 800, color: c.gray700 }}>{calcView === 'yearly' ? 'Year' : 'Month'}</th>
                      <th style={{ padding: '10px 12px', fontWeight: 800, color: c.gray700 }}>Opening Balance</th>
                      <th style={{ padding: '10px 12px', fontWeight: 800, color: c.gray700 }}>EMI Paid</th>
                      <th style={{ padding: '10px 12px', fontWeight: 800, color: c.primary }}>Principal Component</th>
                      <th style={{ padding: '10px 12px', fontWeight: 800, color: c.amber }}>Interest Component</th>
                      <th style={{ padding: '10px 12px', fontWeight: 800, color: c.gray700 }}>Closing Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(calcView === 'yearly' ? yearlySchedule : schedule.slice(0, 36)).map((row, idx) => (
                      <tr key={idx} style={{ borderBottom: `1px solid ${c.border}`, background: idx % 2 === 0 ? c.white : '#fcfdfe' }}>
                        <td style={{ padding: '10px 12px', fontWeight: 800, color: c.gray900 }}>
                          {calcView === 'yearly' ? `Year ${row.year}` : `Month ${row.month}`}
                        </td>
                        <td style={{ padding: '10px 12px', color: c.gray700 }}>₹{fmt(row.opening)}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 700, color: c.gray900 }}>₹{fmt(row.emi)}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 700, color: c.primary }}>₹{fmt(row.principal)}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 700, color: c.amber }}>₹{fmt(row.interest)}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 800, color: c.gray900 }}>₹{fmt(row.closing)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── TAB 5: PRE-APPROVED OFFERS ──────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Pre-approved Offers' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <h3 style={{ margin: 0, fontWeight: 900, fontSize: 18, color: c.gray900 }}>Pre-Approved Instant Credit Lines</h3>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: c.gray500 }}>Zero document requirements, instant e-Sign sanction, and 60-second direct account transfer.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {preApprovedOffers.map((o, i) => (
              <div key={i} style={{ ...sxCard, background: o.bg, border: `1.5px solid ${o.color}33`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 12, background: `${o.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon d={o.icon} size={22} color={o.color} />
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 800, color: o.color, background: c.white, padding: '3px 10px', borderRadius: 20, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                      {o.tag}
                    </span>
                  </div>

                  <div style={{ fontWeight: 800, fontSize: 16, color: c.gray900, marginBottom: 2 }}>{o.title}</div>
                  <div style={{ fontSize: 12, color: c.gray500, marginBottom: 12 }}>{o.sub}</div>

                  <div style={{ background: c.white, borderRadius: 10, padding: '12px 14px', marginBottom: 14, border: `1px solid ${c.border}` }}>
                    <div style={{ fontSize: 11, color: c.gray400, fontWeight: 600 }}>Pre-Approved Limit</div>
                    <div style={{ fontSize: 24, fontWeight: 900, color: c.gray900 }}>₹{fmt(o.amount)}</div>
                    <div style={{ fontSize: 11, color: c.green, fontWeight: 700, marginTop: 2 }}>{o.rate}% p.a. • Up to {o.tenure} Months</div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
                    {o.features.map((feat, fi) => (
                      <div key={fi} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: c.gray600 }}>
                        <span style={{ color: c.green, fontWeight: 800 }}>✓</span> {feat}
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => setDisburseModalOffer(o)}
                  style={{
                    width: '100%',
                    background: o.color,
                    color: c.white,
                    border: 'none',
                    borderRadius: 10,
                    padding: '11px',
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer',
                    boxShadow: `0 4px 12px ${o.color}44`,
                  }}
                >
                  ⚡ Claim & Disburse in 60s
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── MODAL: PAY EMI NOW ──────────────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {payModalLoan && (
        <EMIPayModal
          loan={payModalLoan}
          accounts={accounts}
          onClose={() => setPayModalLoan(null)}
          onSuccess={(receipt) => {
            setPayModalLoan(null);
            setReceiptData(receipt);
            loadData();
          }}
        />
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── MODAL: INSTANT DISBURSAL (PRE-APPROVED) ─────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {disburseModalOffer && (
        <InstantDisburseModal
          offer={disburseModalOffer}
          accounts={accounts}
          onClose={() => setDisburseModalOffer(null)}
          onSuccess={(res) => {
            setDisburseModalOffer(null);
            loadData();
            setActiveTab('Overview');
            alert(`🎉 Congratulations! ₹${fmt(res.amount)} has been disbursed directly to account ${res.account_number}!`);
          }}
        />
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── MODAL: REPAYMENT SCHEDULE ───────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {scheduleModalLoan && (
        <RepaymentScheduleModal
          loan={scheduleModalLoan}
          onClose={() => setScheduleModalLoan(null)}
        />
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── MODAL: LOAN STATEMENT ───────────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {statementModalLoan && (
        <LoanStatementModal
          loan={statementModalLoan}
          user={user}
          onClose={() => setStatementModalLoan(null)}
        />
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── MODAL: UPLOAD ADDITIONAL DOCUMENTS ──────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {uploadDocsApp && (
        <UploadDocsModal
          app={uploadDocsApp}
          onClose={() => setUploadDocsApp(null)}
          onSuccess={() => {
            setUploadDocsApp(null);
            alert('Documents uploaded successfully! Underwriting review has been expedited.');
          }}
        />
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── MODAL: RECEIPT MODAL ────────────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {receiptData && (
        <ReceiptModal
          receipt={receiptData}
          onClose={() => setReceiptData(null)}
        />
      )}
    </div>
  );
}

// ─── EMI PAY MODAL ────────────────────────────────────────────────────────────
function EMIPayModal({ loan, accounts, onClose, onSuccess }) {
  const defaultAcc = accounts[0] || {};
  const [selectedAccId, setSelectedAccId] = useState(defaultAcc.id || '');
  const [mpin, setMpin]                   = useState('');
  const [submitting, setSubmitting]       = useState(false);
  const [error, setError]                 = useState('');

  const lEMI = Number(loan.emi) || 18450;
  const selectedAcc = accounts.find(a => a.id === selectedAccId) || defaultAcc;
  const balance = Number(selectedAcc.balance) || 0;
  const isInsufficient = balance < lEMI;

  const handlePay = async () => {
    if (!selectedAccId) {
      setError('Please select a debit account');
      return;
    }
    if (isInsufficient) {
      setError('Insufficient balance in selected account');
      return;
    }
    if (mpin.length !== 4) {
      setError('Please enter your 4-digit security MPIN');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await api.payLoanEMI({
        loan_id: loan.id,
        account_id: selectedAccId,
        amount: lEMI,
      });
      onSuccess({
        title: 'Loan EMI Repayment Successful',
        utr: res.utr,
        amount: lEMI,
        loan_id: loan.id,
        loan_type: (loan.product_type || 'Loan').replace(/_/g, ' '),
        account_number: res.account_number || selectedAcc.account_number,
        timestamp: res.paid_at || new Date().toISOString(),
        bbps_biller: 'NBA BANK RETAIL ASSET LENDING',
      });
    } catch (err) {
      setError(err.message || 'Payment failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 20, padding: 28, width: '100%', maxWidth: 460, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div style={{ background: c.primaryLight, borderRadius: 12, padding: 10 }}>
            <Icon d={IC.zap} size={22} color={c.primary} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontWeight: 800, fontSize: 18, color: c.gray900 }}>Pay Loan EMI</h3>
            <p style={{ margin: 0, fontSize: 12, color: c.gray400 }}>Direct settlement via linked bank account</p>
          </div>
        </div>

        {error && <div style={{ marginBottom: 14 }}><ErrorBox msg={error} /></div>}

        {/* Loan Details Banner */}
        <div style={{ background: c.gray50, borderRadius: 12, padding: '14px 16px', marginBottom: 18, border: `1px solid ${c.border}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: c.gray900, textTransform: 'capitalize' }}>
              {(loan.product_type || 'Personal Loan').replace(/_/g, ' ')}
            </span>
            <span style={{ fontSize: 11, fontFamily: 'monospace', fontWeight: 700, color: c.gray600 }}>
              {loan.account_no || 'LN-001'}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8 }}>
            <span style={{ fontSize: 12, color: c.gray500 }}>EMI Amount Due</span>
            <span style={{ fontSize: 22, fontWeight: 900, color: c.primary }}>₹{fmt(lEMI)}</span>
          </div>
        </div>

        {/* Account Selection */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>
            Debit From Account
          </label>
          <select
            value={selectedAccId}
            onChange={e => setSelectedAccId(e.target.value)}
            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 700, outline: 'none' }}
          >
            {accounts.map(acc => (
              <option key={acc.id} value={acc.id}>
                {acc.account_type} (••• {acc.account_number.slice(-4)}) — Bal: ₹{fmt(acc.balance)}
              </option>
            ))}
          </select>
          {isInsufficient && (
            <div style={{ fontSize: 11, color: c.red, fontWeight: 700, marginTop: 4 }}>
              ⚠️ Insufficient balance in this account. Please select another account or add funds.
            </div>
          )}
        </div>

        {/* MPIN Input */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>
            Enter 4-Digit Security MPIN
          </label>
          <input
            type="password"
            maxLength={4}
            value={mpin}
            onChange={e => setMpin(e.target.value.replace(/\D/g, ''))}
            placeholder="••••"
            style={{ width: '100%', padding: '10px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 20, letterSpacing: 8, textAlign: 'center', outline: 'none' }}
          />
        </div>

        <button
          onClick={handlePay}
          disabled={submitting || isInsufficient}
          style={{
            width: '100%',
            background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
            color: c.white,
            border: 'none',
            borderRadius: 12,
            padding: '13px',
            fontWeight: 800,
            fontSize: 14,
            cursor: 'pointer',
            opacity: submitting || isInsufficient ? 0.6 : 1,
            boxShadow: '0 4px 14px rgba(37,99,235,0.3)',
          }}
        >
          {submitting ? 'Processing EMI Payment…' : `Pay ₹${fmt(lEMI)} Now`}
        </button>
      </div>
    </div>
  );
}

// ─── INSTANT DISBURSE MODAL (PRE-APPROVED) ──────────────────────────────────
function InstantDisburseModal({ offer, accounts, onClose, onSuccess }) {
  const defaultAcc = accounts[0] || {};
  const [accId, setAccId]           = useState(defaultAcc.id || '');
  const [tenure, setTenure]         = useState(offer.tenure || 36);
  const [mpin, setMpin]             = useState('');
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');

  const monthlyEMI = Math.round(((offer.amount * (offer.rate / 12 / 100)) * Math.pow(1 + offer.rate / 12 / 100, tenure)) / (Math.pow(1 + offer.rate / 12 / 100, tenure) - 1));

  const handleDisburse = async () => {
    if (!accId) { setError('Select target account'); return; }
    if (mpin.length !== 4) { setError('Please enter 4-digit MPIN'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await api.disburseLoan({
        product_type: offer.product_type || 'PERSONAL_LOAN',
        amount: offer.amount,
        tenure,
        interest_rate: offer.rate,
        account_id: accId,
      });
      onSuccess(res);
    } catch (err) {
      setError(err.message || 'Disbursal failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 20, padding: 28, width: '100%', maxWidth: 460, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{ background: '#fdf4ff', borderRadius: 12, padding: 10 }}>
            <Icon d={IC.gift} size={22} color={c.purple} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontWeight: 800, fontSize: 18, color: c.gray900 }}>Claim Pre-Approved Credit</h3>
            <p style={{ margin: 0, fontSize: 12, color: c.gray500 }}>Immediate direct-to-account transfer</p>
          </div>
        </div>

        {error && <div style={{ marginBottom: 14 }}><ErrorBox msg={error} /></div>}

        <div style={{ background: '#fcfdfe', border: `1.5px solid ${c.primary}33`, borderRadius: 12, padding: '16px', marginBottom: 16 }}>
          <div style={{ fontSize: 11, color: c.gray500, fontWeight: 700 }}>PRE-APPROVED SANCTION AMOUNT</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: c.primary, margin: '4px 0' }}>₹{fmt(offer.amount)}</div>
          <div style={{ fontSize: 12, color: c.green, fontWeight: 700 }}>
            Rate: {offer.rate}% p.a. • Monthly EMI: ₹{fmt(monthlyEMI)}
          </div>
        </div>

        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Credit To Account</label>
          <select
            value={accId}
            onChange={e => setAccId(e.target.value)}
            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 700, outline: 'none' }}
          >
            {accounts.map(acc => (
              <option key={acc.id} value={acc.id}>
                {acc.account_type} ({acc.account_number}) — Current Bal: ₹{fmt(acc.balance)}
              </option>
            ))}
          </select>
        </div>

        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Select Preferred Tenure</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {[12, 24, 36, 48, 60].map(t => (
              <button
                key={t}
                onClick={() => setTenure(t)}
                style={{
                  flex: 1,
                  padding: '7px 0',
                  fontSize: 12,
                  fontWeight: 700,
                  background: tenure === t ? c.primary : c.gray100,
                  color: tenure === t ? c.white : c.gray700,
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                {t}m
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Enter 4-Digit Security MPIN to Authorize</label>
          <input
            type="password"
            maxLength={4}
            value={mpin}
            onChange={e => setMpin(e.target.value.replace(/\D/g, ''))}
            placeholder="••••"
            style={{ width: '100%', padding: '10px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 20, letterSpacing: 8, textAlign: 'center', outline: 'none' }}
          />
        </div>

        <button
          onClick={handleDisburse}
          disabled={loading}
          style={{
            width: '100%',
            background: `linear-gradient(135deg, ${c.green}, ${c.greenDark})`,
            color: c.white,
            border: 'none',
            borderRadius: 12,
            padding: '13px',
            fontWeight: 800,
            fontSize: 14,
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(16,185,129,0.3)',
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? 'Disbursing Funds Now…' : `⚡ Disburse ₹${fmt(offer.amount)} to My Account`}
        </button>
      </div>
    </div>
  );
}

// ─── REPAYMENT SCHEDULE MODAL ─────────────────────────────────────────────────
function RepaymentScheduleModal({ loan, onClose }) {
  const amt = Number(loan.amount) || 500000;
  const rate = Number(loan.interest_rate) || 10.49;
  const tenure = Number(loan.tenure) || 36;
  const monthlyRate = (rate / 12) / 100;
  const emi = Number(loan.emi) || Math.round((amt * monthlyRate * Math.pow(1 + monthlyRate, tenure)) / (Math.pow(1 + monthlyRate, tenure) - 1));

  let bal = amt;
  const rows = [];
  for (let m = 1; m <= tenure; m++) {
    const interest = Math.round(bal * monthlyRate);
    const principal = Math.min(bal, emi - interest);
    bal = Math.max(0, bal - principal);
    rows.push({ month: m, opening: Math.round(bal + principal), emi, principal, interest, closing: Math.round(bal) });
    if (bal <= 0) break;
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 20, padding: 28, width: '100%', maxWidth: 680, maxHeight: '85vh', display: 'flex', flexDirection: 'column', boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <div style={{ marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontWeight: 800, fontSize: 18, color: c.gray900 }}>Loan Repayment Schedule</h3>
          <p style={{ margin: '2px 0 0', fontSize: 12, color: c.gray500 }}>
            A/C: {loan.account_no || 'LN-001'} • Principal: ₹{fmt(amt)} @ {rate}% p.a. • EMI: ₹{fmt(emi)}
          </p>
        </div>

        <div style={{ overflowY: 'auto', flex: 1, border: `1px solid ${c.border}`, borderRadius: 10 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, textAlign: 'left' }}>
            <thead style={{ position: 'sticky', top: 0, background: c.gray50, zIndex: 2 }}>
              <tr style={{ borderBottom: `2px solid ${c.border}` }}>
                <th style={{ padding: '8px 12px', fontWeight: 800 }}>#</th>
                <th style={{ padding: '8px 12px', fontWeight: 800 }}>Opening</th>
                <th style={{ padding: '8px 12px', fontWeight: 800 }}>EMI</th>
                <th style={{ padding: '8px 12px', fontWeight: 800, color: c.primary }}>Principal</th>
                <th style={{ padding: '8px 12px', fontWeight: 800, color: c.amber }}>Interest</th>
                <th style={{ padding: '8px 12px', fontWeight: 800 }}>Closing</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.month} style={{ borderBottom: `1px solid ${c.border}` }}>
                  <td style={{ padding: '8px 12px', fontWeight: 700 }}>M{r.month}</td>
                  <td style={{ padding: '8px 12px' }}>₹{fmt(r.opening)}</td>
                  <td style={{ padding: '8px 12px', fontWeight: 700 }}>₹{fmt(r.emi)}</td>
                  <td style={{ padding: '8px 12px', color: c.primary, fontWeight: 700 }}>₹{fmt(r.principal)}</td>
                  <td style={{ padding: '8px 12px', color: c.amber, fontWeight: 700 }}>₹{fmt(r.interest)}</td>
                  <td style={{ padding: '8px 12px', fontWeight: 800 }}>₹{fmt(r.closing)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
          <button onClick={() => window.print()} style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 8, padding: '9px 18px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            🖨️ Print Schedule
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── LOAN STATEMENT MODAL ─────────────────────────────────────────────────────
function LoanStatementModal({ loan, user, onClose }) {
  const amt = Number(loan.amount) || 500000;
  const rate = Number(loan.interest_rate) || 10.49;
  const tenure = Number(loan.tenure) || 36;
  const emi = Number(loan.emi) || 18450;
  const paid = loan.emis_paid || 4;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 20, padding: 32, width: '100%', maxWidth: 640, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        {/* Printable Statement Header */}
        <div style={{ borderBottom: `2px solid ${c.border}`, paddingBottom: 16, marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 900, fontSize: 20, color: c.primary }}>NBA ENGINE BANK</div>
              <div style={{ fontSize: 11, color: c.gray500 }}>Retail Asset & Lending Division • Mumbai HQ</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 800, fontSize: 13, color: c.gray900 }}>OFFICIAL LOAN STATEMENT</div>
              <div style={{ fontSize: 11, color: c.gray500 }}>Date: {new Date().toLocaleDateString('en-IN')}</div>
            </div>
          </div>
        </div>

        {/* Borrower & Loan Overview */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 16, background: c.gray50, borderRadius: 12, padding: 16, marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 11, color: c.gray400, fontWeight: 700 }}>BORROWER DETAILS</div>
            <div style={{ fontSize: 14, fontWeight: 800, color: c.gray900, marginTop: 2 }}>{user?.full_name || 'Valued Customer'}</div>
            <div style={{ fontSize: 12, color: c.gray600 }}>Phone: {user?.phone || '+91 98765 43210'}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: c.gray400, fontWeight: 700 }}>LOAN ACCOUNT</div>
            <div style={{ fontSize: 14, fontWeight: 800, fontFamily: 'monospace', color: c.gray900, marginTop: 2 }}>{loan.account_no || 'LN-001'}</div>
            <div style={{ fontSize: 12, color: c.gray600 }}>Type: {(loan.product_type || 'Personal Loan').replace(/_/g, ' ')}</div>
          </div>
        </div>

        {/* Summary Table */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, marginBottom: 24, textAlign: 'center' }}>
          <div style={{ border: `1px solid ${c.border}`, borderRadius: 8, padding: 10 }}>
            <div style={{ fontSize: 10, color: c.gray400 }}>Sanctioned</div>
            <div style={{ fontSize: 14, fontWeight: 800 }}>₹{fmt(amt)}</div>
          </div>
          <div style={{ border: `1px solid ${c.border}`, borderRadius: 8, padding: 10 }}>
            <div style={{ fontSize: 10, color: c.gray400 }}>Interest Rate</div>
            <div style={{ fontSize: 14, fontWeight: 800 }}>{rate}% p.a.</div>
          </div>
          <div style={{ border: `1px solid ${c.border}`, borderRadius: 8, padding: 10 }}>
            <div style={{ fontSize: 10, color: c.gray400 }}>Monthly EMI</div>
            <div style={{ fontSize: 14, fontWeight: 800, color: c.primary }}>₹{fmt(emi)}</div>
          </div>
          <div style={{ border: `1px solid ${c.border}`, borderRadius: 8, padding: 10 }}>
            <div style={{ fontSize: 10, color: c.gray400 }}>Tenure</div>
            <div style={{ fontSize: 14, fontWeight: 800 }}>{tenure} Mos</div>
          </div>
        </div>

        {/* Transaction / Repayment History */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontWeight: 800, fontSize: 13, color: c.gray800, marginBottom: 8 }}>Recent EMI Repayment Logs</div>
          <div style={{ border: `1px solid ${c.border}`, borderRadius: 8, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: c.gray50, borderBottom: `1px solid ${c.border}`, textAlign: 'left' }}>
                  <th style={{ padding: '8px 12px' }}>Installment</th>
                  <th style={{ padding: '8px 12px' }}>Payment Mode</th>
                  <th style={{ padding: '8px 12px' }}>Amount Paid</th>
                  <th style={{ padding: '8px 12px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4].map(idx => (
                  <tr key={idx} style={{ borderBottom: `1px solid ${c.border}` }}>
                    <td style={{ padding: '8px 12px' }}>EMI #{idx}</td>
                    <td style={{ padding: '8px 12px', color: c.gray600 }}>NACH Auto-Debit</td>
                    <td style={{ padding: '8px 12px', fontWeight: 700, color: c.green }}>₹{fmt(emi)}</td>
                    <td style={{ padding: '8px 12px' }}><Badge color={c.green}>SETTLED</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 10, color: c.gray400 }}>This is a computer-generated document requiring no physical signature.</div>
          <button onClick={() => window.print()} style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 8, padding: '9px 18px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            Download Official PDF
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── UPLOAD DOCS MODAL ────────────────────────────────────────────────────────
function UploadDocsModal({ app, onClose, onSuccess }) {
  const [docType, setDocType] = useState('Salary Slips (Last 3 Months)');
  const [fileSelected, setFileSelected] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleUpload = () => {
    setUploading(true);
    setTimeout(() => {
      setUploading(false);
      onSuccess();
    }, 1200);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 20, padding: 28, width: '100%', maxWidth: 440, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <h3 style={{ margin: '0 0 6px 0', fontWeight: 800, fontSize: 18, color: c.gray900 }}>Upload Additional Documents</h3>
        <p style={{ margin: '0 0 16px 0', fontSize: 12, color: c.gray500 }}>
          Expedite underwriting for Ref: <strong>APP-LN-{(app.id || '001').slice(0, 5).toUpperCase()}</strong>
        </p>

        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Document Type</label>
          <select
            value={docType}
            onChange={e => setDocType(e.target.value)}
            style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 600, outline: 'none' }}
          >
            <option>Salary Slips (Last 3 Months)</option>
            <option>Bank Statement (Last 6 Months PDF)</option>
            <option>Form 16 / ITR Acknowledgment</option>
            <option>Address Proof (Electricity / Aadhaar)</option>
          </select>
        </div>

        <div
          onClick={() => setFileSelected(true)}
          style={{
            border: `2px dashed ${fileSelected ? c.green : c.border}`,
            borderRadius: 12,
            padding: 24,
            textAlign: 'center',
            background: fileSelected ? c.greenLight : c.gray50,
            cursor: 'pointer',
            marginBottom: 20,
          }}
        >
          <div style={{ fontSize: 28, marginBottom: 6 }}>{fileSelected ? '✅' : '📁'}</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: c.gray800 }}>
            {fileSelected ? 'document_verified_final.pdf attached' : 'Click to browse or drop PDF here'}
          </div>
          <div style={{ fontSize: 11, color: c.gray400, marginTop: 2 }}>Max file size: 10MB (PDF, PNG, JPG)</div>
        </div>

        <button
          onClick={handleUpload}
          disabled={!fileSelected || uploading}
          style={{
            width: '100%',
            background: c.primary,
            color: c.white,
            border: 'none',
            borderRadius: 10,
            padding: '12px',
            fontWeight: 800,
            fontSize: 13,
            cursor: 'pointer',
            opacity: !fileSelected || uploading ? 0.6 : 1,
          }}
        >
          {uploading ? 'Uploading to Secure Vault…' : 'Submit Document'}
        </button>
      </div>
    </div>
  );
}

// ─── RECEIPT MODAL ────────────────────────────────────────────────────────────
function ReceiptModal({ receipt, onClose }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 32, width: '100%', maxWidth: 440, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', background: c.greenLight, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px auto' }}>
            <Icon d={IC.check} size={30} color={c.green} />
          </div>
          <h3 style={{ margin: '0 0 4px 0', fontWeight: 900, fontSize: 20, color: c.gray900 }}>{receipt.title}</h3>
          <div style={{ fontSize: 12, color: c.green, fontWeight: 700 }}>BBPS TRANSACTION CONFIRMED</div>
        </div>

        <div style={{ background: '#f8faff', borderRadius: 12, padding: '16px 20px', marginBottom: 20, border: `1px solid ${c.border}` }}>
          <div style={{ textAlign: 'center', paddingBottom: 12, borderBottom: `1px dashed ${c.border}`, marginBottom: 12 }}>
            <div style={{ fontSize: 11, color: c.gray500, fontWeight: 600 }}>AMOUNT PAID</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: c.primary, marginTop: 2 }}>₹{fmt(receipt.amount)}</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: c.gray500 }}>Transaction Ref / UTR</span>
              <span style={{ fontWeight: 800, fontFamily: 'monospace', color: c.gray900 }}>{receipt.utr}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: c.gray500 }}>Loan Type</span>
              <span style={{ fontWeight: 700, color: c.gray900 }}>{receipt.loan_type}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: c.gray500 }}>Debited Account</span>
              <span style={{ fontWeight: 700, color: c.gray900 }}>{receipt.account_number}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: c.gray500 }}>Date & Time</span>
              <span style={{ fontWeight: 600, color: c.gray700 }}>{new Date(receipt.timestamp).toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: c.gray500 }}>Biller Organization</span>
              <span style={{ fontWeight: 700, color: c.gray900 }}>{receipt.bbps_biller}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => window.print()} style={{ flex: 1, background: c.gray100, color: c.gray800, border: 'none', borderRadius: 10, padding: '12px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            🖨️ Print Receipt
          </button>
          <button onClick={onClose} style={{ flex: 1, background: c.primary, color: c.white, border: 'none', borderRadius: 10, padding: '12px', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}


// ─── CARDS SECTION ───────────────────────────────────────────────────────────
function CardsSection({ user, setActive }) {
  const [cards, setCards]             = useState([]);
  const [accounts, setAccounts]       = useState([]);
  const [txData, setTxData]           = useState([]);
  const [loading, setLoading]         = useState(true);
  const [activeTab, setActiveTab]     = useState('Overview');
  const [activeCardIdx, setActiveCardIdx] = useState(0);

  // Modals
  const [billPayModalCard, setBillPayModalCard]   = useState(null);
  const [revealModalCard, setRevealModalCard]     = useState(null);
  const [revealedCardId, setRevealedCardId]       = useState(null);
  const [pinModalCard, setPinModalCard]           = useState(null);
  const [applyModalOpen, setApplyModalOpen]       = useState(false);
  const [receiptData, setReceiptData]             = useState(null);
  const [voucherModalData, setVoucherModalData]   = useState(null);
  const [cardFlipped, setCardFlipped]             = useState(false);

  // Log real-time NBA Card Limit inspection
  useEffect(() => {
    if (activeTab === 'Limits & Security') {
      api.logEvent('CREDIT_CARD_LIMIT_VIEWED', { section: 'Cards' });
    }
  }, [activeTab]);

  // Controls State per card
  const [cardControls, setCardControls] = useState({
    online: true,
    contactless: true,
    international: false,
    atm: true,
    ecommerce_limit: 50000,
    atm_limit: 25000,
    contactless_limit: 5000,
  });

  // Reward Points State
  const [rewardPoints, setRewardPoints] = useState(12450);

  // Selected Statement Period
  const [statementMonth, setStatementMonth] = useState('September 2026');

  // Load Cards, Accounts, and Transactions
  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.getCards().catch(() => ({ cards: [] })),
      api.getAccounts().catch(() => ({ accounts: [] })),
      api.getTransactions(10).catch(() => ({ transactions: [] })),
    ]).then(([cdRes, aRes, txRes]) => {
      setCards(cdRes.cards || []);
      setAccounts(aRes.accounts || []);
      setTxData(txRes.transactions || []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const currentCard = cards[activeCardIdx] || cards[0] || {
    id: 'C1',
    card_type: 'CREDIT',
    variant: 'Sapphire Metal Credit',
    network: 'MASTERCARD',
    masked_number: '5241 •••• •••• 8834',
    expiry: '12/28',
    holder: user?.name?.toUpperCase() || 'ALICE SMITH',
    limit: 300000,
    available_limit: 264000,
    outstanding: 36000,
    min_due: 1800,
    due_date: '18 Oct 2026',
    status: 'ACTIVE',
  };

  // Card themes / gradients
  const getCardTheme = (card) => {
    if (card.card_type === 'CREDIT') {
      if ((card.variant || '').includes('RuPay')) {
        return {
          grad: 'linear-gradient(135deg, #2e1065 0%, #4c1d95 60%, #581c87 100%)',
          accent: '#c084fc',
          badge: 'RUPAY CREDIT',
        };
      }
      return {
        grad: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #090d16 100%)',
        accent: '#94a3b8',
        badge: 'SAPPHIRE METAL',
      };
    }
    return {
      grad: 'linear-gradient(135deg, #064e3b 0%, #047857 50%, #065f46 100%)',
      accent: '#6ee7b7',
      badge: 'PLATINUM DEBIT',
    };
  };

  const totalCreditLimit = cards.reduce((s, c) => s + (c.card_type === 'CREDIT' ? Number(c.limit || 0) : 0), 0);
  const totalOutstanding = cards.reduce((s, c) => s + (c.card_type === 'CREDIT' ? Number(c.outstanding || 0) : 0), 0);
  const totalAvailable = totalCreditLimit - totalOutstanding;

  // Handle Card Status toggle (Freeze / Unfreeze)
  const handleToggleFreeze = async (card) => {
    const newStatus = card.status === 'FROZEN' ? 'ACTIVE' : 'FROZEN';
    try {
      await api.updateCardStatus(card.id, newStatus);
      setCards(prev => prev.map(c => c.id === card.id ? { ...c, status: newStatus } : c));
    } catch (err) {
      alert(err.message || 'Failed to update card status');
    }
  };

  // Redeem Voucher
  const handleRedeemPoints = (cost, voucherName, code) => {
    if (rewardPoints < cost) {
      alert(`Insufficient points! You need ${cost} points to redeem this voucher.`);
      return;
    }
    setRewardPoints(prev => prev - cost);
    setVoucherModalData({
      name: voucherName,
      code,
      cost,
      expiry: '31 Dec 2026',
    });
  };

  const tabs = [
    { id: 'Overview', label: 'Overview' },
    { id: 'My Cards', label: 'My Cards', count: cards.length },
    { id: 'Card Controls', label: 'Card Controls' },
    { id: 'Statements', label: 'Statements' },
    { id: 'Rewards', label: 'Rewards & Points' },
    { id: 'Offers', label: 'Offers & Discounts' },
  ];

  if (loading) return <Spinner />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontWeight: 900, fontSize: 22, color: c.gray900, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span>Cards Management</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: c.green, background: c.greenLight, padding: '3px 10px', borderRadius: 20 }}>
              🛡️ Zero Liability Protected
            </span>
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: c.gray500 }}>
            Manage physical and virtual cards, granular channel controls, and instant bill settlement
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {currentCard.card_type === 'CREDIT' && (
            <button
              onClick={() => setBillPayModalCard(currentCard)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', background: c.green, border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, color: c.white, cursor: 'pointer', boxShadow: '0 2px 8px rgba(5,150,105,0.3)' }}
            >
              <Icon d={IC.zap} size={15} color={c.white} /> Pay Card Bill
            </button>
          )}
          <button
            onClick={() => setApplyModalOpen(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: c.primary, border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, color: c.white, cursor: 'pointer', boxShadow: '0 3px 10px rgba(37,99,235,0.25)' }}
          >
            <Icon d={IC.plus} size={15} color={c.white} /> Apply / Add Card
          </button>
        </div>
      </div>

      {/* ── Tabs Navigation ── */}
      <div style={{ display: 'flex', gap: 6, borderBottom: `2px solid ${c.border}`, marginBottom: 22, overflowX: 'auto' }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '11px 18px',
              fontSize: 13,
              fontWeight: 700,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: activeTab === tab.id ? c.primary : c.gray600,
              borderBottom: activeTab === tab.id ? `2.5px solid ${c.primary}` : '2.5px solid transparent',
              marginBottom: -2,
              transition: 'all 0.15s',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span style={{
                fontSize: 11,
                fontWeight: 800,
                background: activeTab === tab.id ? c.primaryLight : c.gray100,
                color: activeTab === tab.id ? c.primary : c.gray600,
                padding: '1px 8px',
                borderRadius: 10,
              }}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── TAB 1: OVERVIEW ─────────────────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 310px', gap: 20, alignItems: 'start' }}>
          {/* Left Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            
            {/* ── Card Face Showcase & Selector ── */}
            <div style={sxCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontWeight: 800, fontSize: 16, color: c.gray900 }}>Select Active Card</h3>
                  <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>Click a card to switch views and controls</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    onClick={() => handleToggleFreeze(currentCard)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      background: currentCard.status === 'FROZEN' ? '#dbeafe' : c.gray100,
                      color: currentCard.status === 'FROZEN' ? c.primary : c.gray700,
                      border: 'none',
                      borderRadius: 8,
                      padding: '7px 12px',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {currentCard.status === 'FROZEN' ? '❄️ Unfreeze Card' : '❄️ Freeze Card'}
                  </button>
                  <button
                    onClick={() => setPinModalCard(currentCard)}
                    style={{ background: c.gray100, color: c.gray700, border: 'none', borderRadius: 8, padding: '7px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                  >
                    🔑 Set PIN
                  </button>
                </div>
              </div>

              {/* Cards Grid / Switcher */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 18 }}>
                {cards.map((card, idx) => {
                  const isSelected = idx === activeCardIdx;
                  const theme = getCardTheme(card);
                  const isRevealed = revealedCardId === card.id;

                  return (
                    <div
                      key={card.id || idx}
                      onClick={() => { setActiveCardIdx(idx); setCardFlipped(false); }}
                      style={{
                        background: theme.grad,
                        borderRadius: 18,
                        padding: '20px 22px',
                        color: c.white,
                        boxShadow: isSelected ? '0 12px 30px rgba(0,0,0,0.3)' : '0 4px 14px rgba(0,0,0,0.1)',
                        border: isSelected ? `2px solid ${c.primary}` : '2px solid transparent',
                        transform: isSelected ? 'translateY(-2px)' : 'none',
                        cursor: 'pointer',
                        position: 'relative',
                        overflow: 'hidden',
                        minHeight: 175,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {/* Background watermark */}
                      <div style={{ position: 'absolute', top: -30, right: -30, width: 140, height: 140, borderRadius: '50%', background: 'rgba(255,255,255,0.06)', pointerEvents: 'none' }} />

                      {/* Card Top */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: 0.5 }}>{card.variant || (card.card_type === 'CREDIT' ? 'Sapphire Credit' : 'Platinum Debit')}</div>
                          <span style={{ fontSize: 9, fontWeight: 800, color: theme.accent, background: 'rgba(255,255,255,0.15)', padding: '2px 8px', borderRadius: 10, marginTop: 4, display: 'inline-block' }}>
                            {theme.badge}
                          </span>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{
                            fontSize: 10,
                            fontWeight: 800,
                            color: card.status === 'FROZEN' ? '#93c5fd' : card.status === 'BLOCKED' ? '#fca5a5' : '#86efac',
                            background: 'rgba(0,0,0,0.35)',
                            padding: '2px 8px',
                            borderRadius: 10,
                          }}>
                            ● {card.status || 'ACTIVE'}
                          </span>
                        </div>
                      </div>

                      {/* Card Middle: Chip & Number */}
                      <div style={{ margin: '14px 0 10px 0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                          {/* Gold EMV Chip */}
                          <div style={{ width: 34, height: 26, borderRadius: 5, background: 'linear-gradient(135deg, #fef08a 0%, #ca8a04 100%)', border: '1px solid #a16207' }} />
                          {/* Contactless Wave */}
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2.5">
                            <path d="M8.5 16.5a5 5 0 010-7" /><path d="M12 19a9 9 0 010-14" /><path d="M15.5 21.5a13 13 0 010-21" />
                          </svg>
                        </div>
                        <div style={{ fontFamily: 'monospace', fontSize: 15, fontWeight: 800, letterSpacing: 3, opacity: 0.95 }}>
                          {isRevealed ? '5241 8920 4812 8834' : card.masked_number || '•••• •••• •••• 1234'}
                        </div>
                      </div>

                      {/* Card Bottom: Holder, Expiry, CVV & Network */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                        <div>
                          <div style={{ fontSize: 8, opacity: 0.6, textTransform: 'uppercase', letterSpacing: 0.8 }}>CARD HOLDER</div>
                          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 0.5 }}>{card.holder || user?.name?.toUpperCase() || 'ALICE SMITH'}</div>
                        </div>
                        <div style={{ display: 'flex', gap: 14 }}>
                          <div>
                            <div style={{ fontSize: 8, opacity: 0.6, textTransform: 'uppercase', letterSpacing: 0.8 }}>EXPIRES</div>
                            <div style={{ fontSize: 11, fontWeight: 800 }}>{card.expiry || '12/28'}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: 8, opacity: 0.6, textTransform: 'uppercase', letterSpacing: 0.8 }}>CVV</div>
                            <div style={{ fontSize: 11, fontWeight: 800 }}>{isRevealed ? '834' : '•••'}</div>
                          </div>
                        </div>
                        <div style={{ fontWeight: 900, fontSize: 16, fontStyle: 'italic', letterSpacing: -0.5 }}>
                          {card.network || (card.card_type === 'CREDIT' ? 'Mastercard' : 'VISA')}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Reveal Card Details Banner */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: c.gray50, borderRadius: 12, padding: '12px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Icon d={IC.eye} size={18} color={c.primary} />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: c.gray900 }}>
                      {revealedCardId === currentCard.id ? 'Virtual Card Details Visible (Full 16-digits & CVV revealed)' : 'Reveal Full 16-Digit Number & CVV'}
                    </div>
                    <div style={{ fontSize: 11, color: c.gray500 }}>Protected by 2-factor MPIN authorization</div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (revealedCardId === currentCard.id) {
                      setRevealedCardId(null);
                    } else {
                      setRevealModalCard(currentCard);
                    }
                  }}
                  style={{ background: c.white, border: `1.5px solid ${c.border}`, borderRadius: 8, padding: '7px 14px', fontSize: 12, fontWeight: 700, color: c.primary, cursor: 'pointer' }}
                >
                  {revealedCardId === currentCard.id ? 'Hide Details 🙈' : 'Reveal Details 👁️'}
                </button>
              </div>
            </div>

            {/* ── 4 Key Metric Cards ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
              {[
                { icon: IC.cards, iconBg: '#eff6ff', iconColor: c.primary, label: 'Credit Limit', val: `₹${fmt(currentCard.limit || 0)}` },
                { icon: IC.trending, iconBg: '#fef2f2', iconColor: c.red, label: 'Current Outstanding', val: `₹${fmt(currentCard.outstanding || 0)}` },
                { icon: IC.shield, iconBg: '#f0fdf4', iconColor: c.green, label: 'Available Limit', val: `₹${fmt(currentCard.available_limit || currentCard.limit || 0)}` },
                { icon: IC.bell, iconBg: '#fffbeb', iconColor: c.amber, label: 'Due Date', val: currentCard.due_date || 'N/A' },
              ].map((s, i) => (
                <div key={i} style={{ ...sxCard, padding: '14px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: s.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon d={s.icon} size={17} color={s.iconColor} />
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: c.gray500, fontWeight: 600, marginBottom: 2 }}>{s.label}</div>
                      <div style={{ fontSize: 15, fontWeight: 900, color: c.gray900 }}>{s.val}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* ── Credit Card Outstanding Bill Pay Banner ── */}
            {currentCard.card_type === 'CREDIT' && (
              <div style={{ ...sxCard, background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)', color: c.white, border: 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 10, fontWeight: 800, background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: 10 }}>
                        BILL STATEMENT DUE
                      </span>
                      <span style={{ fontSize: 12, color: '#c7d2fe' }}>Due on {currentCard.due_date}</span>
                    </div>
                    <div style={{ fontSize: 26, fontWeight: 900, color: c.white }}>
                      ₹{fmt(currentCard.outstanding || 14250)}
                    </div>
                    <div style={{ fontSize: 12, color: '#a5b4fc', marginTop: 2 }}>
                      Minimum Due: <strong>₹{fmt(currentCard.min_due || 750)}</strong> • Zero interest if paid before due date
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      onClick={() => setBillPayModalCard(currentCard)}
                      style={{ background: c.green, color: c.white, border: 'none', borderRadius: 10, padding: '12px 24px', fontWeight: 800, fontSize: 13, cursor: 'pointer', boxShadow: '0 4px 12px rgba(5,150,105,0.4)' }}
                    >
                      ⚡ Pay Total Due (₹{fmt(currentCard.outstanding || 14250)})
                    </button>
                    <button
                      onClick={() => setBillPayModalCard(currentCard)}
                      style={{ background: 'rgba(255,255,255,0.15)', color: c.white, border: '1px solid rgba(255,255,255,0.3)', borderRadius: 10, padding: '12px 18px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
                    >
                      Pay Custom Amount
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ── Card Benefits & Perks Grid ── */}
            <div style={sxCard}>
              <h3 style={{ margin: '0 0 14px 0', fontWeight: 800, fontSize: 16, color: c.gray900 }}>Card Privileges & Rewards</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
                {[
                  { icon: '🏆', title: `${rewardPoints.toLocaleString()} Points`, sub: `Worth ₹${fmt(rewardPoints * 0.25)}`, action: () => setActiveTab('Rewards') },
                  { icon: '✈️', title: 'Airport Lounge', sub: '2 Visits Left this Qtr', action: () => alert('Scan card QR at Encalm / Plaza Premium Lounges.') },
                  { icon: '⛽', title: '1% Fuel Surcharge', sub: 'Waiver across India', action: null },
                  { icon: '🏷️', title: 'Partner Discounts', sub: 'Up to 20% on Dining', action: () => setActiveTab('Offers') },
                ].map((b, i) => (
                  <div key={i} style={{ background: c.gray50, border: `1px solid ${c.border}`, borderRadius: 12, padding: '14px 12px', textAlign: 'center' }}>
                    <div style={{ fontSize: 24, marginBottom: 4 }}>{b.icon}</div>
                    <div style={{ fontWeight: 800, fontSize: 13, color: c.gray900 }}>{b.title}</div>
                    <div style={{ fontSize: 11, color: c.gray500, marginTop: 2 }}>{b.sub}</div>
                    {b.action && (
                      <button onClick={b.action} style={{ marginTop: 8, fontSize: 11, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                        View Details →
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* ── Recent Card Transactions ── */}
            <div style={sxCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontWeight: 800, fontSize: 16, color: c.gray900 }}>Recent Card Spends</h3>
                  <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>Settled on {currentCard.masked_number}</div>
                </div>
                <button onClick={() => setActiveTab('Statements')} style={{ fontSize: 12, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer' }}>
                  View Full Statement →
                </button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: `2px solid ${c.border}`, textAlign: 'left', background: c.gray50 }}>
                      <th style={{ padding: '8px 10px', color: c.gray500, fontWeight: 700 }}>Date</th>
                      <th style={{ padding: '8px 10px', color: c.gray500, fontWeight: 700 }}>Merchant / Spender</th>
                      <th style={{ padding: '8px 10px', color: c.gray500, fontWeight: 700 }}>Category</th>
                      <th style={{ padding: '8px 10px', color: c.gray500, fontWeight: 700, textAlign: 'right' }}>Amount</th>
                      <th style={{ padding: '8px 10px', color: c.gray500, fontWeight: 700, textAlign: 'center' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { date: '08 Sep 2026', merchant: 'Swiggy Gourmet', cat: 'Dining', amt: 840, status: 'SETTLED' },
                      { date: '07 Sep 2026', merchant: 'Amazon India', cat: 'Shopping', amt: 3499, status: 'SETTLED' },
                      { date: '06 Sep 2026', merchant: 'Uber Premier', cat: 'Transport', amt: 420, status: 'SETTLED' },
                      { date: '04 Sep 2026', merchant: 'Starbucks Coffee', cat: 'Dining', amt: 650, status: 'SETTLED' },
                      { date: '02 Sep 2026', merchant: 'Netflix Subscription', cat: 'Entertainment', amt: 649, status: 'SETTLED' },
                    ].map((tx, idx) => (
                      <tr key={idx} style={{ borderBottom: `1px solid ${c.border}` }}>
                        <td style={{ padding: '10px 10px', color: c.gray500, fontSize: 12 }}>{tx.date}</td>
                        <td style={{ padding: '10px 10px', fontWeight: 700, color: c.gray900 }}>{tx.merchant}</td>
                        <td style={{ padding: '10px 10px', color: c.gray600, fontSize: 12 }}>{tx.cat}</td>
                        <td style={{ padding: '10px 10px', fontWeight: 800, color: c.red, textAlign: 'right' }}>- ₹{fmt(tx.amt)}</td>
                        <td style={{ padding: '10px 10px', textAlign: 'center' }}>
                          <span style={{ fontSize: 10, fontWeight: 700, color: c.green, background: c.greenLight, padding: '2px 8px', borderRadius: 10 }}>
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Quick Card Controls */}
            <div style={sxCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>Channel Controls</div>
                <button onClick={() => setActiveTab('Card Controls')} style={{ fontSize: 11, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer' }}>
                  Manage All ›
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  { key: 'online', label: 'Online Spends', icon: IC.globe },
                  { key: 'contactless', label: 'Tap & Pay (NFC)', icon: IC.phone },
                  { key: 'atm', label: 'ATM Withdrawal', icon: IC.bank },
                  { key: 'international', label: 'International Spends', icon: IC.trending },
                ].map(item => (
                  <div key={item.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 28, height: 28, borderRadius: 6, background: c.gray100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Icon d={item.icon} size={13} color={c.gray600} />
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 700, color: c.gray800 }}>{item.label}</span>
                    </div>
                    <div
                      onClick={() => setCardControls(prev => ({ ...prev, [item.key]: !prev[item.key] }))}
                      style={{
                        width: 36,
                        height: 20,
                        borderRadius: 10,
                        background: cardControls[item.key] ? c.primary : c.gray300,
                        cursor: 'pointer',
                        position: 'relative',
                        transition: 'background 0.2s',
                      }}
                    >
                      <div style={{
                        position: 'absolute',
                        top: 2,
                        left: cardControls[item.key] ? 18 : 2,
                        width: 16,
                        height: 16,
                        borderRadius: '50%',
                        background: c.white,
                        transition: 'left 0.2s',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                      }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions List */}
            <div style={sxCard}>
              <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900, marginBottom: 10 }}>Card Shortcuts</div>
              {[
                { icon: IC.bills, label: 'Download Card Statement', act: () => setActiveTab('Statements') },
                { icon: IC.edit, label: 'Reset Card ATM PIN', act: () => setPinModalCard(currentCard) },
                { icon: IC.lock, label: 'Block or Replace Card', act: () => alert('Card block & hotlist request initiated. Replacement card will be sent to your registered address.') },
                { icon: IC.gift, label: 'Redeem Reward Points', act: () => setActiveTab('Rewards') },
                { icon: IC.plus, label: 'Upgrade Credit Limit', act: () => alert('Eligibility verified! Your account is pre-approved for a credit limit enhancement to ₹5,00,000.') },
              ].map((qa, i) => (
                <button
                  key={i}
                  onClick={qa.act}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '9px 10px',
                    border: 'none',
                    background: 'none',
                    borderRadius: 8,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = c.gray50}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 28, height: 28, borderRadius: 6, background: c.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon d={qa.icon} size={14} color={c.primary} />
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: c.gray900 }}>{qa.label}</span>
                  </div>
                  <Icon d={IC.chevR} size={13} color={c.gray400} />
                </button>
              ))}
            </div>

            {/* Fraud Protection Notice */}
            <div style={{ ...sxCard, background: '#f8faff', border: `1px solid ${c.primary}33` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Icon d={IC.shield} size={16} color={c.primary} />
                <span style={{ fontWeight: 800, fontSize: 13, color: c.gray900 }}>24/7 Fraud Guard</span>
              </div>
              <div style={{ fontSize: 11, color: c.gray600, lineHeight: 1.4 }}>
                Real-time AI behavioral anomaly detection is active. Report suspicious transactions instantly at <strong>1800-419-4357</strong>.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── TAB 2: MY CARDS (GALLERY & DETAILS) ─────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'My Cards' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ margin: 0, fontWeight: 800, fontSize: 17, color: c.gray900 }}>All Cards Portfolio</h3>
              <p style={{ margin: '3px 0 0', fontSize: 13, color: c.gray500 }}>Inspect complete digital specifications, flip sides, and manage card lifecycle.</p>
            </div>
            <button
              onClick={() => setApplyModalOpen(true)}
              style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 8, padding: '9px 16px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
            >
              + Apply for New Card
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 18 }}>
            {cards.map((card, idx) => {
              const theme = getCardTheme(card);
              const isRevealed = revealedCardId === card.id;

              return (
                <div key={card.id || idx} style={{ ...sxCard, padding: 22, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  {/* Card Visual Face */}
                  <div
                    style={{
                      background: theme.grad,
                      borderRadius: 16,
                      padding: '18px 20px',
                      color: c.white,
                      marginBottom: 16,
                      minHeight: 160,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ fontWeight: 900, fontSize: 14 }}>{card.variant || 'NBA Classic Card'}</div>
                        <span style={{ fontSize: 9, fontWeight: 800, color: theme.accent, background: 'rgba(255,255,255,0.15)', padding: '2px 8px', borderRadius: 10, marginTop: 4, display: 'inline-block' }}>
                          {card.card_type}
                        </span>
                      </div>
                      <span style={{
                        fontSize: 10,
                        fontWeight: 800,
                        color: card.status === 'FROZEN' ? '#93c5fd' : '#86efac',
                        background: 'rgba(0,0,0,0.3)',
                        padding: '2px 8px',
                        borderRadius: 10,
                      }}>
                        ● {card.status || 'ACTIVE'}
                      </span>
                    </div>

                    <div style={{ margin: '12px 0' }}>
                      <div style={{ fontFamily: 'monospace', fontSize: 16, fontWeight: 800, letterSpacing: 2 }}>
                        {isRevealed ? '5241 8920 4812 8834' : card.masked_number}
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 11 }}>
                      <div>
                        <div style={{ fontSize: 8, opacity: 0.6 }}>HOLDER</div>
                        <div style={{ fontWeight: 800 }}>{card.holder || user?.name?.toUpperCase() || 'ALICE SMITH'}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 8, opacity: 0.6 }}>EXPIRES</div>
                        <div style={{ fontWeight: 800 }}>{card.expiry || '12/28'}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 8, opacity: 0.6 }}>CVV</div>
                        <div style={{ fontWeight: 800 }}>{isRevealed ? '834' : '•••'}</div>
                      </div>
                      <div style={{ fontWeight: 900, fontStyle: 'italic' }}>{card.network}</div>
                    </div>
                  </div>

                  {/* Card Parameters Table */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16, fontSize: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: `1px solid ${c.border}` }}>
                      <span style={{ color: c.gray500 }}>Total Limit</span>
                      <span style={{ fontWeight: 800, color: c.gray900 }}>₹{fmt(card.limit)}</span>
                    </div>
                    {card.card_type === 'CREDIT' && (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: `1px solid ${c.border}` }}>
                          <span style={{ color: c.gray500 }}>Current Outstanding</span>
                          <span style={{ fontWeight: 800, color: c.red }}>₹{fmt(card.outstanding || 0)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: `1px solid ${c.border}` }}>
                          <span style={{ color: c.gray500 }}>Available Credit</span>
                          <span style={{ fontWeight: 800, color: c.green }}>₹{fmt(card.available_limit || card.limit)}</span>
                        </div>
                      </>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: `1px solid ${c.border}` }}>
                      <span style={{ color: c.gray500 }}>Linked Primary Account</span>
                      <span style={{ fontWeight: 700, color: c.gray800 }}>Savings (••• 8921)</span>
                    </div>
                  </div>

                  {/* Card Action Bar */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <button
                      onClick={() => handleToggleFreeze(card)}
                      style={{ background: card.status === 'FROZEN' ? '#dbeafe' : c.gray100, color: card.status === 'FROZEN' ? c.primary : c.gray700, border: 'none', borderRadius: 8, padding: '8px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}
                    >
                      {card.status === 'FROZEN' ? '❄️ Unfreeze' : '❄️ Freeze'}
                    </button>
                    <button
                      onClick={() => setPinModalCard(card)}
                      style={{ background: c.gray100, color: c.gray700, border: 'none', borderRadius: 8, padding: '8px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}
                    >
                      🔑 Set PIN
                    </button>
                    <button
                      onClick={() => {
                        if (revealedCardId === card.id) setRevealedCardId(null);
                        else setRevealModalCard(card);
                      }}
                      style={{ background: c.gray100, color: c.gray700, border: 'none', borderRadius: 8, padding: '8px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}
                    >
                      {revealedCardId === card.id ? '🙈 Hide' : '👁️ Show CVV'}
                    </button>
                    {card.card_type === 'CREDIT' ? (
                      <button
                        onClick={() => setBillPayModalCard(card)}
                        style={{ background: c.green, color: c.white, border: 'none', borderRadius: 8, padding: '8px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}
                      >
                        ⚡ Pay Bill
                      </button>
                    ) : (
                      <button
                        onClick={() => setActiveTab('Card Controls')}
                        style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 8, padding: '8px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}
                      >
                        ⚙️ Controls
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── TAB 3: CARD CONTROLS ────────────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Card Controls' && (
        <div style={{ maxWidth: 840, margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={sxCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 900, fontSize: 18, color: c.gray900 }}>Payment Channel Security Controls</h3>
                <p style={{ margin: '3px 0 0', fontSize: 13, color: c.gray500 }}>Configuring for: <strong>{currentCard.variant} ({currentCard.masked_number})</strong></p>
              </div>
              <Badge color={c.primary}>{currentCard.card_type}</Badge>
            </div>

            {/* Domestic Channels */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: c.gray800, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>
                Domestic Transaction Channels (India)
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Online E-commerce */}
                <div style={{ border: `1px solid ${c.border}`, borderRadius: 12, padding: '16px 18px', background: c.gray50 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>Online Transactions (E-Commerce / OTP)</div>
                      <div style={{ fontSize: 12, color: c.gray500 }}>Allow shopping on Amazon, Flipkart, Swiggy, Zomato, etc.</div>
                    </div>
                    <div
                      onClick={() => setCardControls(prev => ({ ...prev, online: !prev.online }))}
                      style={{ width: 44, height: 24, borderRadius: 12, background: cardControls.online ? c.primary : c.gray300, cursor: 'pointer', position: 'relative' }}
                    >
                      <div style={{ position: 'absolute', top: 3, left: cardControls.online ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: c.white, transition: 'left 0.2s' }} />
                    </div>
                  </div>
                  {cardControls.online && (
                    <div style={{ marginTop: 12, borderTop: `1px solid ${c.border}`, paddingTop: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        <span>Daily E-commerce Limit</span>
                        <span style={{ color: c.primary, fontWeight: 900 }}>₹{fmt(cardControls.ecommerce_limit)}</span>
                      </div>
                      <input
                        type="range"
                        min={5000}
                        max={currentCard.limit || 300000}
                        step={5000}
                        value={cardControls.ecommerce_limit}
                        onChange={e => setCardControls(prev => ({ ...prev, ecommerce_limit: Number(e.target.value) }))}
                        style={{ width: '100%', accentColor: c.primary, height: 6 }}
                      />
                    </div>
                  )}
                </div>

                {/* Contactless / Tap & Pay */}
                <div style={{ border: `1px solid ${c.border}`, borderRadius: 12, padding: '16px 18px', background: c.gray50 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>Contactless Payments (Tap & Pay / NFC)</div>
                      <div style={{ fontSize: 12, color: c.gray500 }}>Tap on POS terminals without entering PIN (RBI max ₹5,000/txn)</div>
                    </div>
                    <div
                      onClick={() => setCardControls(prev => ({ ...prev, contactless: !prev.contactless }))}
                      style={{ width: 44, height: 24, borderRadius: 12, background: cardControls.contactless ? c.primary : c.gray300, cursor: 'pointer', position: 'relative' }}
                    >
                      <div style={{ position: 'absolute', top: 3, left: cardControls.contactless ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: c.white, transition: 'left 0.2s' }} />
                    </div>
                  </div>
                  {cardControls.contactless && (
                    <div style={{ marginTop: 12, borderTop: `1px solid ${c.border}`, paddingTop: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        <span>Per-Transaction Tap Limit</span>
                        <span style={{ color: c.primary, fontWeight: 900 }}>₹{fmt(cardControls.contactless_limit)}</span>
                      </div>
                      <input
                        type="range"
                        min={500}
                        max={5000}
                        step={500}
                        value={cardControls.contactless_limit}
                        onChange={e => setCardControls(prev => ({ ...prev, contactless_limit: Number(e.target.value) }))}
                        style={{ width: '100%', accentColor: c.primary, height: 6 }}
                      />
                    </div>
                  )}
                </div>

                {/* ATM Cash Withdrawals */}
                <div style={{ border: `1px solid ${c.border}`, borderRadius: 12, padding: '16px 18px', background: c.gray50 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>ATM Cash Withdrawals</div>
                      <div style={{ fontSize: 12, color: c.gray500 }}>Enable physical cash dispensing at bank ATM machines</div>
                    </div>
                    <div
                      onClick={() => setCardControls(prev => ({ ...prev, atm: !prev.atm }))}
                      style={{ width: 44, height: 24, borderRadius: 12, background: cardControls.atm ? c.primary : c.gray300, cursor: 'pointer', position: 'relative' }}
                    >
                      <div style={{ position: 'absolute', top: 3, left: cardControls.atm ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: c.white, transition: 'left 0.2s' }} />
                    </div>
                  </div>
                  {cardControls.atm && (
                    <div style={{ marginTop: 12, borderTop: `1px solid ${c.border}`, paddingTop: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        <span>Daily ATM Withdrawal Limit</span>
                        <span style={{ color: c.primary, fontWeight: 900 }}>₹{fmt(cardControls.atm_limit)}</span>
                      </div>
                      <input
                        type="range"
                        min={1000}
                        max={50000}
                        step={1000}
                        value={cardControls.atm_limit}
                        onChange={e => setCardControls(prev => ({ ...prev, atm_limit: Number(e.target.value) }))}
                        style={{ width: '100%', accentColor: c.primary, height: 6 }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* International Channels */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: c.gray800, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>
                International Channels (Cross-Border)
              </div>
              <div style={{ border: `1px solid ${c.border}`, borderRadius: 12, padding: '16px 18px', background: c.gray50, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>International Online & POS Payments</div>
                  <div style={{ fontSize: 12, color: c.gray500 }}>Allow global merchants (Netflix US, Apple Store, foreign travel POS)</div>
                </div>
                <div
                  onClick={() => setCardControls(prev => ({ ...prev, international: !prev.international }))}
                  style={{ width: 44, height: 24, borderRadius: 12, background: cardControls.international ? c.primary : c.gray300, cursor: 'pointer', position: 'relative' }}
                >
                  <div style={{ position: 'absolute', top: 3, left: cardControls.international ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: c.white, transition: 'left 0.2s' }} />
                </div>
              </div>
            </div>

            <button
              onClick={() => alert('Security card preferences and channel limits saved successfully!')}
              style={{ width: '100%', background: c.primary, color: c.white, border: 'none', borderRadius: 10, padding: '13px', fontWeight: 800, fontSize: 14, cursor: 'pointer', boxShadow: '0 3px 12px rgba(37,99,235,0.3)' }}
            >
              Save Channel Controls & Limits
            </button>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── TAB 4: STATEMENTS ───────────────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Statements' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ ...sxCard, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontWeight: 900, fontSize: 17, color: c.gray900 }}>Card Account Statements</h3>
              <p style={{ margin: '3px 0 0', fontSize: 12, color: c.gray500 }}>Monthly billing cycles, payment acknowledgments & itemized charges</p>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <select
                value={statementMonth}
                onChange={e => setStatementMonth(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 700, outline: 'none' }}
              >
                <option>September 2026</option>
                <option>August 2026</option>
                <option>July 2026</option>
                <option>June 2026</option>
              </select>
              <button
                onClick={() => window.print()}
                style={{ display: 'flex', alignItems: 'center', gap: 6, background: c.primary, color: c.white, border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
              >
                <Icon d={IC.download} size={14} color={c.white} /> Download PDF
              </button>
            </div>
          </div>

          {/* Statement Summary Box */}
          <div style={{ ...sxCard, background: '#fcfdfe' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 20, textAlign: 'center' }}>
              <div style={{ border: `1px solid ${c.border}`, borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 11, color: c.gray500 }}>Statement Period</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: c.gray900, marginTop: 2 }}>{statementMonth}</div>
              </div>
              <div style={{ border: `1px solid ${c.border}`, borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 11, color: c.gray500 }}>Total Spends</div>
                <div style={{ fontSize: 14, fontWeight: 900, color: c.red, marginTop: 2 }}>₹14,250.00</div>
              </div>
              <div style={{ border: `1px solid ${c.border}`, borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 11, color: c.gray500 }}>Payments Received</div>
                <div style={{ fontSize: 14, fontWeight: 900, color: c.green, marginTop: 2 }}>₹20,000.00</div>
              </div>
              <div style={{ border: `1px solid ${c.border}`, borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 11, color: c.gray500 }}>Finance Charges</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: c.gray900, marginTop: 2 }}>₹0.00 (Nil)</div>
              </div>
            </div>

            {/* Statement Line Items */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: c.gray50, borderBottom: `2px solid ${c.border}`, textAlign: 'left' }}>
                    <th style={{ padding: '10px 12px', fontWeight: 800 }}>Date</th>
                    <th style={{ padding: '10px 12px', fontWeight: 800 }}>Transaction Particulars</th>
                    <th style={{ padding: '10px 12px', fontWeight: 800 }}>Ref / Auth Code</th>
                    <th style={{ padding: '10px 12px', fontWeight: 800, textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { date: '08 Sep 2026', desc: 'Swiggy Gourmet Delivery, Mumbai', ref: 'AUTH-94821', amt: -840 },
                    { date: '07 Sep 2026', desc: 'Amazon Pay India Marketplace', ref: 'AUTH-94819', amt: -3499 },
                    { date: '06 Sep 2026', desc: 'Uber Rides India POS', ref: 'AUTH-94750', amt: -420 },
                    { date: '05 Sep 2026', desc: 'Credit Card Bill Payment - AutoDebit', ref: 'SETTLE-001', amt: 20000 },
                    { date: '04 Sep 2026', desc: 'Starbucks Coffee, Bandra', ref: 'AUTH-94612', amt: -650 },
                    { date: '02 Sep 2026', desc: 'Netflix Recurring Entertainment', ref: 'AUTH-94501', amt: -649 },
                  ].map((row, i) => (
                    <tr key={i} style={{ borderBottom: `1px solid ${c.border}` }}>
                      <td style={{ padding: '10px 12px', color: c.gray600, fontSize: 12 }}>{row.date}</td>
                      <td style={{ padding: '10px 12px', fontWeight: 700, color: c.gray900 }}>{row.desc}</td>
                      <td style={{ padding: '10px 12px', fontFamily: 'monospace', color: c.gray500, fontSize: 11 }}>{row.ref}</td>
                      <td style={{ padding: '10px 12px', fontWeight: 800, textAlign: 'right', color: row.amt > 0 ? c.green : c.red }}>
                        {row.amt > 0 ? `+ ₹${fmt(row.amt)}` : `- ₹${fmt(Math.abs(row.amt))}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── TAB 5: REWARDS & POINTS ─────────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Rewards' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Rewards Header Banner */}
          <div style={{ ...sxCard, background: 'linear-gradient(135deg, #451a03 0%, #78350f 50%, #b45309 100%)', color: c.white, border: 'none' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 800, background: 'rgba(255,255,255,0.2)', padding: '3px 10px', borderRadius: 20 }}>
                  👑 ELITE REWARDS TIER
                </span>
                <div style={{ fontSize: 36, fontWeight: 900, color: '#fef08a', margin: '8px 0 4px 0' }}>
                  {rewardPoints.toLocaleString()} Points
                </div>
                <div style={{ fontSize: 13, color: '#fef3c7' }}>
                  Total Monetary Value: <strong>₹{fmt(rewardPoints * 0.25)}</strong> (1 Pt = ₹0.25)
                </div>
              </div>

              <div style={{ background: 'rgba(0,0,0,0.25)', borderRadius: 12, padding: '14px 18px', border: '1px solid rgba(255,255,255,0.15)' }}>
                <div style={{ fontSize: 11, color: '#fde68a', fontWeight: 700 }}>QUARTERLY MILESTONE TRACKER</div>
                <div style={{ fontSize: 14, fontWeight: 900, marginTop: 4 }}>₹78,000 / ₹1,00,000 Spent</div>
                <div style={{ width: 180, height: 6, background: 'rgba(255,255,255,0.2)', borderRadius: 6, margin: '8px 0', overflow: 'hidden' }}>
                  <div style={{ width: '78%', height: '100%', background: '#fef08a' }} />
                </div>
                <div style={{ fontSize: 10, color: '#fef9c3' }}>Spend ₹22,000 more for 5,000 bonus points</div>
              </div>
            </div>
          </div>

          {/* Vouchers Catalog */}
          <div>
            <h3 style={{ margin: '0 0 4px 0', fontWeight: 900, fontSize: 17, color: c.gray900 }}>Voucher Redemption Catalog</h3>
            <p style={{ margin: '0 0 16px 0', fontSize: 13, color: c.gray500 }}>Redeem your points instantly for electronic gift cards delivered to your phone.</p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
              {[
                { name: 'Amazon Pay ₹500', cost: 2000, icon: '📦', bg: '#fffbeb', border: '#fef3c7', code: 'AMZ-NBA-5921' },
                { name: 'Flipkart Voucher ₹1,000', cost: 4000, icon: '🛍️', bg: '#eff6ff', border: '#dbeafe', code: 'FLP-NBA-8842' },
                { name: 'BookMyShow 2x Tickets', cost: 1500, icon: '🍿', bg: '#fdf2f8', border: '#fce7f3', code: 'BMS-NBA-3310' },
                { name: 'Croma Retail ₹2,500', cost: 10000, icon: '⚡', bg: '#f0fdf4', border: '#dcfce7', code: 'CRM-NBA-7719' },
              ].map((v, i) => (
                <div key={i} style={{ ...sxCard, background: v.bg, border: `1.5px solid ${v.border}`, textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 36, marginBottom: 8 }}>{v.icon}</div>
                    <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>{v.name}</div>
                    <div style={{ fontSize: 13, fontWeight: 900, color: c.primary, margin: '6px 0' }}>{v.cost.toLocaleString()} Points</div>
                  </div>
                  <button
                    onClick={() => handleRedeemPoints(v.cost, v.name, v.code)}
                    style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 8, padding: '9px', fontWeight: 700, fontSize: 12, cursor: 'pointer', marginTop: 12 }}
                  >
                    Redeem Now
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── TAB 6: OFFERS & DISCOUNTS ───────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Offers' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <h3 style={{ margin: 0, fontWeight: 900, fontSize: 17, color: c.gray900 }}>Exclusive Cardholder Partner Discounts</h3>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: c.gray500 }}>Use your NBA Credit & Debit cards at checkout to avail instant cashback.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {[
              { partner: 'Zomato Dining & Delivery', offer: 'Flat 20% Off up to ₹150', code: 'NBAEATS', category: 'Dining', icon: '🍽️', color: '#ef4444' },
              { partner: 'Amazon Electronics Sale', offer: '10% Instant Discount on SBI/NBA Cards', code: 'NBAPRO', category: 'Shopping', icon: '💻', color: '#f59e0b' },
              { partner: 'MakeMyTrip Domestic Flights', offer: 'Flat ₹1,500 Off on round trips', code: 'NBAFLY', category: 'Travel', icon: '✈️', color: '#3b82f6' },
              { partner: 'Apple Official Store', offer: 'Instant ₹5,000 Cashback on Mac & iPad', code: 'NBAAPPLE', category: 'Gadgets', icon: '🍎', color: '#6b7280' },
              { partner: 'BookMyShow Weekend', offer: 'Buy 1 Get 1 Free Ticket', code: 'NBAMOVIES', category: 'Movies', icon: '🎬', color: '#ec4899' },
              { partner: 'Uber Premier', offer: '20% off on first 5 airport rides', code: 'NBACAB', category: 'Travel', icon: '🚕', color: '#10b981' },
            ].map((o, i) => (
              <div key={i} style={{ ...sxCard, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: `1.5px solid ${c.border}` }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <div style={{ fontSize: 32 }}>{o.icon}</div>
                    <span style={{ fontSize: 10, fontWeight: 800, color: o.color, background: `${o.color}15`, padding: '2px 8px', borderRadius: 10 }}>
                      {o.category}
                    </span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900, marginBottom: 4 }}>{o.partner}</div>
                  <div style={{ fontSize: 13, color: c.gray600, fontWeight: 600, marginBottom: 14 }}>{o.offer}</div>
                </div>

                <div style={{ background: c.gray50, borderRadius: 8, padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'monospace', fontWeight: 800, color: c.gray900, fontSize: 13 }}>{o.code}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText?.(o.code);
                      alert(`Coupon code ${o.code} copied! Paste during checkout.`);
                    }}
                    style={{ background: c.primary, color: c.white, border: 'none', borderRadius: 6, padding: '5px 10px', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                  >
                    Copy Code
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── MODAL: PAY CREDIT CARD BILL ─────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {billPayModalCard && (
        <CardBillPayModal
          card={billPayModalCard}
          accounts={accounts}
          onClose={() => setBillPayModalCard(null)}
          onSuccess={(receipt) => {
            setBillPayModalCard(null);
            setReceiptData(receipt);
            loadData();
          }}
        />
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── MODAL: REVEAL CARD DETAILS (CVV + NUMBER) ───────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {revealModalCard && (
        <RevealCardModal
          card={revealModalCard}
          onClose={() => setRevealModalCard(null)}
          onSuccess={() => {
            setRevealedCardId(revealModalCard.id);
            setRevealModalCard(null);
            setTimeout(() => {
              setRevealedCardId(null);
            }, 15000); // auto-hide after 15s
          }}
        />
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── MODAL: SET / RESET CARD PIN ─────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {pinModalCard && (
        <SetCardPinModal
          card={pinModalCard}
          onClose={() => setPinModalCard(null)}
          onSuccess={() => {
            setPinModalCard(null);
            alert('Card ATM PIN updated successfully!');
          }}
        />
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── MODAL: APPLY FOR NEW CARD ───────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {applyModalOpen && (
        <ApplyCardModal
          onClose={() => setApplyModalOpen(false)}
          onSuccess={() => {
            setApplyModalOpen(false);
            loadData();
            setActiveTab('My Cards');
          }}
        />
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── MODAL: VOUCHER CLAIMED ──────────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {voucherModalData && (
        <VoucherClaimModal
          voucher={voucherModalData}
          onClose={() => setVoucherModalData(null)}
        />
      )}

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* ── MODAL: RECEIPT MODAL ────────────────────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {receiptData && (
        <ReceiptModal
          receipt={receiptData}
          onClose={() => setReceiptData(null)}
        />
      )}
    </div>
  );
}

// ─── MODAL: PAY CREDIT CARD BILL ──────────────────────────────────────────────
function CardBillPayModal({ card, accounts, onClose, onSuccess }) {
  const defaultAcc = accounts[0] || {};
  const [selectedAccId, setSelectedAccId] = useState(defaultAcc.id || '');
  const [payOption, setPayOption]         = useState('total'); // 'total' | 'min' | 'custom'
  const [customAmt, setCustomAmt]         = useState('');
  const [mpin, setMpin]                   = useState('');
  const [submitting, setSubmitting]       = useState(false);
  const [error, setError]                 = useState('');

  const totalDue = Number(card.outstanding) || 14250;
  const minDue = Number(card.min_due) || 750;
  const payAmount = payOption === 'total' ? totalDue : payOption === 'min' ? minDue : Number(customAmt);

  const selectedAcc = accounts.find(a => a.id === selectedAccId) || defaultAcc;
  const isInsufficient = Number(selectedAcc.balance || 0) < payAmount;

  const handlePay = async () => {
    if (!selectedAccId) { setError('Select debit account'); return; }
    if (!payAmount || payAmount <= 0) { setError('Please enter a valid amount'); return; }
    if (isInsufficient) { setError('Insufficient balance in selected account'); return; }
    if (mpin.length !== 4) { setError('Please enter 4-digit security MPIN'); return; }

    setSubmitting(true);
    setError('');
    try {
      const res = await api.payCardBill(card.id, {
        amount: payAmount,
        account_id: selectedAccId,
      });
      onSuccess({
        title: 'Credit Card Bill Payment Successful',
        utr: res.utr,
        amount: payAmount,
        loan_type: `Card Bill (${card.masked_number})`,
        account_number: res.account_number || selectedAcc.account_number,
        timestamp: res.paid_at || new Date().toISOString(),
        bbps_biller: 'NBA BANK CREDIT CARD SERVICES',
      });
    } catch (err) {
      setError(err.message || 'Payment failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 20, padding: 28, width: '100%', maxWidth: 460, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
          <div style={{ background: c.greenLight, borderRadius: 12, padding: 10 }}>
            <Icon d={IC.cards} size={22} color={c.green} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontWeight: 800, fontSize: 18, color: c.gray900 }}>Pay Credit Card Bill</h3>
            <p style={{ margin: 0, fontSize: 12, color: c.gray400 }}>{card.variant} • {card.masked_number}</p>
          </div>
        </div>

        {error && <div style={{ marginBottom: 14 }}><ErrorBox msg={error} /></div>}

        {/* Amount Option Radios */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {[
            { id: 'total', label: 'Total Due', val: `₹${fmt(totalDue)}` },
            { id: 'min', label: 'Min Due', val: `₹${fmt(minDue)}` },
            { id: 'custom', label: 'Custom', val: 'Other' },
          ].map(opt => (
            <button
              key={opt.id}
              onClick={() => setPayOption(opt.id)}
              style={{
                flex: 1,
                padding: '10px 8px',
                borderRadius: 10,
                border: payOption === opt.id ? `2px solid ${c.primary}` : `1.5px solid ${c.border}`,
                background: payOption === opt.id ? '#eff6ff' : c.white,
                cursor: 'pointer',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 11, color: c.gray500, fontWeight: 600 }}>{opt.label}</div>
              <div style={{ fontSize: 13, fontWeight: 800, color: c.gray900, marginTop: 2 }}>{opt.val}</div>
            </button>
          ))}
        </div>

        {payOption === 'custom' && (
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Enter Custom Amount (₹)</label>
            <input
              type="number"
              value={customAmt}
              onChange={e => setCustomAmt(e.target.value)}
              placeholder="e.g. 5000"
              style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 15, fontWeight: 700, outline: 'none' }}
            />
          </div>
        )}

        {/* Debit Account Selector */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Pay From Account</label>
          <select
            value={selectedAccId}
            onChange={e => setSelectedAccId(e.target.value)}
            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 700, outline: 'none' }}
          >
            {accounts.map(acc => (
              <option key={acc.id} value={acc.id}>
                {acc.account_type} (••• {acc.account_number.slice(-4)}) — Bal: ₹{fmt(acc.balance)}
              </option>
            ))}
          </select>
        </div>

        {/* MPIN Input */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Enter 4-Digit Security MPIN</label>
          <input
            type="password"
            maxLength={4}
            value={mpin}
            onChange={e => setMpin(e.target.value.replace(/\D/g, ''))}
            placeholder="••••"
            style={{ width: '100%', padding: '10px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 20, letterSpacing: 8, textAlign: 'center', outline: 'none' }}
          />
        </div>

        <button
          onClick={handlePay}
          disabled={submitting || isInsufficient}
          style={{
            width: '100%',
            background: c.green,
            color: c.white,
            border: 'none',
            borderRadius: 12,
            padding: '13px',
            fontWeight: 800,
            fontSize: 14,
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(5,150,105,0.3)',
            opacity: submitting || isInsufficient ? 0.6 : 1,
          }}
        >
          {submitting ? 'Processing Bill Payment…' : `Pay ₹${fmt(payAmount)} Now`}
        </button>
      </div>
    </div>
  );
}

// ─── MODAL: REVEAL CARD NUMBER & CVV ──────────────────────────────────────────
function RevealCardModal({ card, onClose, onSuccess }) {
  const [mpin, setMpin] = useState('');
  const [error, setError] = useState('');

  const handleVerify = () => {
    if (mpin.length !== 4) {
      setError('Please enter your 4-digit MPIN');
      return;
    }
    onSuccess();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 20, padding: 28, width: '100%', maxWidth: 400, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div style={{ width: 50, height: 50, borderRadius: '50%', background: c.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px auto' }}>
            <Icon d={IC.shield} size={24} color={c.primary} />
          </div>
          <h3 style={{ margin: 0, fontWeight: 800, fontSize: 17, color: c.gray900 }}>Security Verification</h3>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: c.gray500 }}>Enter MPIN to reveal full card credentials</p>
        </div>

        {error && <div style={{ marginBottom: 12 }}><ErrorBox msg={error} /></div>}

        <div style={{ marginBottom: 20 }}>
          <input
            type="password"
            maxLength={4}
            value={mpin}
            onChange={e => setMpin(e.target.value.replace(/\D/g, ''))}
            placeholder="••••"
            style={{ width: '100%', padding: '10px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 22, letterSpacing: 8, textAlign: 'center', outline: 'none' }}
          />
        </div>

        <button
          onClick={handleVerify}
          style={{ width: '100%', background: c.primary, color: c.white, border: 'none', borderRadius: 10, padding: '12px', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}
        >
          Verify & Reveal Details
        </button>
      </div>
    </div>
  );
}

// ─── MODAL: SET / RESET CARD ATM PIN ──────────────────────────────────────────
function SetCardPinModal({ card, onClose, onSuccess }) {
  const [pin, setPin]         = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const handleSetPin = async () => {
    if (pin.length !== 4) { setError('PIN must be 4 digits'); return; }
    if (pin !== confirmPin) { setError('PINs do not match'); return; }
    setLoading(true);
    setError('');
    try {
      await api.updateCardPin(card.id, pin);
      onSuccess();
    } catch (err) {
      setError(err.message || 'Failed to update PIN');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 20, padding: 28, width: '100%', maxWidth: 420, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <h3 style={{ margin: '0 0 4px 0', fontWeight: 800, fontSize: 18, color: c.gray900 }}>Set Card ATM PIN</h3>
        <p style={{ margin: '0 0 16px 0', fontSize: 12, color: c.gray500 }}>For card ending in <strong>{card.masked_number?.slice(-4)}</strong></p>

        {error && <div style={{ marginBottom: 12 }}><ErrorBox msg={error} /></div>}

        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Enter New 4-Digit PIN</label>
          <input
            type="password"
            maxLength={4}
            value={pin}
            onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
            placeholder="••••"
            style={{ width: '100%', padding: '10px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 18, letterSpacing: 8, textAlign: 'center', outline: 'none' }}
          />
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6 }}>Confirm New PIN</label>
          <input
            type="password"
            maxLength={4}
            value={confirmPin}
            onChange={e => setConfirmPin(e.target.value.replace(/\D/g, ''))}
            placeholder="••••"
            style={{ width: '100%', padding: '10px', borderRadius: 8, border: `1.5px solid ${c.border}`, fontSize: 18, letterSpacing: 8, textAlign: 'center', outline: 'none' }}
          />
        </div>

        <button
          onClick={handleSetPin}
          disabled={loading}
          style={{ width: '100%', background: c.primary, color: c.white, border: 'none', borderRadius: 10, padding: '12px', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}
        >
          {loading ? 'Updating PIN…' : 'Set New ATM PIN'}
        </button>
      </div>
    </div>
  );
}

// ─── MODAL: APPLY FOR NEW CARD ────────────────────────────────────────────────
function ApplyCardModal({ onClose, onSuccess }) {
  const [selectedVariant, setSelectedVariant] = useState('NBA Sapphire Metal Credit Card');
  const [loading, setLoading]                 = useState(false);

  const variants = [
    { name: 'NBA Sapphire Metal Credit Card', type: 'CREDIT', limit: 300000, fee: 'Zero Joining Fee', icon: '💳', features: ['5X Reward Points', 'Complimentary Lounge Access', 'Zero Forex Markup'] },
    { name: 'NBA Titanium RuPay Credit Card', type: 'CREDIT', limit: 150000, fee: 'Lifetime Free', icon: '⚡', features: ['Link to UPI (GPay/PhonePe)', '1.5% Cashback on UPI', 'No minimum spend requirement'] },
    { name: 'NBA Global Platinum Debit Card', type: 'DEBIT', limit: 200000, fee: 'Included with Savings', icon: '🌍', features: ['Free ATM withdrawals worldwide', 'Higher daily purchase limit', 'Air accident insurance'] },
  ];

  const handleApply = async () => {
    setLoading(true);
    const v = variants.find(item => item.name === selectedVariant) || variants[0];
    try {
      await api.applyCard({
        card_type: v.type,
        variant: v.name,
        limit: v.limit,
      });
      alert(`🎉 Congratulations! Your ${v.name} has been instantly issued & activated!`);
      onSuccess();
    } catch (err) {
      alert(err.message || 'Application failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 20, padding: 28, width: '100%', maxWidth: 520, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <h3 style={{ margin: '0 0 4px 0', fontWeight: 900, fontSize: 18, color: c.gray900 }}>Select New Card</h3>
        <p style={{ margin: '0 0 16px 0', fontSize: 12, color: c.gray500 }}>Instant virtual card generation & doorstep physical delivery within 3 days.</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          {variants.map(v => {
            const isSel = selectedVariant === v.name;
            return (
              <div
                key={v.name}
                onClick={() => setSelectedVariant(v.name)}
                style={{
                  border: isSel ? `2px solid ${c.primary}` : `1.5px solid ${c.border}`,
                  borderRadius: 12,
                  padding: '14px 16px',
                  background: isSel ? '#f8faff' : c.white,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 22 }}>{v.icon}</span>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>{v.name}</div>
                      <div style={{ fontSize: 11, color: c.primary, fontWeight: 700 }}>Pre-Approved Limit: ₹{fmt(v.limit)}</div>
                    </div>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, color: c.green, background: c.greenLight, padding: '2px 8px', borderRadius: 10 }}>
                    {v.fee}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 12, fontSize: 11, color: c.gray500, marginTop: 4 }}>
                  {v.features.map((f, fi) => (
                    <span key={fi}>✓ {f}</span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={handleApply}
          disabled={loading}
          style={{ width: '100%', background: c.primary, color: c.white, border: 'none', borderRadius: 10, padding: '13px', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}
        >
          {loading ? 'Issuing Card…' : '⚡ Confirm & Issue Card Instantly'}
        </button>
      </div>
    </div>
  );
}

// ─── MODAL: VOUCHER CLAIMED ───────────────────────────────────────────────────
function VoucherClaimModal({ voucher, onClose }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: c.white, borderRadius: 24, padding: 32, width: '100%', maxWidth: 420, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative', textAlign: 'center' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: c.gray100, border: 'none', borderRadius: 8, padding: 7, cursor: 'pointer' }}>
          <Icon d={IC.x} size={15} />
        </button>

        <div style={{ fontSize: 44, marginBottom: 10 }}>🎉</div>
        <h3 style={{ margin: '0 0 6px 0', fontWeight: 900, fontSize: 20, color: c.gray900 }}>Voucher Redeemed!</h3>
        <p style={{ margin: '0 0 18px 0', fontSize: 13, color: c.gray500 }}>{voucher.name}</p>

        <div style={{ background: c.gray50, border: `2px dashed ${c.primary}`, borderRadius: 12, padding: '16px', marginBottom: 18 }}>
          <div style={{ fontSize: 11, color: c.gray500, fontWeight: 700 }}>VOUCHER COUPON CODE</div>
          <div style={{ fontSize: 22, fontWeight: 900, fontFamily: 'monospace', color: c.primary, margin: '6px 0' }}>{voucher.code}</div>
          <div style={{ fontSize: 11, color: c.green, fontWeight: 700 }}>Valid until {voucher.expiry}</div>
        </div>

        <button
          onClick={() => {
            navigator.clipboard?.writeText?.(voucher.code);
            alert('Voucher code copied to clipboard!');
          }}
          style={{ width: '100%', background: c.primary, color: c.white, border: 'none', borderRadius: 10, padding: '12px', fontWeight: 800, fontSize: 13, cursor: 'pointer', marginBottom: 8 }}
        >
          Copy Code & Close
        </button>
      </div>
    </div>
  );
}


// ─── OFFERS & REWARDS SECTION ────────────────────────────────────────────────
function OffersSection({ user, setActive }) {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [accepted, setAccepted] = useState({});
  const [toast, setToast] = useState(null);

  const [activeTab, setActiveTab] = useState('Personalized AI Offers');
  const [offerCategory, setOfferCategory] = useState('All');

  // Rewards Points & Vouchers local persistence
  const [points, setPoints] = useState(() => {
    try {
      const p = localStorage.getItem('nba_reward_points');
      if (p) return parseInt(p, 10);
    } catch (e) {}
    return 12450;
  });

  const [claimedVouchers, setClaimedVouchers] = useState(() => {
    try {
      const cv = localStorage.getItem('nba_claimed_vouchers');
      if (cv) return JSON.parse(cv);
    } catch (e) {}
    return [
      {
        id: 'CLM-01',
        brand: 'Amazon Pay',
        name: '₹250 Amazon Shopping Gift Card',
        code: 'AMZ-NBA-8842',
        pointsSpent: 2500,
        date: '3 days ago',
        expires: '30 Sep 2026',
        category: 'Shopping',
        icon: '🛒'
      },
      {
        id: 'CLM-02',
        brand: 'Starbucks',
        name: 'Buy 1 Get 1 Handcrafted Beverage',
        code: 'SBX-NBA-9102',
        pointsSpent: 1500,
        date: '1 week ago',
        expires: '15 Oct 2026',
        category: 'Dining',
        icon: '☕'
      }
    ];
  });

  const [selectedVoucher, setSelectedVoucher] = useState(null);
  const [showRedeemSuccess, setShowRedeemSuccess] = useState(null);

  // Spin the wheel state
  const [spinning, setSpinning] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinResult, setSpinResult] = useState(null);
  const [hasSpunToday, setHasSpunToday] = useState(() => {
    try {
      const last = localStorage.getItem('nba_last_spin_date');
      const today = new Date().toDateString();
      return last === today;
    } catch (e) {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('nba_reward_points', String(points));
    } catch (e) {}
  }, [points]);

  useEffect(() => {
    try {
      localStorage.setItem('nba_claimed_vouchers', JSON.stringify(claimedVouchers));
    } catch (e) {}
  }, [claimedVouchers]);

  const showToastMsg = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadOffers = useCallback(() => {
    setLoading(true);
    api.getOffers()
      .then(res => setOffers(res.offers || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadOffers();
  }, [loadOffers]);

  // Handle AI Recommendation Generation
  const handleGenerateOffers = async () => {
    setGenerating(true);
    try {
      const res = await api.generateOffers();
      showToastMsg(`AI Engine: ${res.message || 'Next Best Action generated!'}`, 'success');
      loadOffers();
    } catch (err) {
      showToastMsg('Failed to run recommendation engine', 'error');
    } finally {
      setGenerating(false);
    }
  };

  // Handle Respond to Offer
  const handleRespond = async (id, action, targetSection = null) => {
    try {
      await api.respondOffer(id, action);
      setAccepted(prev => ({ ...prev, [id]: action }));
      showToastMsg(`Offer ${action.toLowerCase()} successfully!`, 'success');
      if (action === 'ACCEPTED' && targetSection && setActive) {
        setTimeout(() => setActive(targetSection), 600);
      }
    } catch (err) {
      showToastMsg('Action recorded locally.', 'success');
      setAccepted(prev => ({ ...prev, [id]: action }));
      if (action === 'ACCEPTED' && targetSection && setActive) {
        setTimeout(() => setActive(targetSection), 600);
      }
    }
  };

  // Handle Voucher Redemption
  const handleRedeemVoucher = (voucher) => {
    if (points < voucher.costPoints) {
      showToastMsg(`Insufficient points. You need ${voucher.costPoints.toLocaleString('en-IN')} pts (Balance: ${points.toLocaleString('en-IN')})`, 'error');
      return;
    }

    const code = `${voucher.brand.slice(0, 3).toUpperCase()}-NBA-${Math.floor(1000 + Math.random() * 9000)}`;
    const newClaim = {
      id: `CLM-${Date.now().toString().slice(-4)}`,
      brand: voucher.brand,
      name: voucher.title,
      code,
      pointsSpent: voucher.costPoints,
      date: 'Just now',
      expires: '31 Dec 2026',
      category: voucher.category,
      icon: voucher.icon
    };

    setPoints(prev => prev - voucher.costPoints);
    setClaimedVouchers(prev => [newClaim, ...prev]);
    setSelectedVoucher(null);
    setShowRedeemSuccess(newClaim);
    showToastMsg(`Redeemed ${voucher.title}! Points deducted: ${voucher.costPoints}`, 'success');
  };

  // Wheel prizes definition
  const wheelPrizes = [
    { label: '50 Pts', points: 50, color: '#3b82f6', text: '#fff' },
    { label: '100 Pts', points: 100, color: '#10b981', text: '#fff' },
    { label: '₹50 Cashback', points: 0, reward: '₹50 Bill Pay Cashback', color: '#f59e0b', text: '#fff' },
    { label: '250 Pts', points: 250, color: '#8b5cf6', text: '#fff' },
    { label: '20 Pts', points: 20, color: '#64748b', text: '#fff' },
    { label: '500 Pts (JACKPOT!)', points: 500, color: '#ec4899', text: '#fff' },
    { label: 'Zero Processing Fee', points: 0, reward: 'Zero Loan Processing Fee', color: '#06b6d4', text: '#fff' },
    { label: '75 Pts', points: 75, color: '#14b8a6', text: '#fff' }
  ];

  const handleSpinWheel = () => {
    if (spinning || hasSpunToday) return;

    setSpinning(true);
    setSpinResult(null);

    // Random prize selection
    const prizeIdx = Math.floor(Math.random() * wheelPrizes.length);
    const prize = wheelPrizes[prizeIdx];

    // Calculate rotation: at least 5 full turns (1800 deg) + offset to slice
    const sliceAngle = 360 / wheelPrizes.length;
    // Counter-clockwise slice centering
    const targetAngle = 1800 + (360 - (prizeIdx * sliceAngle + sliceAngle / 2));
    const finalAngle = wheelAngle + targetAngle;

    setWheelAngle(finalAngle);

    setTimeout(() => {
      setSpinning(false);
      setSpinResult(prize);
      setHasSpunToday(true);
      try {
        localStorage.setItem('nba_last_spin_date', new Date().toDateString());
      } catch (e) {}

      if (prize.points > 0) {
        setPoints(prev => prev + prize.points);
        showToastMsg(`Congratulations! You won ${prize.points} Reward Points!`, 'success');
      } else if (prize.reward) {
        showToastMsg(`Hooray! You won: ${prize.reward}`, 'success');
      }
    }, 4200);
  };

  const tabs = [
    'Personalized AI Offers',
    'Partner Vouchers & Deals',
    'Category Offers',
    'Spin the Lucky Wheel',
    'My Claimed Rewards',
    'How Rewards Work'
  ];

  // Catalogue of partner vouchers
  const vouchersCatalog = [
    {
      id: 'VCH-1',
      brand: 'Amazon Pay',
      title: '₹500 Amazon Shopping Voucher',
      desc: 'Redeemable on all Amazon items, bill payments, and flight bookings.',
      costPoints: 5000,
      valueRupees: 500,
      icon: '📦',
      category: 'Shopping',
      accent: '#ff9900'
    },
    {
      id: 'VCH-2',
      brand: 'Flipkart',
      title: '₹250 Flipkart Gift Card',
      desc: 'Valid across millions of products, electronics, and fashion items.',
      costPoints: 2500,
      valueRupees: 250,
      icon: '🛍️',
      category: 'Shopping',
      accent: '#2874f0'
    },
    {
      id: 'VCH-3',
      brand: 'Swiggy & Zomato',
      title: '₹150 Gourmet Dining Voucher',
      desc: 'Instant discount on food orders above ₹299 across all top restaurants.',
      costPoints: 1200,
      valueRupees: 150,
      icon: '🍔',
      category: 'Dining',
      accent: '#e23744'
    },
    {
      id: 'VCH-4',
      brand: 'BookMyShow',
      title: 'Buy 1 Get 1 Movie Ticket (up to ₹250)',
      desc: 'Valid at PVR, INOX, Cinepolis, and IMAX theatres nationwide.',
      costPoints: 2000,
      valueRupees: 250,
      icon: '🎬',
      category: 'Entertainment',
      accent: '#dc2626'
    },
    {
      id: 'VCH-5',
      brand: 'MakeMyTrip',
      title: '₹1,500 Flight & Hotel Booking Pass',
      desc: 'Flat discount on domestic flights and luxury boutique hotel bookings.',
      costPoints: 8000,
      valueRupees: 1500,
      icon: '✈️',
      category: 'Travel',
      accent: '#0284c7'
    },
    {
      id: 'VCH-6',
      brand: 'Apple Store India',
      title: '₹2,000 Apple Instant Credit',
      desc: 'Applicable towards iPhone, iPad, Mac, and Apple Watch purchases.',
      costPoints: 15000,
      valueRupees: 2000,
      icon: '🍎',
      category: 'Electronics',
      accent: '#1e293b'
    }
  ];

  // Curated category deals
  const categoryDeals = [
    {
      id: 'CAT-1',
      title: 'Zero Processing Fee on Personal Loans',
      provider: 'NBA Express Credit',
      category: 'Loans',
      discount: 'Save ₹4,500',
      validTill: '30 Sep 2026',
      code: 'NBAPROCFREE',
      target: 'Loans',
      desc: 'Get 100% processing fee waiver on loans above ₹3,00,000.',
      icon: '💰'
    },
    {
      id: 'CAT-2',
      title: '5X Reward Points on Airport Lounge Spends',
      provider: 'NBA Metal Credit Card',
      category: 'Cards',
      discount: '5X Acceleration',
      validTill: '31 Oct 2026',
      code: 'METAL5X',
      target: 'Cards',
      desc: 'Earn 20 points per ₹100 spent at international duty-free and lounges.',
      icon: '💳'
    },
    {
      id: 'CAT-3',
      title: 'Special Senior Citizen Extra +0.50% FD',
      provider: 'NBA Wealth Fixed Deposit',
      category: 'Investments',
      discount: 'Up to 8.00% p.a.',
      validTill: '15 Oct 2026',
      code: 'GOLDENFD',
      target: 'Investments & FD',
      desc: 'Book high-yield fixed deposits for parents and senior family members.',
      icon: '📈'
    },
    {
      id: 'CAT-4',
      title: 'Flat ₹50 Cashback on 1st Electricity Bill',
      provider: 'NBA BBPS Bill Pay',
      category: 'Bill Payments',
      discount: '₹50 Instant Cashback',
      validTill: '28 Sep 2026',
      code: 'POWERCASH',
      target: 'Pay Bills & Recharge',
      desc: 'Direct credit to savings account on electricity bill payments over ₹500.',
      icon: '⚡'
    },
    {
      id: 'CAT-5',
      title: 'Zero Forex Markup on International E-Commerce',
      provider: 'NBA Global Platinum Card',
      category: 'Cards',
      discount: 'Save 3.5% Forex',
      validTill: '31 Dec 2026',
      code: 'ZEROFX',
      target: 'Cards',
      desc: 'Pay zero cross-currency conversion fees on international subscriptions.',
      icon: '🌍'
    },
    {
      id: 'CAT-6',
      title: 'Flat 20% Off on Swiggy Gourmet & Instamart',
      provider: 'Swiggy & Zomato Partner',
      category: 'Dining',
      discount: 'Up to ₹120 Off',
      validTill: '15 Oct 2026',
      code: 'NBASWIGGY',
      target: null,
      desc: 'Use NBA Debit/Credit cards at checkout with code NBASWIGGY.',
      icon: '🍕'
    }
  ];

  const filteredDeals = offerCategory === 'All'
    ? categoryDeals
    : categoryDeals.filter(d => d.category.toLowerCase().includes(offerCategory.toLowerCase()));

  // Map AI offers to display cards
  const displayOffers = offers.map((o, idx) => {
    let target = 'Loans';
    let ctaLabel = 'Apply Now';
    let icon = o.emoji || '🎁';

    if (o.predicted_action?.toLowerCase().includes('card')) {
      target = 'Cards';
      ctaLabel = 'Upgrade Card';
      icon = '💳';
    } else if (o.predicted_action?.toLowerCase().includes('deposit') || o.predicted_action?.toLowerCase().includes('invest')) {
      target = 'Investments & FD';
      ctaLabel = 'Book FD Now';
      icon = '📈';
    } else if (o.predicted_action?.toLowerCase().includes('bill')) {
      target = 'Pay Bills & Recharge';
      ctaLabel = 'Pay Bill';
      icon = '⚡';
    }

    return {
      id: o.id,
      title: o.title || o.predicted_action?.replace(/_/g, ' '),
      sub: o.offer_amount ? `Pre-approved limit up to ₹${Number(o.offer_amount).toLocaleString('en-IN')}` : (o.subtitle || 'Tailored to your banking activity'),
      bullets: o.bullets || ['Instant digital approval', 'Zero documentation required', 'Exclusive preferential rates'],
      badge: o.badge || `${Math.round((o.confidence_score || 0.92) * 100)}% Match`,
      channel: o.channel || 'Digital In-App',
      bestTime: o.best_time || 'Immediate',
      confidence: Math.round((o.confidence_score || 0.9) * 100),
      target,
      ctaLabel,
      icon,
      status: accepted[o.id] || o.status || 'PENDING'
    };
  });

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', paddingBottom: 60 }}>
      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: 24,
          right: 24,
          zIndex: 99999,
          background: toast.type === 'error' ? c.red : c.green,
          color: '#fff',
          padding: '14px 22px',
          borderRadius: 12,
          fontWeight: 700,
          fontSize: 14,
          boxShadow: '0 8px 30px rgba(0,0,0,0.25)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          animation: 'fadeIn 0.2s ease'
        }}>
          <span>{toast.type === 'error' ? '⚠️' : '✅'}</span>
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header Banner */}
      <div style={{
        ...sxCard,
        background: `linear-gradient(135deg, ${c.primaryDark} 0%, #1e1b4b 60%, #4338ca 100%)`,
        color: '#fff',
        marginBottom: 24,
        padding: '30px 32px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute',
          right: -50,
          top: -50,
          width: 280,
          height: 280,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(236, 72, 153, 0.25) 0%, rgba(255,255,255,0) 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 20, position: 'relative', zIndex: 1 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1.5, color: '#fbcfe8', fontWeight: 800 }}>
                Offers & Rewards Hub
              </span>
              <span style={{ background: 'rgba(236, 72, 153, 0.2)', color: '#f472b6', fontSize: 11, fontWeight: 800, padding: '3px 9px', borderRadius: 20, border: '1px solid rgba(236, 72, 153, 0.3)' }}>
                AI Recommendation Engine Active
              </span>
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 900, margin: '0 0 10px 0', letterSpacing: -0.5 }}>
              Curated Privileges & Smart Rewards
            </h1>
            <p style={{ margin: 0, color: '#e0e7ff', fontSize: 14, maxWidth: 580, lineHeight: 1.5 }}>
              Algorithmic pre-approved lines, shopping vouchers, and gamified daily rewards tailored specifically to your transaction profile.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={handleGenerateOffers}
              disabled={generating}
              style={{
                background: `linear-gradient(135deg, ${c.purple}, #7c3aed)`,
                color: '#fff',
                border: 'none',
                padding: '12px 18px',
                borderRadius: 12,
                fontWeight: 800,
                fontSize: 13,
                cursor: generating ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 4px 14px rgba(124, 58, 237, 0.35)',
                opacity: generating ? 0.7 : 1
              }}>
              <span>🤖</span> {generating ? 'Analyzing Profile...' : 'Run AI Recommendation'}
            </button>
            <button
              onClick={() => setActiveTab('Spin the Lucky Wheel')}
              style={{
                background: 'rgba(255,255,255,0.15)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.25)',
                backdropFilter: 'blur(8px)',
                padding: '12px 18px',
                borderRadius: 12,
                fontWeight: 800,
                fontSize: 13,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}>
              <span>🎡</span> Spin Wheel
            </button>
          </div>
        </div>

        {/* Rewards Ticker & Progress */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 16,
          marginTop: 24,
          paddingTop: 20,
          borderTop: '1px solid rgba(255,255,255,0.12)'
        }}>
          <div>
            <div style={{ fontSize: 12, color: '#c7d2fe', fontWeight: 600 }}>Reward Points Balance</div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#fde047', marginTop: 2 }}>
              {points.toLocaleString('en-IN')} <span style={{ fontSize: 14, color: '#fef08a' }}>pts</span>
            </div>
            <div style={{ fontSize: 11, color: '#e0e7ff', marginTop: 2 }}>≈ ₹{(points * 0.25).toLocaleString('en-IN')} cash value</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#c7d2fe', fontWeight: 600 }}>Personalized AI Matches</div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#34d399', marginTop: 2 }}>
              {displayOffers.filter(o => o.status === 'PENDING').length} Available
            </div>
            <div style={{ fontSize: 11, color: '#e0e7ff', marginTop: 2 }}>Pre-screened with soft bureau check</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#c7d2fe', fontWeight: 600 }}>Claimed Vouchers</div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#fff', marginTop: 2 }}>
              {claimedVouchers.length} Active
            </div>
            <div style={{ fontSize: 11, color: '#e0e7ff', marginTop: 2 }}>Ready to use online & in-store</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#c7d2fe', fontWeight: 600 }}>Tier Status</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#ec4899', marginTop: 4 }}>
              Gold Sovereign
            </div>
            <div style={{ fontSize: 11, color: '#e0e7ff', marginTop: 2 }}>2,550 pts to Platinum Elite</div>
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div style={{
        display: 'flex',
        gap: 8,
        background: '#f1f5f9',
        padding: 6,
        borderRadius: 14,
        marginBottom: 24,
        overflowX: 'auto'
      }}>
        {tabs.map(t => {
          const isActive = activeTab === t;
          let badge = null;
          if (t === 'Personalized AI Offers') badge = displayOffers.filter(o => o.status === 'PENDING').length;
          if (t === 'My Claimed Rewards') badge = claimedVouchers.length;

          return (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              style={{
                background: isActive ? '#fff' : 'transparent',
                color: isActive ? c.primaryDark : c.gray600,
                border: 'none',
                padding: '10px 18px',
                borderRadius: 10,
                fontWeight: isActive ? 800 : 600,
                fontSize: 13,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                boxShadow: isActive ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
                transition: 'all 0.15s ease',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}>
              <span>{t}</span>
              {badge !== null && badge > 0 && (
                <span style={{
                  background: isActive ? c.primaryLight : '#e2e8f0',
                  color: isActive ? c.primaryDark : c.gray600,
                  fontSize: 11,
                  fontWeight: 800,
                  padding: '2px 7px',
                  borderRadius: 10
                }}>
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PERSONALIZED AI OFFERS */}
      {activeTab === 'Personalized AI Offers' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* AI Banner Explaining Next Best Action */}
          <div style={{
            ...sxCard,
            padding: 20,
            background: 'linear-gradient(135deg, #fdf4ff 0%, #fae8ff 100%)',
            border: '1px solid #f5d0fe',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ fontSize: 32 }}>🎯</div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 900, color: '#86198f' }}>
                  Next Best Action (NBA) Machine Learning Model
                </div>
                <div style={{ fontSize: 13, color: '#a21caf', marginTop: 2 }}>
                  These recommendations are calculated dynamically based on your average monthly balances, repayment velocity, and spend categories.
                </div>
              </div>
            </div>
            <button
              onClick={handleGenerateOffers}
              disabled={generating}
              style={{
                background: '#a21caf',
                color: '#fff',
                border: 'none',
                padding: '10px 18px',
                borderRadius: 10,
                fontWeight: 800,
                fontSize: 12,
                cursor: 'pointer'
              }}>
              {generating ? 'Re-evaluating...' : 'Re-Run Model'}
            </button>
          </div>

          {loading ? (
            <div style={{ padding: 60, textAlign: 'center', color: c.gray500 }}>Loading AI recommendations...</div>
          ) : displayOffers.length === 0 ? (
            <div style={{ padding: 50, textAlign: 'center', background: '#fff', borderRadius: 16, border: '1px dashed #cbd5e1' }}>
              <div style={{ fontSize: 36, marginBottom: 12 }}>🤖</div>
              <h3 style={{ fontSize: 17, fontWeight: 800, color: c.gray900, margin: '0 0 8px 0' }}>
                All Caught Up!
              </h3>
              <p style={{ fontSize: 13, color: c.gray500, margin: '0 0 16px 0' }}>
                You have reviewed all current offers. Click below to trigger the NBA engine for fresh recommendations!
              </p>
              <button
                onClick={handleGenerateOffers}
                style={{
                  background: c.primary,
                  color: '#fff',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: 10,
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer'
                }}>
                Generate New AI Recommendations
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
              {displayOffers.map(o => (
                <div key={o.id} style={{
                  ...sxCard,
                  padding: 24,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  border: `1.5px solid ${o.status === 'ACCEPTED' ? c.green : c.gray200}`,
                  background: o.status === 'ACCEPTED' ? '#f0fdf4' : '#fff',
                  position: 'relative'
                }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 24 }}>{o.icon}</span>
                        <span style={{ fontSize: 11, fontWeight: 800, color: c.purple, background: '#f5f3ff', padding: '3px 8px', borderRadius: 6 }}>
                          {o.channel}
                        </span>
                      </div>
                      <span style={{
                        background: '#ecfdf5',
                        color: '#065f46',
                        fontSize: 11,
                        fontWeight: 800,
                        padding: '4px 10px',
                        borderRadius: 12,
                        border: '1px solid #a7f3d0'
                      }}>
                        ★ {o.confidence}% Fit
                      </span>
                    </div>

                    <h3 style={{ fontSize: 18, fontWeight: 900, color: c.gray900, margin: '0 0 6px 0' }}>
                      {o.title}
                    </h3>
                    <p style={{ fontSize: 13, color: c.gray600, margin: '0 0 16px 0', lineHeight: 1.4 }}>
                      {o.sub}
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 20 }}>
                      {o.bullets.map((b, bIdx) => (
                        <div key={bIdx} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, color: c.gray700 }}>
                          <span style={{ color: c.green, fontWeight: 900 }}>✓</span>
                          <span>{b}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    {o.status === 'ACCEPTED' ? (
                      <div style={{ display: 'flex', gap: 10 }}>
                        <div style={{
                          flex: 1,
                          background: '#dcfce7',
                          color: '#166534',
                          padding: '12px',
                          borderRadius: 10,
                          fontWeight: 800,
                          fontSize: 13,
                          textAlign: 'center'
                        }}>
                          Offer Accepted ✓
                        </div>
                        {setActive && (
                          <button
                            onClick={() => setActive(o.target)}
                            style={{
                              background: c.green,
                              color: '#fff',
                              border: 'none',
                              padding: '12px 16px',
                              borderRadius: 10,
                              fontWeight: 800,
                              fontSize: 13,
                              cursor: 'pointer'
                            }}>
                            Go to {o.target} →
                          </button>
                        )}
                      </div>
                    ) : o.status === 'REJECTED' ? (
                      <div style={{ padding: '10px', textAlign: 'center', color: c.gray500, fontSize: 13, fontWeight: 600 }}>
                        Declined
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: 10 }}>
                        <button
                          onClick={() => handleRespond(o.id, 'REJECTED')}
                          style={{
                            flex: 1,
                            background: '#f8fafc',
                            color: c.gray600,
                            border: `1px solid ${c.gray300}`,
                            padding: '12px',
                            borderRadius: 10,
                            fontWeight: 700,
                            fontSize: 13,
                            cursor: 'pointer'
                          }}>
                          Not Now
                        </button>
                        <button
                          onClick={() => handleRespond(o.id, 'ACCEPTED', o.target)}
                          style={{
                            flex: 2,
                            background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
                            color: '#fff',
                            border: 'none',
                            padding: '12px',
                            borderRadius: 10,
                            fontWeight: 800,
                            fontSize: 13,
                            cursor: 'pointer',
                            boxShadow: '0 4px 14px rgba(37, 99, 235, 0.25)'
                          }}>
                          {o.ctaLabel} →
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PARTNER VOUCHERS & DEALS */}
      {activeTab === 'Partner Vouchers & Deals' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Points Balance Banner */}
          <div style={{
            ...sxCard,
            padding: '20px 24px',
            background: '#f8fafc',
            border: `1px solid ${c.gray200}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16
          }}>
            <div>
              <div style={{ fontSize: 12, color: c.gray500, fontWeight: 700, textTransform: 'uppercase' }}>
                Instant Voucher Store
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: c.gray900, marginTop: 2 }}>
                Redeem your earned points for official digital gift cards with instant delivery
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fff', padding: '8px 16px', borderRadius: 12, border: `1px solid ${c.gray300}` }}>
              <span style={{ fontSize: 20 }}>🪙</span>
              <div>
                <div style={{ fontSize: 10, color: c.gray500, fontWeight: 700 }}>AVAILABLE POINTS</div>
                <div style={{ fontSize: 16, fontWeight: 900, color: c.primaryDark }}>{points.toLocaleString('en-IN')} pts</div>
              </div>
            </div>
          </div>

          {/* Vouchers Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
            {vouchersCatalog.map(v => (
              <div key={v.id} style={{
                ...sxCard,
                padding: 22,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: `1px solid ${c.gray200}`
              }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 28 }}>{v.icon}</span>
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 800, color: c.gray500, textTransform: 'uppercase' }}>{v.brand}</div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: c.purple }}>{v.category}</div>
                      </div>
                    </div>
                    <span style={{
                      background: points >= v.costPoints ? '#eff6ff' : '#f1f5f9',
                      color: points >= v.costPoints ? c.primaryDark : c.gray500,
                      fontSize: 12,
                      fontWeight: 900,
                      padding: '4px 10px',
                      borderRadius: 12,
                      border: `1px solid ${points >= v.costPoints ? '#bfdbfe' : '#e2e8f0'}`
                    }}>
                      {v.costPoints.toLocaleString('en-IN')} Pts
                    </span>
                  </div>

                  <h3 style={{ fontSize: 16, fontWeight: 800, color: c.gray900, margin: '0 0 6px 0' }}>
                    {v.title}
                  </h3>
                  <p style={{ fontSize: 13, color: c.gray600, margin: '0 0 16px 0', lineHeight: 1.4 }}>
                    {v.desc}
                  </p>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 14, borderTop: `1px solid ${c.gray100}` }}>
                  <div>
                    <div style={{ fontSize: 11, color: c.gray500 }}>Voucher Value</div>
                    <div style={{ fontSize: 16, fontWeight: 900, color: c.green }}>₹{v.valueRupees}</div>
                  </div>

                  <button
                    onClick={() => setSelectedVoucher(v)}
                    disabled={points < v.costPoints}
                    style={{
                      background: points >= v.costPoints ? c.primary : '#e2e8f0',
                      color: points >= v.costPoints ? '#fff' : c.gray500,
                      border: 'none',
                      padding: '10px 18px',
                      borderRadius: 10,
                      fontWeight: 800,
                      fontSize: 13,
                      cursor: points >= v.costPoints ? 'pointer' : 'not-allowed',
                      boxShadow: points >= v.costPoints ? '0 4px 12px rgba(37, 99, 235, 0.2)' : 'none'
                    }}>
                    {points >= v.costPoints ? 'Redeem Voucher' : 'Insufficient Pts'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORY DEALS */}
      {activeTab === 'Category Offers' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Category Filter Pills */}
          <div style={{ ...sxCard, padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
              {['All', 'Loans', 'Cards', 'Investments', 'Bill Payments', 'Dining'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setOfferCategory(cat)}
                  style={{
                    background: offerCategory === cat ? c.primaryDark : '#f1f5f9',
                    color: offerCategory === cat ? '#fff' : c.gray700,
                    border: 'none',
                    padding: '8px 14px',
                    borderRadius: 8,
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}>
                  {cat}
                </button>
              ))}
            </div>
            <div style={{ fontSize: 13, color: c.gray500 }}>
              Showing <strong>{filteredDeals.length}</strong> active promotions
            </div>
          </div>

          {/* Deals Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
            {filteredDeals.map(d => (
              <div key={d.id} style={{
                ...sxCard,
                padding: 22,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: `1px solid ${c.gray200}`
              }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <span style={{ fontSize: 24 }}>{d.icon}</span>
                    <span style={{
                      background: '#ecfdf5',
                      color: '#065f46',
                      fontSize: 11,
                      fontWeight: 800,
                      padding: '4px 9px',
                      borderRadius: 6
                    }}>
                      {d.discount}
                    </span>
                  </div>

                  <div style={{ fontSize: 11, fontWeight: 800, color: c.purple, textTransform: 'uppercase', marginBottom: 4 }}>
                    {d.provider} • {d.category}
                  </div>
                  <h3 style={{ fontSize: 16, fontWeight: 900, color: c.gray900, margin: '0 0 6px 0' }}>
                    {d.title}
                  </h3>
                  <p style={{ fontSize: 13, color: c.gray600, margin: '0 0 16px 0', lineHeight: 1.4 }}>
                    {d.desc}
                  </p>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '8px 12px', borderRadius: 8, marginBottom: 14 }}>
                    <span style={{ fontSize: 11, color: c.gray500, fontWeight: 600 }}>COUPON CODE</span>
                    <span style={{ fontFamily: 'monospace', fontWeight: 900, color: c.primaryDark, fontSize: 13 }}>{d.code}</span>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(d.code);
                        showToastMsg(`Copied code: ${d.code}`, 'success');
                      }}
                      style={{
                        flex: 1,
                        background: '#f1f5f9',
                        color: c.gray800,
                        border: `1px solid ${c.gray300}`,
                        padding: '10px',
                        borderRadius: 8,
                        fontWeight: 700,
                        fontSize: 12,
                        cursor: 'pointer'
                      }}>
                      Copy Code
                    </button>
                    {d.target && setActive && (
                      <button
                        onClick={() => setActive(d.target)}
                        style={{
                          flex: 1,
                          background: c.primary,
                          color: '#fff',
                          border: 'none',
                          padding: '10px',
                          borderRadius: 8,
                          fontWeight: 800,
                          fontSize: 12,
                          cursor: 'pointer'
                        }}>
                        Use in {d.target} →
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SPIN THE LUCKY WHEEL */}
      {activeTab === 'Spin the Lucky Wheel' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, alignItems: 'center' }}>
          <div style={{
            ...sxCard,
            padding: 32,
            maxWidth: 680,
            width: '100%',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            background: 'linear-gradient(180deg, #ffffff 0%, #fdf2f8 100%)',
            border: '1px solid #fbcfe8'
          }}>
            <span style={{ background: '#fdf2f8', color: '#be185d', fontSize: 12, fontWeight: 800, padding: '4px 12px', borderRadius: 20, border: '1px solid #fbcfe8', marginBottom: 12 }}>
              DAILY GAMIFIED REWARD
            </span>
            <h2 style={{ fontSize: 24, fontWeight: 900, color: c.gray900, margin: '0 0 8px 0' }}>
              Spin & Win Every Single Day!
            </h2>
            <p style={{ fontSize: 14, color: c.gray600, maxWidth: 460, margin: '0 0 28px 0', lineHeight: 1.5 }}>
              Try your luck on the daily fortune wheel. Win bonus reward points, bill cashbacks, and loan fee waivers instantly credited to your profile!
            </p>

            {/* Wheel Canvas Container */}
            <div style={{ position: 'relative', width: 300, height: 300, marginBottom: 30 }}>
              {/* Pointer Arrow */}
              <div style={{
                position: 'absolute',
                top: -12,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 10,
                width: 0,
                height: 0,
                borderLeft: '14px solid transparent',
                borderRight: '14px solid transparent',
                borderTop: '24px solid #dc2626',
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
              }} />

              {/* Spinning Disk */}
              <div style={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                boxShadow: '0 10px 30px rgba(0,0,0,0.2), inset 0 0 0 8px #1e1b4b',
                transform: `rotate(${wheelAngle}deg)`,
                transition: spinning ? 'transform 4s cubic-bezier(0.15, 0.9, 0.2, 1)' : 'none',
                overflow: 'hidden',
                position: 'relative'
              }}>
                {wheelPrizes.map((p, idx) => {
                  const angle = (360 / wheelPrizes.length) * idx;
                  return (
                    <div
                      key={idx}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        transform: `rotate(${angle}deg)`,
                        transformOrigin: '50% 50%',
                        clipPath: 'polygon(50% 50%, 30% 0, 70% 0)',
                        background: p.color,
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'flex-start',
                        paddingTop: 16
                      }}>
                      <span style={{
                        color: p.text,
                        fontSize: 10,
                        fontWeight: 900,
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                        textShadow: '0 1px 2px rgba(0,0,0,0.4)',
                        transform: 'rotate(0deg)'
                      }}>
                        {p.label}
                      </span>
                    </div>
                  );
                })}
                {/* Center Hub */}
                <div style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: 54,
                  height: 54,
                  borderRadius: '50%',
                  background: '#1e1b4b',
                  border: '4px solid #fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fde047',
                  fontWeight: 900,
                  fontSize: 16,
                  boxShadow: '0 4px 10px rgba(0,0,0,0.3)'
                }}>
                  ★
                </div>
              </div>
            </div>

            {/* Spin Result Feedback */}
            {spinResult && (
              <div style={{
                background: '#ecfdf5',
                border: '1px solid #6ee7b7',
                padding: '16px 24px',
                borderRadius: 14,
                marginBottom: 20,
                animation: 'fadeIn 0.3s ease'
              }}>
                <div style={{ fontSize: 24, marginBottom: 4 }}>🎉</div>
                <div style={{ fontSize: 16, fontWeight: 900, color: '#065f46' }}>
                  {spinResult.points > 0 ? `You won ${spinResult.points} Reward Points!` : `You won: ${spinResult.reward}!`}
                </div>
                <div style={{ fontSize: 12, color: '#047857', marginTop: 4 }}>
                  {spinResult.points > 0 ? 'Points have been credited to your active balance.' : 'Saved to your active privileges.'}
                </div>
              </div>
            )}

            {/* Spin CTA */}
            <button
              onClick={handleSpinWheel}
              disabled={spinning || hasSpunToday}
              style={{
                background: hasSpunToday ? '#94a3b8' : `linear-gradient(135deg, #db2777, #be185d)`,
                color: '#fff',
                border: 'none',
                padding: '15px 44px',
                borderRadius: 14,
                fontWeight: 900,
                fontSize: 16,
                cursor: hasSpunToday ? 'not-allowed' : 'pointer',
                boxShadow: hasSpunToday ? 'none' : '0 8px 25px rgba(219, 39, 119, 0.35)',
                transition: 'transform 0.15s ease'
              }}>
              {spinning ? 'Wheel is Spinning...' : hasSpunToday ? 'Spun for Today! Come Back Tomorrow' : 'SPIN WHEEL NOW 🎡'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: MY CLAIMED REWARDS */}
      {activeTab === 'My Claimed Rewards' && (
        <div style={{ ...sxCard, padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: c.gray900 }}>
                My Claimed Vouchers & Coupons ({claimedVouchers.length})
              </h3>
              <p style={{ margin: '3px 0 0 0', fontSize: 13, color: c.gray500 }}>
                Digital codes ready for redemption across partner merchant websites and apps
              </p>
            </div>
            <button
              onClick={() => setActiveTab('Partner Vouchers & Deals')}
              style={{
                background: c.primary,
                color: '#fff',
                border: 'none',
                padding: '8px 14px',
                borderRadius: 8,
                fontWeight: 800,
                fontSize: 12,
                cursor: 'pointer'
              }}>
              + Redeem More Points
            </button>
          </div>

          {claimedVouchers.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: c.gray500 }}>
              You haven't claimed any vouchers yet. Explore our Partner Vouchers catalog and redeem your points!
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
              {claimedVouchers.map(cv => (
                <div key={cv.id} style={{
                  border: `1px solid ${c.gray200}`,
                  borderRadius: 14,
                  padding: 18,
                  background: '#fff',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 24 }}>{cv.icon || '🎁'}</span>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>{cv.brand}</div>
                        <div style={{ fontSize: 11, color: c.gray500 }}>Claimed {cv.date}</div>
                      </div>
                    </div>
                    <span style={{ background: '#ecfdf5', color: '#065f46', fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 10 }}>
                      ACTIVE
                    </span>
                  </div>

                  <div style={{ fontSize: 14, fontWeight: 700, color: c.gray800, marginBottom: 12 }}>
                    {cv.name}
                  </div>

                  {/* Coupon Box */}
                  <div style={{
                    background: '#f8fafc',
                    border: `1.5px dashed ${c.primary}`,
                    borderRadius: 10,
                    padding: '10px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12
                  }}>
                    <div>
                      <div style={{ fontSize: 10, color: c.gray500, fontWeight: 700 }}>VOUCHER CODE</div>
                      <div style={{ fontSize: 16, fontWeight: 900, color: c.primaryDark, fontFamily: 'monospace' }}>
                        {cv.code}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(cv.code);
                        showToastMsg(`Copied ${cv.code} to clipboard!`, 'success');
                      }}
                      style={{
                        background: c.primaryLight,
                        color: c.primaryDark,
                        border: 'none',
                        padding: '6px 12px',
                        borderRadius: 6,
                        fontWeight: 800,
                        fontSize: 12,
                        cursor: 'pointer'
                      }}>
                      Copy
                    </button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: c.gray500 }}>
                    <span>Points Spent: <strong>{cv.pointsSpent} pts</strong></span>
                    <span>Expires: <strong>{cv.expires}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: HOW REWARDS WORK */}
      {activeTab === 'How Rewards Work' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ ...sxCard, padding: 28 }}>
            <h3 style={{ fontSize: 18, fontWeight: 900, color: c.gray900, margin: '0 0 8px 0' }}>
              NBA SuperRewards Program Architecture
            </h3>
            <p style={{ fontSize: 13, color: c.gray600, margin: '0 0 24px 0', lineHeight: 1.5 }}>
              Every transaction you perform in the NBA Portal compounds points automatically without any hidden fees.
            </p>

            {/* Earning Matrix */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginBottom: 28 }}>
              <div style={{ background: '#f8fafc', padding: 18, borderRadius: 12, border: `1px solid ${c.gray200}` }}>
                <div style={{ fontSize: 24, marginBottom: 6 }}>💳</div>
                <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>Credit & Debit Card Spends</div>
                <div style={{ fontSize: 20, fontWeight: 900, color: c.primaryDark, margin: '4px 0' }}>Up to 10X Points</div>
                <div style={{ fontSize: 12, color: c.gray600 }}>Earn 4 points per ₹100 on normal spends, 10 points on dining and travel.</div>
              </div>

              <div style={{ background: '#f8fafc', padding: 18, borderRadius: 12, border: `1px solid ${c.gray200}` }}>
                <div style={{ fontSize: 24, marginBottom: 6 }}>⚡</div>
                <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>Utility & Bill Payments</div>
                <div style={{ fontSize: 20, fontWeight: 900, color: c.green, margin: '4px 0' }}>5X Acceleration</div>
                <div style={{ fontSize: 12, color: c.gray600 }}>Flat 5 points per ₹100 spent on electricity, broadband, mobile, and DTH.</div>
              </div>

              <div style={{ background: '#f8fafc', padding: 18, borderRadius: 12, border: `1px solid ${c.gray200}` }}>
                <div style={{ fontSize: 24, marginBottom: 6 }}>📈</div>
                <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>Wealth & Fixed Deposits</div>
                <div style={{ fontSize: 20, fontWeight: 900, color: c.purple, margin: '4px 0' }}>1,000 Pts / ₹1 Lakh</div>
                <div style={{ fontSize: 12, color: c.gray600 }}>Bonus milestone points credited directly on each newly opened FD or SIP.</div>
              </div>
            </div>

            {/* Tier Levels */}
            <h4 style={{ fontSize: 15, fontWeight: 800, color: c.gray900, margin: '0 0 12px 0' }}>
              Membership Tier Privileges
            </h4>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: `2px solid ${c.gray200}`, color: c.gray500, fontSize: 12 }}>
                    <th style={{ padding: '10px 8px' }}>TIER</th>
                    <th style={{ padding: '10px 8px' }}>QUALIFYING POINTS</th>
                    <th style={{ padding: '10px 8px' }}>REWARD MULTIPLIER</th>
                    <th style={{ padding: '10px 8px' }}>LOUNGE ACCESS</th>
                    <th style={{ padding: '10px 8px', textAlign: 'right' }}>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: `1px solid ${c.gray100}` }}>
                    <td style={{ padding: '12px 8px', fontWeight: 800, color: c.gray800 }}>Silver Starter</td>
                    <td style={{ padding: '12px 8px', color: c.gray600 }}>0 - 5,000 pts</td>
                    <td style={{ padding: '12px 8px', fontWeight: 700 }}>1.0x Standard</td>
                    <td style={{ padding: '12px 8px', color: c.gray600 }}>None</td>
                    <td style={{ padding: '12px 8px', textAlign: 'right', color: c.gray400 }}>Completed</td>
                  </tr>
                  <tr style={{ borderBottom: `1px solid ${c.gray100}`, background: '#fdf4ff' }}>
                    <td style={{ padding: '12px 8px', fontWeight: 900, color: '#86198f' }}>Gold Sovereign (Current)</td>
                    <td style={{ padding: '12px 8px', color: '#86198f', fontWeight: 700 }}>5,000 - 15,000 pts</td>
                    <td style={{ padding: '12px 8px', fontWeight: 900, color: c.purple }}>1.5x Accelerated</td>
                    <td style={{ padding: '12px 8px', fontWeight: 700, color: c.gray800 }}>2 Domestic / Quarter</td>
                    <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                      <span style={{ background: '#ecfdf5', color: '#065f46', fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 10 }}>
                        ACTIVE TIER
                      </span>
                    </td>
                  </tr>
                  <tr style={{ borderBottom: `1px solid ${c.gray100}` }}>
                    <td style={{ padding: '12px 8px', fontWeight: 800, color: c.gray900 }}>Platinum Elite</td>
                    <td style={{ padding: '12px 8px', color: c.gray600 }}>15,000+ pts</td>
                    <td style={{ padding: '12px 8px', fontWeight: 700 }}>2.0x Double Points</td>
                    <td style={{ padding: '12px 8px', fontWeight: 700, color: c.gray800 }}>Unlimited + International</td>
                    <td style={{ padding: '12px 8px', textAlign: 'right', color: c.primary, fontWeight: 700 }}>2,550 pts away</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRM VOUCHER REDEMPTION */}
      {selectedVoucher && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 16
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 20,
            maxWidth: 460,
            width: '100%',
            padding: 26,
            boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
            animation: 'fadeIn 0.2s ease'
          }}>
            <div style={{ fontSize: 36, textAlign: 'center', marginBottom: 8 }}>{selectedVoucher.icon}</div>
            <h3 style={{ fontSize: 18, fontWeight: 900, textAlign: 'center', margin: '0 0 6px 0', color: c.gray900 }}>
              Confirm Voucher Redemption
            </h3>
            <p style={{ fontSize: 13, color: c.gray600, textAlign: 'center', margin: '0 0 20px 0' }}>
              Are you sure you want to redeem <strong>{selectedVoucher.costPoints.toLocaleString('en-IN')} points</strong> for {selectedVoucher.title}?
            </p>

            <div style={{ background: '#f8fafc', borderRadius: 12, padding: 14, border: `1px solid ${c.gray200}`, marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                <span style={{ color: c.gray600 }}>Current Points Balance</span>
                <span style={{ fontWeight: 800, color: c.gray900 }}>{points.toLocaleString('en-IN')} pts</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                <span style={{ color: c.gray600 }}>Points to Deduct</span>
                <span style={{ fontWeight: 800, color: c.red }}>-{selectedVoucher.costPoints.toLocaleString('en-IN')} pts</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, paddingTop: 6, borderTop: `1px dashed ${c.gray300}` }}>
                <span style={{ fontWeight: 800, color: c.gray800 }}>Remaining Balance</span>
                <span style={{ fontWeight: 900, color: c.primaryDark }}>{(points - selectedVoucher.costPoints).toLocaleString('en-IN')} pts</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                onClick={() => setSelectedVoucher(null)}
                style={{
                  flex: 1,
                  background: '#f1f5f9',
                  color: c.gray700,
                  border: 'none',
                  padding: '12px',
                  borderRadius: 10,
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer'
                }}>
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleRedeemVoucher(selectedVoucher)}
                style={{
                  flex: 1.5,
                  background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
                  color: '#fff',
                  border: 'none',
                  padding: '12px',
                  borderRadius: 10,
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer'
                }}>
                Confirm & Get Code →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: REDEMPTION SUCCESS WITH COUPON CODE */}
      {showRedeemSuccess && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 16
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 20,
            maxWidth: 460,
            width: '100%',
            padding: 28,
            boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
            textAlign: 'center',
            animation: 'fadeIn 0.2s ease'
          }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>🎉</div>
            <h3 style={{ fontSize: 18, fontWeight: 900, margin: '0 0 6px 0', color: c.gray900 }}>
              Voucher Generated Successfully!
            </h3>
            <p style={{ fontSize: 13, color: c.gray600, margin: '0 0 20px 0' }}>
              Your {showRedeemSuccess.brand} voucher is activated and ready to use.
            </p>

            <div style={{
              background: '#f8fafc',
              border: `2px dashed ${c.primary}`,
              borderRadius: 14,
              padding: 18,
              marginBottom: 20
            }}>
              <div style={{ fontSize: 11, color: c.gray500, fontWeight: 700, textTransform: 'uppercase' }}>
                DIGITAL COUPON CODE
              </div>
              <div style={{
                fontSize: 22,
                fontWeight: 900,
                color: c.primaryDark,
                fontFamily: 'monospace',
                letterSpacing: 2,
                margin: '8px 0'
              }}>
                {showRedeemSuccess.code}
              </div>
              <div style={{ fontSize: 11, color: c.gray500 }}>
                Valid for 12 months • Saved in "My Claimed Rewards"
              </div>
            </div>

            <button
              onClick={() => {
                navigator.clipboard?.writeText(showRedeemSuccess.code);
                showToastMsg(`Copied ${showRedeemSuccess.code}!`, 'success');
                setShowRedeemSuccess(null);
              }}
              style={{
                width: '100%',
                background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
                color: '#fff',
                border: 'none',
                padding: '13px',
                borderRadius: 12,
                fontWeight: 800,
                fontSize: 14,
                cursor: 'pointer'
              }}>
              Copy Code & Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


// ─── INVESTMENTS & FD SECTION ─────────────────────────────────────────────────
function InvestmentsSection({ user, setActive }) {
  const [activeTab, setActiveTab] = useState('Overview');
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Modals state
  const [showFDModal, setShowFDModal] = useState(false);
  const [showRDModal, setShowRDModal] = useState(false);
  const [showMFModal, setShowMFModal] = useState(false);
  const [showBreakModal, setShowBreakModal] = useState(false);
  const [selectedFDForBreak, setSelectedFDForBreak] = useState(null);

  // FD Form state
  const [fdAmount, setFdAmount] = useState(25000);
  const [fdTenure, setFdTenure] = useState(12);
  const [submittingFD, setSubmittingFD] = useState(false);

  // RD Form state
  const [rdAmount, setRdAmount] = useState(2000);
  const [rdTenure, setRdTenure] = useState(12);
  const [submittingRD, setSubmittingRD] = useState(false);

  // MF Form state
  const [selectedFund, setSelectedFund] = useState(null);
  const [mfOrderType, setMfOrderType] = useState('SIP'); // 'SIP' or 'Lumpsum'
  const [mfAmount, setMfAmount] = useState(2000);
  const [mfSipDate, setMfSipDate] = useState('10th');
  const [submittingMF, setSubmittingMF] = useState(false);
  const [mfCategoryFilter, setMfCategoryFilter] = useState('All');

  // Submitting Break FD state
  const [breakingFD, setBreakingFD] = useState(false);

  // Local storage / state for Mutual Fund holdings & orders
  const [mfHoldings, setMfHoldings] = useState(() => {
    try {
      const saved = localStorage.getItem('nba_mf_holdings');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [
      {
        id: 'MF-001',
        fund_name: 'Parag Parikh Flexi Cap Fund',
        category: 'Equity • Flexi Cap',
        folio_number: 'FOLIO-88392019',
        units: 48.32,
        avg_nav: 72.40,
        current_nav: 84.15,
        invested_amount: 3500,
        current_value: 4066,
        sip_active: true,
        monthly_sip: 1000
      },
      {
        id: 'MF-002',
        fund_name: 'SBI Bluechip Fund',
        category: 'Equity • Large Cap',
        folio_number: 'FOLIO-44910283',
        units: 75.12,
        avg_nav: 66.50,
        current_nav: 74.80,
        invested_amount: 5000,
        current_value: 5619,
        sip_active: true,
        monthly_sip: 1500
      }
    ];
  });

  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem('nba_invest_orders');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [
      {
        id: 'ORD-77291',
        date: new Date(Date.now() - 86400000 * 3).toISOString(),
        instrument: 'Parag Parikh Flexi Cap Fund',
        type: 'SIP Installment',
        amount: 1000,
        status: 'EXECUTED',
        ref_no: 'MF-SIP-992102'
      },
      {
        id: 'ORD-66120',
        date: new Date(Date.now() - 86400000 * 12).toISOString(),
        instrument: 'Fixed Deposit (12 Months @ 7.25%)',
        type: 'FD Deposit',
        amount: 25000,
        status: 'ACTIVE',
        ref_no: 'FD-BK-110293'
      }
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem('nba_mf_holdings', JSON.stringify(mfHoldings));
    } catch (e) {}
  }, [mfHoldings]);

  useEffect(() => {
    try {
      localStorage.setItem('nba_invest_orders', JSON.stringify(orders));
    } catch (e) {}
  }, [orders]);

  const showToastMsg = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4500);
  };

  const loadAccounts = useCallback(() => {
    setLoading(true);
    api.getAccounts()
      .then(res => setAccounts(res.accounts || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  // Log real-time NBA FD Calculator interaction
  useEffect(() => {
    if (activeTab === 'FD & RD Deposits' || showFDModal) {
      const timer = setTimeout(() => {
        api.logEvent('FD_CALCULATOR_USED', { amount: fdAmount, tenure: fdTenure });
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [activeTab, showFDModal, fdAmount, fdTenure]);

  const tabs = ['Overview', 'Fixed Deposits', 'Recurring Deposits', 'Mutual Funds', 'My Investments', 'Orders'];

  // Derived Account Categories
  const fdAccounts = accounts.filter(a => a.account_type === 'FD');
  const activeFDs = fdAccounts.filter(a => a.status !== 'CLOSED' && Number(a.balance) > 0);
  const rdAccounts = accounts.filter(a => a.account_type === 'RD');
  const activeRDs = rdAccounts.filter(a => a.status !== 'CLOSED' && Number(a.balance) > 0);
  const savingsAcc = accounts.find(a => a.account_type === 'SAVINGS');
  const savingsBalance = savingsAcc ? Number(savingsAcc.balance) : 0;

  const totalFDVal = activeFDs.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
  const totalRDVal = activeRDs.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
  const totalMFInvested = mfHoldings.reduce((sum, h) => sum + (Number(h.invested_amount) || 0), 0);
  const totalMFCurrent = mfHoldings.reduce((sum, h) => sum + (Number(h.current_value) || 0), 0);

  const totalPortfolioValue = totalFDVal + totalRDVal + totalMFCurrent;
  const totalInvestedPrincipal = totalFDVal + totalRDVal + totalMFInvested;
  const totalPortfolioGains = totalPortfolioValue - totalInvestedPrincipal;
  const totalGainsPct = totalInvestedPrincipal > 0 ? ((totalPortfolioGains / totalInvestedPrincipal) * 100).toFixed(1) : '0.0';

  // Interest Rates Mapping
  const fdRateMap = { 6: 6.50, 12: 7.25, 24: 7.35, 36: 7.50, 60: 7.10 };
  const currentFDRate = fdRateMap[fdTenure] || 7.25;
  const estFDMaturity = Math.round(Number(fdAmount || 0) * (1 + (currentFDRate / 100 * (Number(fdTenure) / 12))));
  const estFDInterest = estFDMaturity - Number(fdAmount || 0);

  const rdRate = 7.40;
  const totalRDDeposit = Number(rdAmount || 0) * Number(rdTenure);
  const estRDInterest = Math.round(totalRDDeposit * (rdRate / 100 * (Number(rdTenure) / 24)));
  const estRDMaturity = totalRDDeposit + estRDInterest;

  // Mutual Funds catalog
  const fundsCatalog = [
    {
      id: 'FND-1',
      name: 'Parag Parikh Flexi Cap Fund',
      category: 'Flexi Cap',
      amc: 'PPFAS Mutual Fund',
      risk: 'Very High Risk',
      rating: 5,
      nav: 84.15,
      ret1y: 26.4,
      ret3y: 21.8,
      minSip: 1000,
      aum: '₹68,450 Cr',
      accent: c.purple
    },
    {
      id: 'FND-2',
      name: 'SBI Bluechip Fund',
      category: 'Large Cap',
      amc: 'SBI Mutual Fund',
      risk: 'Moderate Risk',
      rating: 4,
      nav: 74.80,
      ret1y: 19.2,
      ret3y: 17.5,
      minSip: 500,
      aum: '₹44,120 Cr',
      accent: c.primary
    },
    {
      id: 'FND-3',
      name: 'Mirae Asset Large & Midcap Fund',
      category: 'Large & Midcap',
      amc: 'Mirae Asset Global',
      risk: 'High Risk',
      rating: 5,
      nav: 128.50,
      ret1y: 28.1,
      ret3y: 23.4,
      minSip: 1000,
      aum: '₹37,900 Cr',
      accent: c.amber
    },
    {
      id: 'FND-4',
      name: 'Nippon India Small Cap Fund',
      category: 'Small Cap',
      amc: 'Nippon India MF',
      risk: 'Very High Risk',
      rating: 5,
      nav: 162.30,
      ret1y: 35.8,
      ret3y: 29.2,
      minSip: 1000,
      aum: '₹55,200 Cr',
      accent: c.red
    },
    {
      id: 'FND-5',
      name: 'HDFC Balanced Advantage Fund',
      category: 'Balanced Advantage',
      amc: 'HDFC Mutual Fund',
      risk: 'Moderate Risk',
      rating: 4,
      nav: 462.10,
      ret1y: 21.5,
      ret3y: 18.9,
      minSip: 500,
      aum: '₹82,400 Cr',
      accent: c.green
    },
    {
      id: 'FND-6',
      name: 'Quant Tax Plan (ELSS 80C)',
      category: 'Tax Saver',
      amc: 'Quant Mutual Fund',
      risk: 'High Risk',
      rating: 5,
      nav: 338.90,
      ret1y: 31.4,
      ret3y: 24.6,
      minSip: 500,
      aum: '₹10,500 Cr',
      accent: '#0284c7'
    }
  ];

  const filteredFunds = mfCategoryFilter === 'All' 
    ? fundsCatalog 
    : fundsCatalog.filter(f => f.category.toLowerCase().includes(mfCategoryFilter.toLowerCase()));

  // Handlers
  const handleCreateFD = async (e) => {
    e.preventDefault();
    if (!fdAmount || Number(fdAmount) < 1000) {
      showToastMsg('Minimum FD amount is ₹1,000', 'error');
      return;
    }
    if (Number(fdAmount) > savingsBalance) {
      showToastMsg(`Insufficient balance. Savings account has ₹${savingsBalance.toLocaleString('en-IN')}`, 'error');
      return;
    }

    setSubmittingFD(true);
    try {
      const res = await api.openFD({
        amount: Number(fdAmount),
        tenure_months: Number(fdTenure),
        rate: currentFDRate
      });
      showToastMsg(res.message || 'Fixed Deposit created successfully!');
      setShowFDModal(false);
      loadAccounts();

      const newOrder = {
        id: `ORD-${Math.floor(10000 + Math.random() * 90000)}`,
        date: new Date().toISOString(),
        instrument: `Fixed Deposit (${fdTenure} Mos @ ${currentFDRate}%)`,
        type: 'FD Deposit',
        amount: Number(fdAmount),
        status: 'ACTIVE',
        ref_no: res.account_number || `FD-${Date.now().toString().slice(-6)}`
      };
      setOrders(prev => [newOrder, ...prev]);
    } catch (err) {
      showToastMsg(err.message || 'Failed to create Fixed Deposit', 'error');
    } finally {
      setSubmittingFD(false);
    }
  };

  const handleBreakFD = async () => {
    if (!selectedFDForBreak) return;
    setBreakingFD(true);
    try {
      const res = await api.breakFD(selectedFDForBreak.id);
      showToastMsg(res.message || `FD liquidated. ₹${Number(selectedFDForBreak.balance).toLocaleString('en-IN')} credited to savings!`);
      setShowBreakModal(false);
      setSelectedFDForBreak(null);
      loadAccounts();

      const newOrder = {
        id: `ORD-${Math.floor(10000 + Math.random() * 90000)}`,
        date: new Date().toISOString(),
        instrument: `FD Liquidation (${selectedFDForBreak.account_number})`,
        type: 'FD Premature Closure',
        amount: Number(selectedFDForBreak.balance),
        status: 'CLOSED',
        ref_no: `LIQ-${Date.now().toString().slice(-6)}`
      };
      setOrders(prev => [newOrder, ...prev]);
    } catch (err) {
      showToastMsg(err.message || 'Failed to liquidate FD', 'error');
    } finally {
      setBreakingFD(false);
    }
  };

  const handleCreateRD = async (e) => {
    e.preventDefault();
    if (!rdAmount || Number(rdAmount) < 500) {
      showToastMsg('Minimum RD monthly installment is ₹500', 'error');
      return;
    }
    if (Number(rdAmount) > savingsBalance) {
      showToastMsg(`Insufficient balance for 1st installment (Available: ₹${savingsBalance.toLocaleString('en-IN')})`, 'error');
      return;
    }

    setSubmittingRD(true);
    try {
      const res = await api.openRD({
        monthly_installment: Number(rdAmount),
        tenure_months: Number(rdTenure),
        rate: rdRate
      });
      showToastMsg(res.message || 'Recurring Deposit started successfully!');
      setShowRDModal(false);
      loadAccounts();

      const newOrder = {
        id: `ORD-${Math.floor(10000 + Math.random() * 90000)}`,
        date: new Date().toISOString(),
        instrument: `Recurring Deposit (₹${rdAmount}/mo for ${rdTenure} Mos)`,
        type: 'RD 1st Installment',
        amount: Number(rdAmount),
        status: 'ACTIVE',
        ref_no: res.account_number || `RD-${Date.now().toString().slice(-6)}`
      };
      setOrders(prev => [newOrder, ...prev]);
    } catch (err) {
      showToastMsg(err.message || 'Failed to start Recurring Deposit', 'error');
    } finally {
      setSubmittingRD(false);
    }
  };

  const handleMFOrder = async (e) => {
    e.preventDefault();
    if (!selectedFund) return;
    if (!mfAmount || Number(mfAmount) < (selectedFund.minSip || 500)) {
      showToastMsg(`Minimum investment is ₹${(selectedFund.minSip || 500).toLocaleString('en-IN')}`, 'error');
      return;
    }
    if (Number(mfAmount) > savingsBalance) {
      showToastMsg(`Insufficient balance in savings account (Available: ₹${savingsBalance.toLocaleString('en-IN')})`, 'error');
      return;
    }

    setSubmittingMF(true);
    try {
      const res = await api.orderMF({
        fund_name: selectedFund.name,
        category: selectedFund.category,
        order_type: mfOrderType,
        amount: Number(mfAmount),
        sip_date: mfOrderType === 'SIP' ? mfSipDate : null
      });

      showToastMsg(res.message || 'Investment order executed successfully!');
      setShowMFModal(false);
      loadAccounts();

      // Add to holdings
      const existingIdx = mfHoldings.findIndex(h => h.fund_name === selectedFund.name);
      const units = Number(res.units_allotted) || Math.round((Number(mfAmount) / selectedFund.nav) * 1000) / 1000;

      if (existingIdx >= 0) {
        const updated = [...mfHoldings];
        const prev = updated[existingIdx];
        const newUnits = Number(prev.units) + units;
        const newInvested = Number(prev.invested_amount) + Number(mfAmount);
        const newCurrent = Math.round(newUnits * selectedFund.nav);
        updated[existingIdx] = {
          ...prev,
          units: newUnits,
          invested_amount: newInvested,
          current_value: newCurrent,
          sip_active: mfOrderType === 'SIP' ? true : prev.sip_active
        };
        setMfHoldings(updated);
      } else {
        const newHolding = {
          id: `MF-${Date.now().toString().slice(-4)}`,
          fund_name: selectedFund.name,
          category: selectedFund.category,
          folio_number: res.folio_number || `FOLIO-${Math.floor(10000000 + Math.random() * 90000000)}`,
          units: units,
          avg_nav: selectedFund.nav,
          current_nav: selectedFund.nav,
          invested_amount: Number(mfAmount),
          current_value: Number(mfAmount),
          sip_active: mfOrderType === 'SIP',
          monthly_sip: mfOrderType === 'SIP' ? Number(mfAmount) : 0
        };
        setMfHoldings(prev => [newHolding, ...prev]);
      }

      // Add to orders
      const newOrder = {
        id: `ORD-${Math.floor(10000 + Math.random() * 90000)}`,
        date: new Date().toISOString(),
        instrument: selectedFund.name,
        type: mfOrderType === 'SIP' ? `SIP (${mfSipDate} of month)` : 'Lumpsum Purchase',
        amount: Number(mfAmount),
        status: 'ALLOCATED',
        ref_no: res.order_ref || `MF-ORD-${Date.now().toString().slice(-6)}`
      };
      setOrders(prev => [newOrder, ...prev]);

    } catch (err) {
      showToastMsg(err.message || 'Failed to place mutual fund order', 'error');
    } finally {
      setSubmittingMF(false);
    }
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', paddingBottom: 60 }}>
      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: 24,
          right: 24,
          zIndex: 9999,
          background: toast.type === 'error' ? c.red : c.green,
          color: '#fff',
          padding: '14px 22px',
          borderRadius: 12,
          fontWeight: 700,
          fontSize: 14,
          boxShadow: '0 8px 30px rgba(0,0,0,0.25)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          animation: 'fadeIn 0.25s ease'
        }}>
          <span>{toast.type === 'error' ? '⚠️' : '✅'}</span>
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header Banner */}
      <div style={{
        ...sxCard,
        background: `linear-gradient(135deg, ${c.primaryDark} 0%, #1e1b4b 60%, #312e81 100%)`,
        color: '#fff',
        marginBottom: 24,
        padding: '30px 32px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute',
          right: -40,
          top: -40,
          width: 260,
          height: 260,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(147, 51, 234, 0.25) 0%, rgba(255,255,255,0) 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 20, position: 'relative', zIndex: 1 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1.5, color: '#a5b4fc', fontWeight: 800 }}>
                Wealth & Investments
              </span>
              <span style={{ background: 'rgba(52, 211, 153, 0.2)', color: '#34d399', fontSize: 11, fontWeight: 800, padding: '3px 9px', borderRadius: 20, border: '1px solid rgba(52, 211, 153, 0.3)' }}>
                Portfolio Active
              </span>
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 900, margin: '0 0 10px 0', letterSpacing: -0.5 }}>
              Smart Wealth Engine
            </h1>
            <p style={{ margin: 0, color: '#c7d2fe', fontSize: 14, maxWidth: 550, lineHeight: 1.5 }}>
              Compound your savings with high-yield Fixed Deposits up to 7.75%, automated Recurring Deposits, and curated Mutual Funds.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => setShowFDModal(true)}
              style={{
                background: `linear-gradient(135deg, ${c.amber}, #d97706)`,
                color: '#fff',
                border: 'none',
                padding: '12px 18px',
                borderRadius: 12,
                fontWeight: 800,
                fontSize: 13,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 4px 14px rgba(217, 119, 6, 0.35)'
              }}>
              <span>+</span> New Fixed Deposit
            </button>
            <button
              onClick={() => setShowRDModal(true)}
              style={{
                background: 'rgba(255,255,255,0.15)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.25)',
                backdropFilter: 'blur(8px)',
                padding: '12px 18px',
                borderRadius: 12,
                fontWeight: 800,
                fontSize: 13,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}>
              <span>+</span> Start RD
            </button>
            <button
              onClick={() => {
                setActiveTab('Mutual Funds');
                window.scrollTo({ top: 400, behavior: 'smooth' });
              }}
              style={{
                background: 'rgba(255,255,255,0.15)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.25)',
                backdropFilter: 'blur(8px)',
                padding: '12px 18px',
                borderRadius: 12,
                fontWeight: 800,
                fontSize: 13,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}>
              <span>📈</span> Explore Funds
            </button>
          </div>
        </div>

        {/* Portfolio Mini Ticker */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 16,
          marginTop: 24,
          paddingTop: 20,
          borderTop: '1px solid rgba(255,255,255,0.12)'
        }}>
          <div>
            <div style={{ fontSize: 12, color: '#a5b4fc', fontWeight: 600 }}>Total Portfolio Value</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: '#fff', marginTop: 2 }}>
              ₹{totalPortfolioValue.toLocaleString('en-IN')}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#a5b4fc', fontWeight: 600 }}>Total Invested Principal</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: '#e0e7ff', marginTop: 2 }}>
              ₹{totalInvestedPrincipal.toLocaleString('en-IN')}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#a5b4fc', fontWeight: 600 }}>Total Returns / Accrued</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: totalPortfolioGains >= 0 ? '#34d399' : '#f87171', marginTop: 2 }}>
              +{totalGainsPct}% (₹{Math.max(0, totalPortfolioGains).toLocaleString('en-IN')})
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#a5b4fc', fontWeight: 600 }}>Linked Savings Balance</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: '#fbbf24', marginTop: 2 }}>
              ₹{savingsBalance.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div style={{
        display: 'flex',
        gap: 8,
        background: '#f1f5f9',
        padding: 6,
        borderRadius: 14,
        marginBottom: 24,
        overflowX: 'auto'
      }}>
        {tabs.map(t => {
          const isActive = activeTab === t;
          let badgeCount = null;
          if (t === 'Fixed Deposits') badgeCount = activeFDs.length;
          if (t === 'Recurring Deposits') badgeCount = activeRDs.length;
          if (t === 'My Investments') badgeCount = mfHoldings.length;
          if (t === 'Orders') badgeCount = orders.length;

          return (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              style={{
                background: isActive ? '#fff' : 'transparent',
                color: isActive ? c.primaryDark : c.gray600,
                border: 'none',
                padding: '10px 18px',
                borderRadius: 10,
                fontWeight: isActive ? 800 : 600,
                fontSize: 13,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                boxShadow: isActive ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
                transition: 'all 0.15s ease',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}>
              <span>{t}</span>
              {badgeCount !== null && badgeCount > 0 && (
                <span style={{
                  background: isActive ? c.primaryLight : '#e2e8f0',
                  color: isActive ? c.primaryDark : c.gray600,
                  fontSize: 11,
                  fontWeight: 800,
                  padding: '2px 7px',
                  borderRadius: 10
                }}>
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT: 1. OVERVIEW */}
      {activeTab === 'Overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Asset Allocation & Top Highlights Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
            {/* Allocation Breakdown */}
            <div style={{ ...sxCard, padding: 24 }}>
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 16px 0', color: c.gray900 }}>
                Asset Allocation
              </h3>
              
              {/* Multi-segment Progress Bar */}
              <div style={{ height: 14, borderRadius: 8, background: '#e2e8f0', display: 'flex', overflow: 'hidden', marginBottom: 16 }}>
                <div style={{
                  width: `${totalPortfolioValue > 0 ? (totalFDVal / totalPortfolioValue) * 100 : 40}%`,
                  background: c.amber,
                  transition: 'width 0.4s ease'
                }} title="Fixed Deposits" />
                <div style={{
                  width: `${totalPortfolioValue > 0 ? (totalRDVal / totalPortfolioValue) * 100 : 20}%`,
                  background: c.green,
                  transition: 'width 0.4s ease'
                }} title="Recurring Deposits" />
                <div style={{
                  width: `${totalPortfolioValue > 0 ? (totalMFCurrent / totalPortfolioValue) * 100 : 40}%`,
                  background: c.purple,
                  transition: 'width 0.4s ease'
                }} title="Mutual Funds" />
              </div>

              {/* Legend & Details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: c.amber }} />
                    <span style={{ fontWeight: 600, color: c.gray700 }}>Fixed Deposits (FD)</span>
                  </div>
                  <div style={{ fontWeight: 800, color: c.gray900 }}>
                    ₹{totalFDVal.toLocaleString('en-IN')} <span style={{ color: c.gray500, fontWeight: 500 }}>({totalPortfolioValue > 0 ? ((totalFDVal / totalPortfolioValue) * 100).toFixed(0) : 0}%)</span>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: c.green }} />
                    <span style={{ fontWeight: 600, color: c.gray700 }}>Recurring Deposits (RD)</span>
                  </div>
                  <div style={{ fontWeight: 800, color: c.gray900 }}>
                    ₹{totalRDVal.toLocaleString('en-IN')} <span style={{ color: c.gray500, fontWeight: 500 }}>({totalPortfolioValue > 0 ? ((totalRDVal / totalPortfolioValue) * 100).toFixed(0) : 0}%)</span>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: c.purple }} />
                    <span style={{ fontWeight: 600, color: c.gray700 }}>Mutual Funds Equity</span>
                  </div>
                  <div style={{ fontWeight: 800, color: c.gray900 }}>
                    ₹{totalMFCurrent.toLocaleString('en-IN')} <span style={{ color: c.gray500, fontWeight: 500 }}>({totalPortfolioValue > 0 ? ((totalMFCurrent / totalPortfolioValue) * 100).toFixed(0) : 0}%)</span>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 20, paddingTop: 16, borderTop: `1px solid ${c.gray200}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: c.gray600 }}>Need portfolio rebalancing?</span>
                <button
                  onClick={() => setShowFDModal(true)}
                  style={{ background: 'none', border: 'none', color: c.primary, fontWeight: 800, fontSize: 12, cursor: 'pointer', padding: 0 }}>
                  Rebalance with FD →
                </button>
              </div>
            </div>

            {/* Guaranteed Returns Banner */}
            <div style={{
              ...sxCard,
              padding: 24,
              background: 'linear-gradient(135deg, #fef3c7 0%, #fffbeb 100%)',
              border: '1px solid #fde68a',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span style={{ background: '#f59e0b', color: '#fff', fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 6 }}>
                    LIMITED PERIOD
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#92400e' }}>
                    Special Monsoon Rate
                  </span>
                </div>
                <h3 style={{ fontSize: 20, fontWeight: 900, color: '#78350f', margin: '0 0 8px 0' }}>
                  7.50% p.a. on 36 Months FD
                </h3>
                <p style={{ fontSize: 13, color: '#92400e', margin: '0 0 16px 0', lineHeight: 1.5 }}>
                  Lock in sovereign-backed high rates before upcoming RBI policy revisions. Additional +0.50% for senior citizens.
                </p>
                <div style={{ background: '#fff', padding: '12px 16px', borderRadius: 12, border: '1px solid #fde68a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 11, color: c.gray600 }}>Sample ₹1,00,000 in 3Y</div>
                    <div style={{ fontSize: 16, fontWeight: 900, color: '#78350f' }}>₹1,22,500 Maturity</div>
                  </div>
                  <span style={{ color: '#059669', fontWeight: 800, fontSize: 13 }}>+₹22,500 Gain</span>
                </div>
              </div>

              <div style={{ marginTop: 20 }}>
                <button
                  onClick={() => {
                    setFdTenure(36);
                    setShowFDModal(true);
                  }}
                  style={{
                    width: '100%',
                    background: '#d97706',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 10,
                    padding: '12px',
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer'
                  }}>
                  Lock Rate at 7.50% Now →
                </button>
              </div>
            </div>
          </div>

          {/* Active Deposits Table */}
          <div style={{ ...sxCard, padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: c.gray900 }}>
                  Active Term Deposits (FD & RD)
                </h3>
                <p style={{ margin: '3px 0 0 0', fontSize: 13, color: c.gray500 }}>
                  Your fixed and recurring deposits accumulating interest
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => setShowFDModal(true)}
                  style={{
                    background: c.primaryLight,
                    color: c.primaryDark,
                    border: 'none',
                    padding: '8px 14px',
                    borderRadius: 8,
                    fontWeight: 800,
                    fontSize: 12,
                    cursor: 'pointer'
                  }}>
                  + Book FD
                </button>
                <button
                  onClick={() => setShowRDModal(true)}
                  style={{
                    background: '#ecfdf5',
                    color: '#065f46',
                    border: 'none',
                    padding: '8px 14px',
                    borderRadius: 8,
                    fontWeight: 800,
                    fontSize: 12,
                    cursor: 'pointer'
                  }}>
                  + Start RD
                </button>
              </div>
            </div>

            {loading ? (
              <div style={{ padding: 40, textAlign: 'center', color: c.gray500 }}>Loading active deposits...</div>
            ) : (activeFDs.length === 0 && activeRDs.length === 0) ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', background: '#f8fafc', borderRadius: 12, border: '1px dashed #cbd5e1' }}>
                <div style={{ fontSize: 32, marginBottom: 10 }}>🏦</div>
                <div style={{ fontWeight: 800, color: c.gray800, fontSize: 15 }}>No Active Deposits Yet</div>
                <div style={{ fontSize: 13, color: c.gray500, margin: '6px 0 16px 0' }}>
                  Put your idle savings to work with guaranteed returns up to 7.75% p.a.
                </div>
                <button
                  onClick={() => setShowFDModal(true)}
                  style={{
                    background: c.primary,
                    color: '#fff',
                    border: 'none',
                    padding: '10px 20px',
                    borderRadius: 10,
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer'
                  }}>
                  Open First Fixed Deposit
                </button>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: `2px solid ${c.gray200}`, color: c.gray500, fontSize: 12 }}>
                      <th style={{ padding: '12px 10px' }}>ACCOUNT / TYPE</th>
                      <th style={{ padding: '12px 10px' }}>PRINCIPAL / BALANCE</th>
                      <th style={{ padding: '12px 10px' }}>INTEREST RATE</th>
                      <th style={{ padding: '12px 10px' }}>EST. MATURITY</th>
                      <th style={{ padding: '12px 10px' }}>STATUS</th>
                      <th style={{ padding: '12px 10px', textAlign: 'right' }}>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeFDs.map(fd => (
                      <tr key={fd.id} style={{ borderBottom: `1px solid ${c.gray100}` }}>
                        <td style={{ padding: '14px 10px' }}>
                          <div style={{ fontWeight: 800, color: c.gray900 }}>{fd.account_number}</div>
                          <div style={{ fontSize: 11, color: c.amber, fontWeight: 700 }}>Fixed Deposit (Cumulative)</div>
                        </td>
                        <td style={{ padding: '14px 10px', fontWeight: 800, color: c.gray900 }}>
                          ₹{Number(fd.balance).toLocaleString('en-IN')}
                        </td>
                        <td style={{ padding: '14px 10px', fontWeight: 700, color: c.green }}>
                          7.25% p.a.
                        </td>
                        <td style={{ padding: '14px 10px', fontWeight: 700, color: c.gray800 }}>
                          ₹{(Number(fd.balance) * 1.0725).toFixed(0).toLocaleString('en-IN')}
                        </td>
                        <td style={{ padding: '14px 10px' }}>
                          <span style={{ background: '#ecfdf5', color: '#065f46', fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 12 }}>
                            ACTIVE
                          </span>
                        </td>
                        <td style={{ padding: '14px 10px', textAlign: 'right' }}>
                          <button
                            onClick={() => {
                              setSelectedFDForBreak(fd);
                              setShowBreakModal(true);
                            }}
                            style={{
                              background: '#fee2e2',
                              color: '#991b1b',
                              border: 'none',
                              padding: '6px 12px',
                              borderRadius: 6,
                              fontWeight: 700,
                              fontSize: 12,
                              cursor: 'pointer'
                            }}>
                            Break FD
                          </button>
                        </td>
                      </tr>
                    ))}

                    {activeRDs.map(rd => (
                      <tr key={rd.id} style={{ borderBottom: `1px solid ${c.gray100}` }}>
                        <td style={{ padding: '14px 10px' }}>
                          <div style={{ fontWeight: 800, color: c.gray900 }}>{rd.account_number}</div>
                          <div style={{ fontSize: 11, color: c.green, fontWeight: 700 }}>Recurring Deposit (Monthly)</div>
                        </td>
                        <td style={{ padding: '14px 10px', fontWeight: 800, color: c.gray900 }}>
                          ₹{Number(rd.balance).toLocaleString('en-IN')}
                        </td>
                        <td style={{ padding: '14px 10px', fontWeight: 700, color: c.green }}>
                          7.40% p.a.
                        </td>
                        <td style={{ padding: '14px 10px', fontWeight: 700, color: c.gray800 }}>
                          ₹{(Number(rd.balance) * 12 * 1.037).toFixed(0).toLocaleString('en-IN')}
                        </td>
                        <td style={{ padding: '14px 10px' }}>
                          <span style={{ background: '#ecfdf5', color: '#065f46', fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 12 }}>
                            ACTIVE
                          </span>
                        </td>
                        <td style={{ padding: '14px 10px', textAlign: 'right' }}>
                          <span style={{ fontSize: 12, color: c.gray500, fontWeight: 600 }}>Auto-debit Active</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Top Rated Mutual Funds Showcase */}
          <div style={{ ...sxCard, padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: c.gray900 }}>
                  Featured Mutual Funds
                </h3>
                <p style={{ margin: '3px 0 0 0', fontSize: 13, color: c.gray500 }}>
                  High-growth, verified funds selected by expert algorithm
                </p>
              </div>
              <button
                onClick={() => setActiveTab('Mutual Funds')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: c.primary,
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer'
                }}>
                View All {fundsCatalog.length} Funds →
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
              {fundsCatalog.slice(0, 3).map(f => (
                <div key={f.id} style={{
                  border: `1px solid ${c.gray200}`,
                  borderRadius: 14,
                  padding: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  background: '#fff',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
                }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: f.accent, background: `${f.accent}15`, padding: '3px 8px', borderRadius: 6 }}>
                        {f.category}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 800, color: '#f59e0b' }}>
                        ★ {f.rating}.0
                      </span>
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 15, color: c.gray900, marginBottom: 4 }}>
                      {f.name}
                    </div>
                    <div style={{ fontSize: 12, color: c.gray500, marginBottom: 14 }}>
                      {f.amc} • {f.aum}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', background: '#f8fafc', padding: 10, borderRadius: 10, marginBottom: 14 }}>
                      <div>
                        <div style={{ fontSize: 10, color: c.gray500, fontWeight: 600 }}>3Y CAGR</div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: c.green }}>+{f.ret3y}%</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 10, color: c.gray500, fontWeight: 600 }}>1Y Return</div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: c.gray800 }}>+{f.ret1y}%</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 10, color: c.gray500, fontWeight: 600 }}>Min SIP</div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: c.gray800 }}>₹{f.minSip}</div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      onClick={() => {
                        setSelectedFund(f);
                        setMfOrderType('SIP');
                        setMfAmount(f.minSip * 2);
                        setShowMFModal(true);
                      }}
                      style={{
                        flex: 1,
                        background: c.primary,
                        color: '#fff',
                        border: 'none',
                        padding: '9px',
                        borderRadius: 8,
                        fontWeight: 800,
                        fontSize: 12,
                        cursor: 'pointer'
                      }}>
                      Start SIP
                    </button>
                    <button
                      onClick={() => {
                        setSelectedFund(f);
                        setMfOrderType('Lumpsum');
                        setMfAmount(5000);
                        setShowMFModal(true);
                      }}
                      style={{
                        background: '#f1f5f9',
                        color: c.gray800,
                        border: 'none',
                        padding: '9px 12px',
                        borderRadius: 8,
                        fontWeight: 700,
                        fontSize: 12,
                        cursor: 'pointer'
                      }}>
                      Lumpsum
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 2. FIXED DEPOSITS */}
      {activeTab === 'Fixed Deposits' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* FD Stats & Calculator Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
            {/* Interactive FD Calculator */}
            <div style={{ ...sxCard, padding: 24 }}>
              <h3 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 16px 0', color: c.gray900 }}>
                Fixed Deposit Calculator
              </h3>

              {/* Deposit Amount Slider */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700 }}>Deposit Amount</label>
                  <span style={{ fontSize: 14, fontWeight: 800, color: c.primaryDark }}>₹{Number(fdAmount).toLocaleString('en-IN')}</span>
                </div>
                <input
                  type="range"
                  min="5000"
                  max="1000000"
                  step="5000"
                  value={fdAmount}
                  onChange={e => setFdAmount(Number(e.target.value))}
                  style={{ width: '100%', cursor: 'pointer', accentColor: c.primary }}
                />
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  {[10000, 25000, 50000, 100000, 500000].map(amt => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setFdAmount(amt)}
                      style={{
                        background: fdAmount === amt ? c.primaryLight : '#f8fafc',
                        color: fdAmount === amt ? c.primaryDark : c.gray700,
                        border: `1px solid ${fdAmount === amt ? c.primary : '#e2e8f0'}`,
                        borderRadius: 6,
                        padding: '4px 8px',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}>
                      ₹{(amt / 1000)}k
                    </button>
                  ))}
                </div>
              </div>

              {/* Tenure Selector */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 8 }}>
                  Select Tenure & Interest Rate
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {[
                    { m: 6, rate: 6.50, label: '6 Mos' },
                    { m: 12, rate: 7.25, label: '1 Year' },
                    { m: 24, rate: 7.35, label: '2 Years' },
                    { m: 36, rate: 7.50, label: '3 Years (Best)' },
                    { m: 60, rate: 7.10, label: '5Y (80C Tax)' }
                  ].map(t => (
                    <button
                      key={t.m}
                      type="button"
                      onClick={() => setFdTenure(t.m)}
                      style={{
                        background: fdTenure === t.m ? '#eff6ff' : '#fff',
                        border: `2px solid ${fdTenure === t.m ? c.primary : '#e2e8f0'}`,
                        borderRadius: 10,
                        padding: '10px 8px',
                        textAlign: 'center',
                        cursor: 'pointer'
                      }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: fdTenure === t.m ? c.primaryDark : c.gray800 }}>
                        {t.label}
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: c.green, marginTop: 2 }}>
                        {t.rate}% p.a.
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Calculation Output Box */}
              <div style={{ background: '#f8fafc', borderRadius: 12, padding: 16, border: `1px solid ${c.gray200}`, marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12, color: c.gray600 }}>Principal Amount</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: c.gray900 }}>₹{Number(fdAmount).toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12, color: c.gray600 }}>Interest Earned ({currentFDRate}% p.a.)</span>
                  <span style={{ fontSize: 13, fontWeight: 800, color: c.green }}>+₹{estFDInterest.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: `1px dashed ${c.gray300}` }}>
                  <span style={{ fontSize: 13, fontWeight: 800, color: c.gray800 }}>Total Maturity Amount</span>
                  <span style={{ fontSize: 16, fontWeight: 900, color: c.primaryDark }}>₹{estFDMaturity.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <button
                onClick={() => setShowFDModal(true)}
                style={{
                  width: '100%',
                  background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 12,
                  padding: '13px',
                  fontWeight: 800,
                  fontSize: 14,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(37, 99, 235, 0.25)'
                }}>
                Book This Fixed Deposit Now →
              </button>
            </div>

            {/* FD Features & Benefits */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ ...sxCard, padding: 22, background: '#f8fafc' }}>
                <h4 style={{ fontSize: 15, fontWeight: 800, margin: '0 0 12px 0', color: c.gray900 }}>
                  Why Book Fixed Deposits with Us?
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13, color: c.gray700 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ color: c.green, fontSize: 16 }}>✓</span>
                    <div>
                      <strong>Guaranteed DICGC Insurance:</strong> Your principal and interest are insured up to ₹5,00,000 under RBI guidelines.
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ color: c.green, fontSize: 16 }}>✓</span>
                    <div>
                      <strong>Instant Liquidity / Premature Withdrawal:</strong> Break your FD in 1-click anytime with funds credited instantly back to your savings account.
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ color: c.green, fontSize: 16 }}>✓</span>
                    <div>
                      <strong>Loan Against FD:</strong> Avail instant overdraft loan up to 90% of your deposit value at only 1% above FD rate.
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ ...sxCard, padding: 22, border: '1px solid #c7d2fe', background: '#eff6ff' }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: c.primary, textTransform: 'uppercase', marginBottom: 4 }}>
                  Senior Citizen Privilege
                </div>
                <div style={{ fontSize: 16, fontWeight: 900, color: c.primaryDark, marginBottom: 4 }}>
                  Additional 0.50% p.a.
                </div>
                <div style={{ fontSize: 12, color: c.gray600, lineHeight: 1.4 }}>
                  Individuals aged 60 and above automatically qualify for preferential rates on all tenures up to 8.00% p.a.
                </div>
              </div>
            </div>
          </div>

          {/* Active FDs List */}
          <div style={{ ...sxCard, padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: c.gray900 }}>
                My Fixed Deposit Accounts ({activeFDs.length})
              </h3>
              <button
                onClick={() => setShowFDModal(true)}
                style={{
                  background: c.primary,
                  color: '#fff',
                  border: 'none',
                  padding: '8px 14px',
                  borderRadius: 8,
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: 'pointer'
                }}>
                + Book New FD
              </button>
            </div>

            {activeFDs.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: c.gray500, background: '#f8fafc', borderRadius: 12 }}>
                No active fixed deposits found. Use the calculator above to book your first FD!
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
                {activeFDs.map(fd => (
                  <div key={fd.id} style={{
                    border: `1px solid ${c.gray200}`,
                    borderRadius: 14,
                    padding: 18,
                    background: '#fff',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 15, color: c.gray900 }}>{fd.account_number}</div>
                        <div style={{ fontSize: 11, color: c.gray500 }}>Regular Cumulative FD</div>
                      </div>
                      <span style={{ background: '#ecfdf5', color: '#065f46', fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 12 }}>
                        ACTIVE
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, background: '#f8fafc', padding: 12, borderRadius: 10, marginBottom: 14 }}>
                      <div>
                        <div style={{ fontSize: 11, color: c.gray500, fontWeight: 600 }}>Deposit Amount</div>
                        <div style={{ fontSize: 15, fontWeight: 900, color: c.gray900 }}>₹{Number(fd.balance).toLocaleString('en-IN')}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: c.gray500, fontWeight: 600 }}>Interest Rate</div>
                        <div style={{ fontSize: 15, fontWeight: 900, color: c.green }}>7.25% p.a.</div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontSize: 12, color: c.gray600 }}>
                        Est. Maturity: <strong style={{ color: c.gray900 }}>₹{(Number(fd.balance) * 1.0725).toFixed(0).toLocaleString('en-IN')}</strong>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedFDForBreak(fd);
                          setShowBreakModal(true);
                        }}
                        style={{
                          background: '#fee2e2',
                          color: '#991b1b',
                          border: 'none',
                          padding: '7px 12px',
                          borderRadius: 8,
                          fontWeight: 700,
                          fontSize: 12,
                          cursor: 'pointer'
                        }}>
                        Break FD
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 3. RECURRING DEPOSITS */}
      {activeTab === 'Recurring Deposits' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* RD Calculator Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
            {/* Interactive RD Calculator */}
            <div style={{ ...sxCard, padding: 24 }}>
              <h3 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 16px 0', color: c.gray900 }}>
                Recurring Deposit (RD) Calculator
              </h3>

              <div style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700 }}>Monthly Installment</label>
                  <span style={{ fontSize: 14, fontWeight: 800, color: c.primaryDark }}>₹{Number(rdAmount).toLocaleString('en-IN')}/mo</span>
                </div>
                <input
                  type="range"
                  min="500"
                  max="50000"
                  step="500"
                  value={rdAmount}
                  onChange={e => setRdAmount(Number(e.target.value))}
                  style={{ width: '100%', cursor: 'pointer', accentColor: c.green }}
                />
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  {[1000, 2000, 5000, 10000, 20000].map(amt => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setRdAmount(amt)}
                      style={{
                        background: rdAmount === amt ? '#ecfdf5' : '#f8fafc',
                        color: rdAmount === amt ? '#065f46' : c.gray700,
                        border: `1px solid ${rdAmount === amt ? c.green : '#e2e8f0'}`,
                        borderRadius: 6,
                        padding: '4px 8px',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}>
                      ₹{amt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tenure Selection */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 8 }}>
                  Deposit Tenure
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                  {[
                    { m: 12, label: '1 Year' },
                    { m: 24, label: '2 Years' },
                    { m: 36, label: '3 Years' },
                    { m: 60, label: '5 Years' }
                  ].map(t => (
                    <button
                      key={t.m}
                      type="button"
                      onClick={() => setRdTenure(t.m)}
                      style={{
                        background: rdTenure === t.m ? '#ecfdf5' : '#fff',
                        border: `2px solid ${rdTenure === t.m ? c.green : '#e2e8f0'}`,
                        borderRadius: 10,
                        padding: '10px 8px',
                        textAlign: 'center',
                        cursor: 'pointer'
                      }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: rdTenure === t.m ? '#065f46' : c.gray800 }}>
                        {t.label}
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: c.green, marginTop: 2 }}>
                        {rdRate}% p.a.
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* RD Results */}
              <div style={{ background: '#f8fafc', borderRadius: 12, padding: 16, border: `1px solid ${c.gray200}`, marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12, color: c.gray600 }}>Total Deposits ({rdTenure} installments)</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: c.gray900 }}>₹{totalRDDeposit.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12, color: c.gray600 }}>Est. Interest at {rdRate}% p.a.</span>
                  <span style={{ fontSize: 13, fontWeight: 800, color: c.green }}>+₹{estRDInterest.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: `1px dashed ${c.gray300}` }}>
                  <span style={{ fontSize: 13, fontWeight: 800, color: c.gray800 }}>Projected Maturity Value</span>
                  <span style={{ fontSize: 16, fontWeight: 900, color: '#065f46' }}>₹{estRDMaturity.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <button
                onClick={() => setShowRDModal(true)}
                style={{
                  width: '100%',
                  background: `linear-gradient(135deg, ${c.green}, #059669)`,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 12,
                  padding: '13px',
                  fontWeight: 800,
                  fontSize: 14,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(16, 185, 129, 0.25)'
                }}>
                Start Monthly RD of ₹{rdAmount} →
              </button>
            </div>

            {/* RD Details & Rules */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ ...sxCard, padding: 22, background: '#f8fafc' }}>
                <h4 style={{ fontSize: 15, fontWeight: 800, margin: '0 0 12px 0', color: c.gray900 }}>
                  Smart Recurring Deposit Benefits
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13, color: c.gray700 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ color: c.green, fontSize: 16 }}>✓</span>
                    <div>
                      <strong>Automated Monthly Savings:</strong> Scheduled direct debit from your savings account on the same day every month.
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ color: c.green, fontSize: 16 }}>✓</span>
                    <div>
                      <strong>Zero Penalty on Missed Installment:</strong> Grace period of 15 days without any penalty charges.
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ color: c.green, fontSize: 16 }}>✓</span>
                    <div>
                      <strong>Quarterly Compounding:</strong> Interest compounds every 3 months for maximum wealth accumulation.
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ ...sxCard, padding: 22, border: '1px solid #bbf7d0', background: '#f0fdf4' }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#166534', textTransform: 'uppercase', marginBottom: 4 }}>
                  Goal-Based Planning
                </div>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#14532d', marginBottom: 6 }}>
                  Vacation, Emergency, or Festival Fund
                </div>
                <div style={{ fontSize: 12, color: '#15803d', lineHeight: 1.4 }}>
                  Small disciplined monthly savings grow into substantial lump-sums with zero market risk.
                </div>
              </div>
            </div>
          </div>

          {/* Active RDs List */}
          <div style={{ ...sxCard, padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: c.gray900 }}>
                My Recurring Deposits ({activeRDs.length})
              </h3>
              <button
                onClick={() => setShowRDModal(true)}
                style={{
                  background: c.green,
                  color: '#fff',
                  border: 'none',
                  padding: '8px 14px',
                  borderRadius: 8,
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: 'pointer'
                }}>
                + Start New RD
              </button>
            </div>

            {activeRDs.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: c.gray500, background: '#f8fafc', borderRadius: 12 }}>
                No active recurring deposits. Start disciplined monthly savings today!
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
                {activeRDs.map(rd => (
                  <div key={rd.id} style={{
                    border: `1px solid ${c.gray200}`,
                    borderRadius: 14,
                    padding: 18,
                    background: '#fff',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 15, color: c.gray900 }}>{rd.account_number}</div>
                        <div style={{ fontSize: 11, color: c.gray500 }}>Automated Monthly RD</div>
                      </div>
                      <span style={{ background: '#ecfdf5', color: '#065f46', fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 12 }}>
                        ACTIVE
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, background: '#f8fafc', padding: 12, borderRadius: 10, marginBottom: 14 }}>
                      <div>
                        <div style={{ fontSize: 11, color: c.gray500, fontWeight: 600 }}>Installment Paid</div>
                        <div style={{ fontSize: 15, fontWeight: 900, color: c.gray900 }}>₹{Number(rd.balance).toLocaleString('en-IN')}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: c.gray500, fontWeight: 600 }}>Interest Rate</div>
                        <div style={{ fontSize: 15, fontWeight: 900, color: c.green }}>7.40% p.a.</div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                      <span style={{ color: c.gray600 }}>Tenure: <strong>12 Months</strong></span>
                      <span style={{ color: c.green, fontWeight: 700 }}>Auto-debit On</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 4. MUTUAL FUNDS */}
      {activeTab === 'Mutual Funds' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Filter Bar & Search */}
          <div style={{ ...sxCard, padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
              {['All', 'Flexi Cap', 'Large Cap', 'Small Cap', 'Balanced Advantage', 'Tax Saver'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setMfCategoryFilter(cat)}
                  style={{
                    background: mfCategoryFilter === cat ? c.primaryDark : '#f1f5f9',
                    color: mfCategoryFilter === cat ? '#fff' : c.gray700,
                    border: 'none',
                    padding: '8px 14px',
                    borderRadius: 8,
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}>
                  {cat}
                </button>
              ))}
            </div>
            <div style={{ fontSize: 13, color: c.gray500 }}>
              Showing <strong>{filteredFunds.length}</strong> top-rated mutual funds
            </div>
          </div>

          {/* Funds Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
            {filteredFunds.map(f => (
              <div key={f.id} style={{
                ...sxCard,
                padding: 22,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: `1px solid ${c.gray200}`,
                position: 'relative'
              }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, color: f.accent, background: `${f.accent}15`, padding: '4px 9px', borderRadius: 6 }}>
                      {f.category}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: 3 }}>
                      ★ {f.rating}.0 <span style={{ fontSize: 10, color: c.gray400 }}>Rating</span>
                    </span>
                  </div>

                  <h3 style={{ fontSize: 16, fontWeight: 800, color: c.gray900, margin: '0 0 4px 0' }}>
                    {f.name}
                  </h3>
                  <div style={{ fontSize: 12, color: c.gray500, marginBottom: 16 }}>
                    {f.amc} • AUM: {f.aum} • {f.risk}
                  </div>

                  {/* Returns & NAV Matrix */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, background: '#f8fafc', padding: 12, borderRadius: 10, marginBottom: 16, textAlign: 'center' }}>
                    <div>
                      <div style={{ fontSize: 10, color: c.gray500, fontWeight: 600 }}>3Y CAGR</div>
                      <div style={{ fontSize: 16, fontWeight: 900, color: c.green, marginTop: 2 }}>+{f.ret3y}%</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: c.gray500, fontWeight: 600 }}>1Y Return</div>
                      <div style={{ fontSize: 16, fontWeight: 900, color: c.gray800, marginTop: 2 }}>+{f.ret1y}%</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: c.gray500, fontWeight: 600 }}>Current NAV</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: c.gray800, marginTop: 2 }}>₹{f.nav}</div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <button
                    onClick={() => {
                      setSelectedFund(f);
                      setMfOrderType('SIP');
                      setMfAmount(f.minSip * 2);
                      setShowMFModal(true);
                    }}
                    style={{
                      flex: 1,
                      background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
                      color: '#fff',
                      border: 'none',
                      padding: '11px',
                      borderRadius: 10,
                      fontWeight: 800,
                      fontSize: 13,
                      cursor: 'pointer',
                      boxShadow: '0 2px 8px rgba(37, 99, 235, 0.2)'
                    }}>
                    Monthly SIP (From ₹{f.minSip})
                  </button>
                  <button
                    onClick={() => {
                      setSelectedFund(f);
                      setMfOrderType('Lumpsum');
                      setMfAmount(5000);
                      setShowMFModal(true);
                    }}
                    style={{
                      background: '#f1f5f9',
                      color: c.gray800,
                      border: `1px solid ${c.gray300}`,
                      padding: '11px 16px',
                      borderRadius: 10,
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: 'pointer'
                    }}>
                    One-Time
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 5. MY INVESTMENTS */}
      {activeTab === 'My Investments' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Holdings Summary Banner */}
          <div style={{ ...sxCard, padding: 22, background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)', color: '#fff' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
              <div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>Total Invested (MF)</div>
                <div style={{ fontSize: 24, fontWeight: 900, marginTop: 2 }}>₹{totalMFInvested.toLocaleString('en-IN')}</div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>Current Portfolio Value</div>
                <div style={{ fontSize: 24, fontWeight: 900, marginTop: 2, color: '#38bdf8' }}>₹{totalMFCurrent.toLocaleString('en-IN')}</div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>Unrealized Net Profit</div>
                <div style={{ fontSize: 24, fontWeight: 900, marginTop: 2, color: '#34d399' }}>
                  +₹{(totalMFCurrent - totalMFInvested).toLocaleString('en-IN')} ({totalMFInvested > 0 ? (((totalMFCurrent - totalMFInvested) / totalMFInvested) * 100).toFixed(1) : 0}%)
                </div>
              </div>
            </div>
          </div>

          {/* Holdings Table */}
          <div style={{ ...sxCard, padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: c.gray900 }}>
                Mutual Fund Holdings ({mfHoldings.length})
              </h3>
              <button
                onClick={() => setActiveTab('Mutual Funds')}
                style={{
                  background: c.primary,
                  color: '#fff',
                  border: 'none',
                  padding: '8px 14px',
                  borderRadius: 8,
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: 'pointer'
                }}>
                + Invest More
              </button>
            </div>

            {mfHoldings.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: c.gray500 }}>No mutual fund holdings found. Explore funds and start your first SIP!</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: `2px solid ${c.gray200}`, color: c.gray500, fontSize: 12 }}>
                      <th style={{ padding: '12px 10px' }}>SCHEME / FOLIO</th>
                      <th style={{ padding: '12px 10px' }}>UNITS / NAV</th>
                      <th style={{ padding: '12px 10px' }}>INVESTED</th>
                      <th style={{ padding: '12px 10px' }}>CURRENT VALUE</th>
                      <th style={{ padding: '12px 10px' }}>RETURNS</th>
                      <th style={{ padding: '12px 10px', textAlign: 'right' }}>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mfHoldings.map(h => {
                      const returns = h.current_value - h.invested_amount;
                      const returnPct = h.invested_amount > 0 ? ((returns / h.invested_amount) * 100).toFixed(1) : '0.0';
                      return (
                        <tr key={h.id} style={{ borderBottom: `1px solid ${c.gray100}` }}>
                          <td style={{ padding: '14px 10px' }}>
                            <div style={{ fontWeight: 800, color: c.gray900 }}>{h.fund_name}</div>
                            <div style={{ fontSize: 11, color: c.gray500 }}>{h.folio_number} • {h.category}</div>
                          </td>
                          <td style={{ padding: '14px 10px' }}>
                            <div style={{ fontWeight: 700, color: c.gray800 }}>{h.units} Units</div>
                            <div style={{ fontSize: 11, color: c.gray500 }}>NAV: ₹{h.current_nav}</div>
                          </td>
                          <td style={{ padding: '14px 10px', fontWeight: 800, color: c.gray800 }}>
                            ₹{h.invested_amount.toLocaleString('en-IN')}
                          </td>
                          <td style={{ padding: '14px 10px', fontWeight: 900, color: c.primaryDark }}>
                            ₹{h.current_value.toLocaleString('en-IN')}
                          </td>
                          <td style={{ padding: '14px 10px' }}>
                            <div style={{ fontWeight: 800, color: returns >= 0 ? c.green : c.red }}>
                              {returns >= 0 ? '+' : ''}₹{returns.toLocaleString('en-IN')}
                            </div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: returns >= 0 ? c.green : c.red }}>
                              {returns >= 0 ? '+' : ''}{returnPct}%
                            </div>
                          </td>
                          <td style={{ padding: '14px 10px', textAlign: 'right' }}>
                            {h.sip_active ? (
                              <span style={{ background: '#ecfdf5', color: '#065f46', fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 12 }}>
                                SIP Active (₹{h.monthly_sip}/m)
                              </span>
                            ) : (
                              <span style={{ background: '#f1f5f9', color: c.gray600, fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 12 }}>
                                Lumpsum
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 6. ORDERS */}
      {activeTab === 'Orders' && (
        <div style={{ ...sxCard, padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: c.gray900 }}>
                Investment Orders & Transactions
              </h3>
              <p style={{ margin: '3px 0 0 0', fontSize: 13, color: c.gray500 }}>
                Real-time audit log of your FD, RD, and Mutual Fund executions
              </p>
            </div>
            <button
              onClick={loadAccounts}
              style={{
                background: '#f1f5f9',
                border: `1px solid ${c.gray300}`,
                padding: '7px 14px',
                borderRadius: 8,
                fontWeight: 700,
                fontSize: 12,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}>
              <span>🔄</span> Refresh Status
            </button>
          </div>

          {orders.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: c.gray500 }}>No orders recorded yet.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: `2px solid ${c.gray200}`, color: c.gray500, fontSize: 12 }}>
                    <th style={{ padding: '12px 10px' }}>ORDER REF / DATE</th>
                    <th style={{ padding: '12px 10px' }}>INSTRUMENT</th>
                    <th style={{ padding: '12px 10px' }}>ORDER TYPE</th>
                    <th style={{ padding: '12px 10px' }}>AMOUNT</th>
                    <th style={{ padding: '12px 10px', textAlign: 'right' }}>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(ord => (
                    <tr key={ord.id} style={{ borderBottom: `1px solid ${c.gray100}` }}>
                      <td style={{ padding: '14px 10px' }}>
                        <div style={{ fontWeight: 800, color: c.gray900 }}>{ord.ref_no || ord.id}</div>
                        <div style={{ fontSize: 11, color: c.gray500 }}>{new Date(ord.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
                      </td>
                      <td style={{ padding: '14px 10px', fontWeight: 700, color: c.gray900 }}>
                        {ord.instrument}
                      </td>
                      <td style={{ padding: '14px 10px', color: c.gray700 }}>
                        {ord.type}
                      </td>
                      <td style={{ padding: '14px 10px', fontWeight: 900, color: c.gray900 }}>
                        ₹{Number(ord.amount).toLocaleString('en-IN')}
                      </td>
                      <td style={{ padding: '14px 10px', textAlign: 'right' }}>
                        <span style={{
                          background: ord.status === 'CLOSED' ? '#fee2e2' : '#ecfdf5',
                          color: ord.status === 'CLOSED' ? '#991b1b' : '#065f46',
                          fontSize: 11,
                          fontWeight: 800,
                          padding: '3px 9px',
                          borderRadius: 12
                        }}>
                          {ord.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: OPEN FIXED DEPOSIT */}
      {showFDModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 16
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 20,
            maxWidth: 480,
            width: '100%',
            padding: 28,
            boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
            animation: 'fadeIn 0.2s ease'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 900, margin: 0, color: c.gray900 }}>Open Fixed Deposit</h3>
                <p style={{ margin: '3px 0 0 0', fontSize: 12, color: c.gray500 }}>Guaranteed returns debited from Savings Account</p>
              </div>
              <button
                onClick={() => setShowFDModal(false)}
                style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: c.gray500 }}>
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateFD}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>
                  Deposit Amount (₹)
                </label>
                <input
                  type="number"
                  min="1000"
                  step="500"
                  value={fdAmount}
                  onChange={e => setFdAmount(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: `1.5px solid ${c.gray300}`,
                    fontSize: 16,
                    fontWeight: 800,
                    color: c.gray900,
                    boxSizing: 'border-box'
                  }}
                  required
                />
                <div style={{ fontSize: 11, color: c.gray500, marginTop: 4 }}>
                  Available in Savings: <strong>₹{savingsBalance.toLocaleString('en-IN')}</strong>
                </div>
              </div>

              <div style={{ marginBottom: 18 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>
                  Tenure
                </label>
                <select
                  value={fdTenure}
                  onChange={e => setFdTenure(Number(e.target.value))}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: `1.5px solid ${c.gray300}`,
                    fontSize: 14,
                    fontWeight: 700,
                    color: c.gray800,
                    boxSizing: 'border-box'
                  }}>
                  <option value={6}>6 Months @ 6.50% p.a.</option>
                  <option value={12}>12 Months (1 Year) @ 7.25% p.a.</option>
                  <option value={24}>24 Months (2 Years) @ 7.35% p.a.</option>
                  <option value={36}>36 Months (3 Years Special) @ 7.50% p.a.</option>
                  <option value={60}>60 Months (5 Years Tax Saver) @ 7.10% p.a.</option>
                </select>
              </div>

              {/* FD Summary Box */}
              <div style={{ background: '#f8fafc', borderRadius: 12, padding: 14, border: `1px solid ${c.gray200}`, marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                  <span style={{ color: c.gray600 }}>Interest Rate</span>
                  <span style={{ fontWeight: 800, color: c.green }}>{currentFDRate}% p.a.</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                  <span style={{ color: c.gray600 }}>Accrued Interest</span>
                  <span style={{ fontWeight: 800, color: c.green }}>+₹{estFDInterest.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, paddingTop: 6, borderTop: `1px dashed ${c.gray300}` }}>
                  <span style={{ fontWeight: 800, color: c.gray800 }}>Maturity Payout</span>
                  <span style={{ fontWeight: 900, color: c.primaryDark }}>₹{estFDMaturity.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowFDModal(false)}
                  style={{
                    flex: 1,
                    background: '#f1f5f9',
                    color: c.gray700,
                    border: 'none',
                    padding: '12px',
                    borderRadius: 10,
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer'
                  }}>
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingFD || Number(fdAmount) < 1000 || Number(fdAmount) > savingsBalance}
                  style={{
                    flex: 2,
                    background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
                    color: '#fff',
                    border: 'none',
                    padding: '12px',
                    borderRadius: 10,
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: submittingFD ? 'not-allowed' : 'pointer',
                    opacity: submittingFD ? 0.7 : 1
                  }}>
                  {submittingFD ? 'Booking FD...' : `Confirm & Deposit ₹${Number(fdAmount || 0).toLocaleString('en-IN')}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: BREAK FIXED DEPOSIT */}
      {showBreakModal && selectedFDForBreak && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 16
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 20,
            maxWidth: 460,
            width: '100%',
            padding: 26,
            boxShadow: '0 20px 50px rgba(0,0,0,0.3)'
          }}>
            <div style={{ fontSize: 32, textAlign: 'center', marginBottom: 12 }}>⚠️</div>
            <h3 style={{ fontSize: 18, fontWeight: 900, textAlign: 'center', margin: '0 0 8px 0', color: c.gray900 }}>
              Premature Withdrawal / Break FD
            </h3>
            <p style={{ fontSize: 13, color: c.gray600, textAlign: 'center', margin: '0 0 18px 0', lineHeight: 1.5 }}>
              Are you sure you want to close Fixed Deposit <strong>{selectedFDForBreak.account_number}</strong>?
            </p>

            <div style={{ background: '#fef2f2', borderRadius: 12, padding: 14, border: '1px solid #fee2e2', marginBottom: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                <span style={{ color: '#991b1b' }}>Principal Amount</span>
                <span style={{ fontWeight: 800, color: '#991b1b' }}>₹{Number(selectedFDForBreak.balance).toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                <span style={{ color: '#991b1b' }}>Credited Account</span>
                <span style={{ fontWeight: 700, color: '#991b1b' }}>Savings ({savingsAcc ? savingsAcc.account_number : 'Primary'})</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, paddingTop: 6, borderTop: '1px dashed #fca5a5' }}>
                <span style={{ fontWeight: 800, color: '#7f1d1d' }}>Total Instant Payout</span>
                <span style={{ fontWeight: 900, color: '#7f1d1d' }}>₹{Number(selectedFDForBreak.balance).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  setShowBreakModal(false);
                  setSelectedFDForBreak(null);
                }}
                style={{
                  flex: 1,
                  background: '#f1f5f9',
                  color: c.gray700,
                  border: 'none',
                  padding: '12px',
                  borderRadius: 10,
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer'
                }}>
                Keep FD
              </button>
              <button
                type="button"
                onClick={handleBreakFD}
                disabled={breakingFD}
                style={{
                  flex: 1,
                  background: c.red,
                  color: '#fff',
                  border: 'none',
                  padding: '12px',
                  borderRadius: 10,
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: breakingFD ? 'not-allowed' : 'pointer',
                  opacity: breakingFD ? 0.7 : 1
                }}>
                {breakingFD ? 'Liquidating...' : 'Confirm Break FD'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: START RECURRING DEPOSIT */}
      {showRDModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 16
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 20,
            maxWidth: 480,
            width: '100%',
            padding: 28,
            boxShadow: '0 20px 50px rgba(0,0,0,0.3)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 900, margin: 0, color: c.gray900 }}>Start Recurring Deposit</h3>
                <p style={{ margin: '3px 0 0 0', fontSize: 12, color: c.gray500 }}>Monthly automated savings at 7.40% p.a.</p>
              </div>
              <button
                onClick={() => setShowRDModal(false)}
                style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: c.gray500 }}>
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRD}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>
                  Monthly Installment (₹)
                </label>
                <input
                  type="number"
                  min="500"
                  step="500"
                  value={rdAmount}
                  onChange={e => setRdAmount(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: `1.5px solid ${c.gray300}`,
                    fontSize: 16,
                    fontWeight: 800,
                    color: c.gray900,
                    boxSizing: 'border-box'
                  }}
                  required
                />
                <div style={{ fontSize: 11, color: c.gray500, marginTop: 4 }}>
                  First installment will be debited now. Balance: <strong>₹{savingsBalance.toLocaleString('en-IN')}</strong>
                </div>
              </div>

              <div style={{ marginBottom: 18 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>
                  Tenure
                </label>
                <select
                  value={rdTenure}
                  onChange={e => setRdTenure(Number(e.target.value))}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: `1.5px solid ${c.gray300}`,
                    fontSize: 14,
                    fontWeight: 700,
                    color: c.gray800,
                    boxSizing: 'border-box'
                  }}>
                  <option value={12}>12 Months (1 Year) @ 7.40% p.a.</option>
                  <option value={24}>24 Months (2 Years) @ 7.40% p.a.</option>
                  <option value={36}>36 Months (3 Years) @ 7.40% p.a.</option>
                  <option value={60}>60 Months (5 Years) @ 7.40% p.a.</option>
                </select>
              </div>

              {/* RD Calculation Box */}
              <div style={{ background: '#f8fafc', borderRadius: 12, padding: 14, border: `1px solid ${c.gray200}`, marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                  <span style={{ color: c.gray600 }}>Total Deposits ({rdTenure} × ₹{rdAmount})</span>
                  <span style={{ fontWeight: 700, color: c.gray900 }}>₹{totalRDDeposit.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                  <span style={{ color: c.gray600 }}>Interest Earned (7.40%)</span>
                  <span style={{ fontWeight: 800, color: c.green }}>+₹{estRDInterest.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, paddingTop: 6, borderTop: `1px dashed ${c.gray300}` }}>
                  <span style={{ fontWeight: 800, color: c.gray800 }}>Maturity Payout</span>
                  <span style={{ fontWeight: 900, color: '#065f46' }}>₹{estRDMaturity.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowRDModal(false)}
                  style={{
                    flex: 1,
                    background: '#f1f5f9',
                    color: c.gray700,
                    border: 'none',
                    padding: '12px',
                    borderRadius: 10,
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer'
                  }}>
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRD || Number(rdAmount) < 500 || Number(rdAmount) > savingsBalance}
                  style={{
                    flex: 2,
                    background: `linear-gradient(135deg, ${c.green}, #059669)`,
                    color: '#fff',
                    border: 'none',
                    padding: '12px',
                    borderRadius: 10,
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: submittingRD ? 'not-allowed' : 'pointer',
                    opacity: submittingRD ? 0.7 : 1
                  }}>
                  {submittingRD ? 'Starting RD...' : `Confirm & Debit ₹${Number(rdAmount || 0).toLocaleString('en-IN')}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: MUTUAL FUND ORDER (SIP / LUMPSUM) */}
      {showMFModal && selectedFund && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 16
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 20,
            maxWidth: 480,
            width: '100%',
            padding: 28,
            boxShadow: '0 20px 50px rgba(0,0,0,0.3)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 800, color: selectedFund.accent, background: `${selectedFund.accent}15`, padding: '3px 8px', borderRadius: 6 }}>
                  {selectedFund.category}
                </span>
                <h3 style={{ fontSize: 17, fontWeight: 900, margin: '6px 0 2px 0', color: c.gray900 }}>
                  {selectedFund.name}
                </h3>
                <div style={{ fontSize: 12, color: c.gray500 }}>NAV: ₹{selectedFund.nav} • 3Y Return: +{selectedFund.ret3y}%</div>
              </div>
              <button
                onClick={() => setShowMFModal(false)}
                style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: c.gray500 }}>
                ✕
              </button>
            </div>

            <form onSubmit={handleMFOrder}>
              {/* Order Type Toggle */}
              <div style={{ display: 'flex', background: '#f1f5f9', padding: 4, borderRadius: 10, marginBottom: 16 }}>
                <button
                  type="button"
                  onClick={() => setMfOrderType('SIP')}
                  style={{
                    flex: 1,
                    background: mfOrderType === 'SIP' ? '#fff' : 'transparent',
                    color: mfOrderType === 'SIP' ? c.primaryDark : c.gray600,
                    border: 'none',
                    borderRadius: 8,
                    padding: '8px',
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer',
                    boxShadow: mfOrderType === 'SIP' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none'
                  }}>
                  Monthly SIP
                </button>
                <button
                  type="button"
                  onClick={() => setMfOrderType('Lumpsum')}
                  style={{
                    flex: 1,
                    background: mfOrderType === 'Lumpsum' ? '#fff' : 'transparent',
                    color: mfOrderType === 'Lumpsum' ? c.primaryDark : c.gray600,
                    border: 'none',
                    borderRadius: 8,
                    padding: '8px',
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer',
                    boxShadow: mfOrderType === 'Lumpsum' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none'
                  }}>
                  One-Time (Lumpsum)
                </button>
              </div>

              {/* Amount Input */}
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>
                  {mfOrderType === 'SIP' ? 'Monthly SIP Amount (₹)' : 'Investment Amount (₹)'}
                </label>
                <input
                  type="number"
                  min={selectedFund.minSip || 500}
                  step="500"
                  value={mfAmount}
                  onChange={e => setMfAmount(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: `1.5px solid ${c.gray300}`,
                    fontSize: 16,
                    fontWeight: 800,
                    color: c.gray900,
                    boxSizing: 'border-box'
                  }}
                  required
                />
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  {[1000, 2000, 5000, 10000].map(amt => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setMfAmount(amt)}
                      style={{
                        background: Number(mfAmount) === amt ? c.primaryLight : '#f8fafc',
                        color: Number(mfAmount) === amt ? c.primaryDark : c.gray700,
                        border: `1px solid ${Number(mfAmount) === amt ? c.primary : '#e2e8f0'}`,
                        borderRadius: 6,
                        padding: '4px 8px',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}>
                      ₹{amt.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              </div>

              {/* SIP Monthly Debit Date */}
              {mfOrderType === 'SIP' && (
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>
                    Monthly Auto-Debit Date
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                    {['1st', '5th', '10th', '15th', '20th'].map(d => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setMfSipDate(d)}
                        style={{
                          background: mfSipDate === d ? c.primary : '#f8fafc',
                          color: mfSipDate === d ? '#fff' : c.gray800,
                          border: `1px solid ${mfSipDate === d ? c.primary : '#e2e8f0'}`,
                          borderRadius: 8,
                          padding: '8px 4px',
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}>
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Order Summary */}
              <div style={{ background: '#f8fafc', borderRadius: 12, padding: 12, border: `1px solid ${c.gray200}`, marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span style={{ color: c.gray600 }}>Units to be Allotted (approx)</span>
                  <span style={{ fontWeight: 800, color: c.gray900 }}>
                    {selectedFund.nav > 0 ? (Number(mfAmount || 0) / selectedFund.nav).toFixed(3) : 0} Units
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: c.gray600 }}>Debit From</span>
                  <span style={{ fontWeight: 700, color: c.gray900 }}>Savings Account</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowMFModal(false)}
                  style={{
                    flex: 1,
                    background: '#f1f5f9',
                    color: c.gray700,
                    border: 'none',
                    padding: '12px',
                    borderRadius: 10,
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer'
                  }}>
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingMF || Number(mfAmount) < (selectedFund.minSip || 500) || Number(mfAmount) > savingsBalance}
                  style={{
                    flex: 2,
                    background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
                    color: '#fff',
                    border: 'none',
                    padding: '12px',
                    borderRadius: 10,
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: submittingMF ? 'not-allowed' : 'pointer',
                    opacity: submittingMF ? 0.7 : 1
                  }}>
                  {submittingMF ? 'Executing...' : `Invest ₹${Number(mfAmount || 0).toLocaleString('en-IN')}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


// ─── SEND MONEY SECTION ──────────────────────────────────────────────────────

function SendMoneySection({ user, setActive }) {
  const [activeTab, setActiveTab] = useState('To Saved Payee');
  const [step, setStep] = useState(1); // 1 = Enter Details, 2 = Review & MPIN, 3 = Complete
  const [accountData, setAccountData] = useState(null);
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [recentTx, setRecentTx] = useState([]);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState(null);
  const [copiedField, setCopiedField] = useState(null);

  // Form Fields
  const [selectedPayeeIndex, setSelectedPayeeIndex] = useState(0);
  const [payeeSearch, setPayeeSearch] = useState('');
  const [amount, setAmount] = useState('5000');
  const [remarks, setRemarks] = useState('Personal Transfer');
  const [transferMode, setTransferMode] = useState('IMPS'); // IMPS, NEFT, RTGS, UPI
  const [mpin, setMpin] = useState('');
  const [showMpin, setShowMpin] = useState(false);
  const [mpinError, setMpinError] = useState('');

  // Tab 2: To Bank Account Fields
  const [bankBeneficiaryName, setBankBeneficiaryName] = useState('');
  const [bankSelectedName, setBankSelectedName] = useState('HDFC Bank');
  const [bankAccNumber, setBankAccNumber] = useState('');
  const [bankConfirmAccNumber, setBankConfirmAccNumber] = useState('');
  const [bankIfsc, setBankIfsc] = useState('HDFC0000060');
  const [savePayeeCheckbox, setSavePayeeCheckbox] = useState(true);

  // Tab 3: To UPI / Mobile Fields
  const [upiSubTab, setUpiSubTab] = useState('upi'); // 'upi' or 'mobile'
  const [upiId, setUpiId] = useState('');
  const [upiVerifiedName, setUpiVerifiedName] = useState('');
  const [upiVerifying, setUpiVerifying] = useState(false);
  const [mobileNumber, setMobileNumber] = useState('');

  // Tab 4: Scan & Pay Fields
  const [qrScannedData, setQrScannedData] = useState(null);

  // Modals
  const [showAddPayeeModal, setShowAddPayeeModal] = useState(false);
  const [showManagePayeesModal, setShowManagePayeesModal] = useState(false);
  const [showAccountSelector, setShowAccountSelector] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [lastTxReceipt, setLastTxReceipt] = useState(null);

  // Saved Payees state initialized from localStorage
  const DEFAULT_PAYEES = [
    { id: 'p1', name: 'Rahul Kumar', initials: 'RK', bank: 'ICICI Bank', acNo: 'XXXX 9876 5432', rawAcNo: '501004898765432', ifsc: 'ICIC0001234', upi: 'rahul.kumar@icici', color: '#6B46C1', limit: 100000, favorite: true },
    { id: 'p2', name: 'Priya Singh', initials: 'PS', bank: 'HDFC Bank', acNo: 'XXXX 1122 3344', rawAcNo: '501002311223344', ifsc: 'HDFC0002345', upi: 'priya.singh@okhdfcbank', color: '#059669', limit: 50000, favorite: true },
    { id: 'p3', name: 'Amit Mishra', initials: 'AM', bank: 'SBI Bank', acNo: 'XXXX 5566 7788', rawAcNo: '20300155667788', ifsc: 'SBIN0003456', upi: 'amitm@sbi', color: '#2563EB', limit: 200000, favorite: false },
    { id: 'p4', name: 'Vikas Patel', initials: 'VP', bank: 'Axis Bank', acNo: 'XXXX 9900 1122', rawAcNo: '91800199001122', ifsc: 'UTIB0004567', upi: 'vikasp@axisbank', color: '#d97706', limit: 75000, favorite: false },
    { id: 'p5', name: 'Sneha Sharma', initials: 'SS', bank: 'Kotak Bank', acNo: 'XXXX 4433 2211', rawAcNo: '80120144332211', ifsc: 'KKBK0000987', upi: 'sneha@kotak', color: '#dc2626', limit: 100000, favorite: true },
  ];

  const [payees, setPayees] = useState(() => {
    try {
      const stored = localStorage.getItem('nba_saved_payees');
      return stored ? JSON.parse(stored) : DEFAULT_PAYEES;
    } catch {
      return DEFAULT_PAYEES;
    }
  });

  const savePayeesList = (updated) => {
    setPayees(updated);
    try {
      localStorage.setItem('nba_saved_payees', JSON.stringify(updated));
    } catch {}
  };

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const copyText = (text, label) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(label);
      showToast(`${label} copied to clipboard!`);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  // Fetch Accounts and Recent Transactions
  const loadData = useCallback(async () => {
    try {
      const [accRes, txRes] = await Promise.all([
        api.getAccounts(),
        api.getTransactions(10)
      ]);
      setAccountData(accRes);
      if (accRes?.accounts?.length > 0 && !selectedAccountId) {
        const sav = accRes.accounts.find(a => a.account_type === 'SAVINGS') || accRes.accounts[0];
        setSelectedAccountId(sav.id);
      }
      setRecentTx(txRes.transactions || []);
    } catch (err) {
      console.error(err);
    }
  }, [selectedAccountId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Selected source account
  const currentAccount = accountData?.accounts?.find(a => a.id === selectedAccountId) ||
    accountData?.accounts?.find(a => a.account_type === 'SAVINGS') ||
    accountData?.accounts?.[0] || {
      id: 'default',
      account_number: '50100481234567',
      account_type: 'SAVINGS',
      balance: 124560,
      currency: 'INR'
    };

  const availableBalance = Number(currentAccount.balance || 0);

  // Filter payees by search
  const filteredPayees = payees.filter(p =>
    p.name.toLowerCase().includes(payeeSearch.toLowerCase()) ||
    p.bank.toLowerCase().includes(payeeSearch.toLowerCase()) ||
    p.acNo.toLowerCase().includes(payeeSearch.toLowerCase()) ||
    (p.upi && p.upi.toLowerCase().includes(payeeSearch.toLowerCase()))
  );

  const activePayee = filteredPayees[selectedPayeeIndex] || payees[0] || DEFAULT_PAYEES[0];

  // Number to Indian Words Converter
  const numWords = (n) => {
    const num = parseInt(n) || 0;
    if (num === 0) return '';
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    if (num < 20) return ones[num];
    if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 ? ' ' + ones[num % 10] : '');
    if (num < 1000) return ones[Math.floor(num / 100)] + ' Hundred' + (num % 100 ? ' ' + numWords(num % 100) : '');
    if (num < 100000) return numWords(Math.floor(num / 1000)) + ' Thousand' + (num % 1000 ? ' ' + numWords(num % 1000) : '');
    if (num < 10000000) return numWords(Math.floor(num / 100000)) + ' Lakh' + (num % 100000 ? ' ' + numWords(num % 100000) : '');
    return num.toLocaleString('en-IN');
  };

  // Preset Sample QRs for Scan & Pay
  const SAMPLE_QRS = [
    { title: 'Swiggy Food', upi: 'swiggy.pay@icici', name: 'Swiggy Food & Delivery', amount: 485, icon: '🍔' },
    { title: 'Starbucks Coffee', upi: 'starbucks.retail@hdfcbank', name: 'Starbucks Coffee India', amount: 375, icon: '☕' },
    { title: 'Apollo Pharmacy', upi: 'apollopharmacy@axisbank', name: 'Apollo Pharmacy Ltd', amount: 1120, icon: '💊' },
    { title: 'Priya Sharma (Peer)', upi: 'priya.sharma@okhdfcbank', name: 'Priya Sharma', amount: 2500, icon: '👩' },
  ];

  // Verify UPI VPA Simulation
  const handleVerifyUpi = () => {
    if (!upiId || !upiId.includes('@')) {
      showToast('Please enter a valid UPI ID (e.g. name@okhdfcbank)', 'error');
      return;
    }
    setUpiVerifying(true);
    setTimeout(() => {
      setUpiVerifying(false);
      const fakeName = upiId.split('@')[0].replace(/[._0-9]/g, ' ').trim();
      const capName = fakeName.length > 1
        ? fakeName.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
        : 'Authorized Merchant';
      setUpiVerifiedName(capName);
      showToast(`✓ UPI ID verified: ${capName}`, 'success');
    }, 600);
  };

  // Determine payee info based on active tab
  const getPayeeDetails = () => {
    if (activeTab === 'To Saved Payee') {
      return {
        name: activePayee.name,
        bank: activePayee.bank,
        acNo: activePayee.acNo,
        ifsc: activePayee.ifsc,
        mode: transferMode,
        upi: activePayee.upi
      };
    } else if (activeTab === 'To Bank Account') {
      return {
        name: bankBeneficiaryName || 'Beneficiary',
        bank: bankSelectedName,
        acNo: bankAccNumber ? `XXXX ${bankAccNumber.slice(-4)}` : 'XXXX 0000',
        rawAcNo: bankAccNumber,
        ifsc: bankIfsc,
        mode: transferMode
      };
    } else if (activeTab === 'To UPI ID / Mobile') {
      return {
        name: upiVerifiedName || (upiSubTab === 'upi' ? upiId : `Contact (${mobileNumber})`),
        bank: 'UPI / NPCI Network',
        acNo: upiSubTab === 'upi' ? upiId : `+91 ${mobileNumber}`,
        ifsc: 'NPCI0000001',
        mode: 'UPI',
        upi: upiSubTab === 'upi' ? upiId : `${mobileNumber}@upi`
      };
    } else if (activeTab === 'Scan & Pay') {
      return {
        name: qrScannedData ? qrScannedData.name : 'QR Merchant',
        bank: 'UPI QR Merchant',
        acNo: qrScannedData ? qrScannedData.upi : 'merchant@upi',
        ifsc: 'NPCI0000001',
        mode: 'UPI QR',
        upi: qrScannedData ? qrScannedData.upi : 'merchant@upi'
      };
    }
    return { name: 'Payee', bank: 'Bank', acNo: 'XXXX 0000', ifsc: 'XXXX0000000', mode: 'IMPS' };
  };

  // Validate and proceed from Step 1 to Step 2
  const handleProceedToReview = () => {
    const numAmt = Number(amount);
    if (!numAmt || numAmt <= 0) {
      showToast('Please enter a valid transfer amount', 'error');
      return;
    }
    if (numAmt > availableBalance) {
      showToast(`Insufficient balance! Available in this account: ₹${availableBalance.toLocaleString('en-IN')}`, 'error');
      return;
    }

    if (activeTab === 'To Bank Account') {
      if (!bankBeneficiaryName.trim()) {
        showToast('Please enter beneficiary full name', 'error');
        return;
      }
      if (!bankAccNumber || bankAccNumber.length < 9) {
        showToast('Account number must be at least 9 digits', 'error');
        return;
      }
      if (bankAccNumber !== bankConfirmAccNumber) {
        showToast('Account numbers do not match!', 'error');
        return;
      }
      if (!bankIfsc || bankIfsc.length !== 11) {
        showToast('Please enter a valid 11-digit IFSC code', 'error');
        return;
      }
    } else if (activeTab === 'To UPI ID / Mobile') {
      if (upiSubTab === 'upi') {
        if (!upiId || !upiId.includes('@')) {
          showToast('Please enter a valid UPI ID', 'error');
          return;
        }
      } else {
        if (!mobileNumber || mobileNumber.replace(/\D/g, '').length !== 10) {
          showToast('Please enter a valid 10-digit mobile number', 'error');
          return;
        }
      }
    } else if (activeTab === 'Scan & Pay') {
      if (!qrScannedData) {
        showToast('Please select or scan a QR code first', 'error');
        return;
      }
    }

    setMpin('');
    setMpinError('');
    setStep(2);
  };

  // Execute Transfer
  const handleExecuteTransfer = async () => {
    if (!mpin || mpin.length !== 4) {
      setMpinError('Please enter your 4-digit Security MPIN');
      return;
    }

    setSending(true);
    setMpinError('');

    const target = getPayeeDetails();
    const numAmt = Number(amount);

    try {
      const res = await api.transfer({
        account_id: currentAccount.id,
        amount: numAmt,
        payee: target.name,
        remarks: remarks || 'Transfer',
        mode: target.mode
      });

      // If user checked "Save Payee" on Bank Account tab
      if (activeTab === 'To Bank Account' && savePayeeCheckbox && bankAccNumber) {
        const newP = {
          id: `p_${Date.now()}`,
          name: bankBeneficiaryName,
          initials: bankBeneficiaryName.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase(),
          bank: bankSelectedName,
          acNo: `XXXX ${bankAccNumber.slice(-4)}`,
          rawAcNo: bankAccNumber,
          ifsc: bankIfsc.toUpperCase(),
          color: '#2563EB',
          limit: 100000,
          favorite: false
        };
        savePayeesList([newP, ...payees]);
      }

      // Prepare Receipt
      const receipt = {
        transaction_id: res.transaction_id || `TXN${Date.now()}`,
        utr: res.utr || `UTR${Math.floor(100000000000 + Math.random() * 900000000000)}`,
        amount: numAmt,
        payee_name: target.name,
        payee_bank: target.bank,
        payee_account: target.acNo,
        payee_ifsc: target.ifsc,
        from_account_num: currentAccount.account_number,
        from_account_type: currentAccount.account_type,
        new_balance: res.new_balance !== undefined ? res.new_balance : (availableBalance - numAmt),
        timestamp: new Date().toISOString(),
        mode: target.mode,
        remarks: remarks || 'Transfer Completed'
      };

      setLastTxReceipt(receipt);

      // Refresh Accounts and Recent Tx
      await loadData();

      setStep(3);
      showToast('Transfer completed successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Transfer failed. Please check your balance and try again.', 'error');
    } finally {
      setSending(false);
    }
  };

  const tabs = [
    { key: 'To Saved Payee', label: 'To Saved Payee', icon: IC.user },
    { key: 'To Bank Account', label: 'To Bank Account', icon: IC.bank },
    { key: 'To UPI ID / Mobile', label: 'To UPI / Mobile', icon: IC.send },
    { key: 'Scan & Pay', label: 'Scan & Pay', icon: IC.qr, badge: 'Instant' },
  ];

  const quickAmts = [500, 1000, 2000, 5000, 10000, 25000];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ── Toast Notification ── */}
      {toast && (
        <div style={{
          position: 'fixed', top: 24, right: 24, zIndex: 9999,
          background: toast.type === 'error' ? '#ef4444' : '#10b981',
          color: '#fff', padding: '12px 20px', borderRadius: 12,
          boxShadow: '0 8px 24px rgba(0,0,0,0.18)', fontWeight: 700, fontSize: 14,
          display: 'flex', alignItems: 'center', gap: 10, animation: 'fadeIn 0.2s'
        }}>
          <Icon d={toast.type === 'error' ? IC.cross : IC.check} size={18} color="#fff" />
          {toast.msg}
        </div>
      )}

      {/* ── Page Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontWeight: 900, fontSize: 24, color: c.gray900, letterSpacing: -0.5 }}>Send Money &amp; Transfers</h2>
          <div style={{ fontSize: 13, color: c.gray500, marginTop: 4 }}>
            Instant IMPS, NEFT, RTGS &amp; 24x7 Zero-Fee UPI Transfers
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => setShowManagePayeesModal(true)}
            style={{
              background: c.white, border: `1.5px solid ${c.border}`, borderRadius: 10,
              padding: '8px 14px', fontSize: 13, fontWeight: 700, color: c.gray700,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.15s'
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = c.primary}
            onMouseLeave={e => e.currentTarget.style.borderColor = c.border}>
            <Icon d={IC.user} size={15} color={c.primary} /> Manage Payees ({payees.length})
          </button>
          <button
            onClick={() => setShowAddPayeeModal(true)}
            style={{
              background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
              color: '#fff', border: 'none', borderRadius: 10,
              padding: '8px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 6, boxShadow: '0 2px 8px rgba(37,99,235,0.25)'
            }}>
            <Icon d={IC.plus} size={15} color="#fff" /> Add New Payee
          </button>
        </div>
      </div>

      {/* ── Navigation Tabs ── */}
      <div style={{ display: 'flex', gap: 6, borderBottom: `2px solid ${c.border}`, paddingBottom: 0, overflowX: 'auto' }}>
        {tabs.map(tab => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => {
                setActiveTab(tab.key);
                if (step !== 1) setStep(1);
              }}
              style={{
                padding: '12px 18px', fontSize: 14, fontWeight: 700, background: 'none', border: 'none',
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8,
                color: isActive ? c.primary : c.gray600,
                borderBottom: isActive ? `3px solid ${c.primary}` : '3px solid transparent',
                marginBottom: -2, transition: 'all 0.15s', whiteSpace: 'nowrap'
              }}>
              <Icon d={tab.icon} size={17} color={isActive ? c.primary : c.gray500} />
              {tab.label}
              {tab.badge && (
                <span style={{ fontSize: 10, fontWeight: 800, color: c.green, background: c.greenLight, padding: '2px 8px', borderRadius: 20 }}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Main Layout: Two Columns ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 340px', gap: 24, alignItems: 'start' }}>

        {/* ── Left Column: Transfer Wizard ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* ── Step Progress Indicator ── */}
          <div style={{ background: c.white, border: `1px solid ${c.border}`, borderRadius: 14, padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {[
              { n: 1, label: 'Enter Details', sub: 'Payee & Amount' },
              { n: 2, label: 'Review & MPIN', sub: 'Security Confirmation' },
              { n: 3, label: 'Success', sub: 'Receipt & Status' },
            ].map(({ n, label, sub }, i) => (
              <React.Fragment key={n}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 800, fontSize: 13, flexShrink: 0,
                    background: step > n ? c.green : step === n ? c.primary : c.gray200,
                    color: step >= n ? '#fff' : c.gray600,
                    transition: 'all 0.2s'
                  }}>
                    {step > n ? <Icon d={IC.check} size={16} color="#fff" /> : n}
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: step === n ? c.primary : step > n ? c.green : c.gray700 }}>{label}</div>
                    <div style={{ fontSize: 11, color: c.gray400 }}>{sub}</div>
                  </div>
                </div>
                {i < 2 && (
                  <div style={{ flex: 1, height: 2, background: step > n ? c.green : c.gray200, margin: '0 16px' }} />
                )}
              </React.Fragment>
            ))}
          </div>

          {/* ══════════════════════════════════════════════════════
              STEP 1: ENTER TRANSFER DETAILS
             ══════════════════════════════════════════════════════ */}
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

              {/* 1. From Account Selector Card */}
              <div style={{ background: c.white, border: `1.5px solid ${c.border}`, borderRadius: 16, padding: '16px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: c.gray500, textTransform: 'uppercase', letterSpacing: 0.5 }}>Debit From Account</span>
                  {accountData?.accounts?.length > 1 && (
                    <button
                      onClick={() => setShowAccountSelector(true)}
                      style={{ fontSize: 12, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer' }}>
                      Change Account ▾
                    </button>
                  )}
                </div>
                <div
                  onClick={() => accountData?.accounts?.length > 1 && setShowAccountSelector(true)}
                  style={{
                    background: c.gray50, border: `1px solid ${c.border}`, borderRadius: 12, padding: '12px 16px',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    cursor: accountData?.accounts?.length > 1 ? 'pointer' : 'default'
                  }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 12, background: 'linear-gradient(135deg,#1e3a8a,#2563EB)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                      <Icon d={IC.pig} size={20} color="#fff" />
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 15, color: c.gray900 }}>
                        {currentAccount.account_type === 'SAVINGS' ? 'Primary Savings Account' : `${currentAccount.account_type} Account`}
                      </div>
                      <div style={{ fontSize: 12, color: c.gray500, fontFamily: 'monospace', marginTop: 2 }}>
                        A/C: {currentAccount.account_number}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 11, color: c.gray500, fontWeight: 600 }}>Available Balance</div>
                    <div style={{ fontSize: 18, fontWeight: 900, color: c.green, marginTop: 1 }}>
                      ₹{availableBalance.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Destination Details based on Active Tab */}
              <div style={{ background: c.white, border: `1.5px solid ${c.border}`, borderRadius: 16, padding: '20px' }}>

                {/* ─── TAB 1: TO SAVED PAYEE ─── */}
                {activeTab === 'To Saved Payee' && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                      <div style={{ fontWeight: 800, fontSize: 15, color: c.gray900 }}>Select Beneficiary</div>
                      <div style={{ position: 'relative', width: 220 }}>
                        <input
                          value={payeeSearch}
                          onChange={e => { setPayeeSearch(e.target.value); setSelectedPayeeIndex(0); }}
                          placeholder="Search name, bank..."
                          style={{ width: '100%', padding: '7px 12px', fontSize: 12, borderRadius: 8, border: `1px solid ${c.border}`, outline: 'none' }}
                        />
                      </div>
                    </div>

                    {filteredPayees.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '30px 20px', background: c.gray50, borderRadius: 12 }}>
                        <div style={{ fontSize: 14, color: c.gray600, fontWeight: 600 }}>No payee matching "{payeeSearch}"</div>
                        <button
                          onClick={() => { setPayeeSearch(''); setShowAddPayeeModal(true); }}
                          style={{ marginTop: 10, background: c.primary, color: '#fff', border: 'none', borderRadius: 8, padding: '6px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                          + Add New Payee
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 12, maxHeight: 270, overflowY: 'auto', padding: '2px' }}>
                        {filteredPayees.map((p, i) => {
                          const isSel = selectedPayeeIndex === i;
                          return (
                            <div
                              key={p.id || i}
                              onClick={() => setSelectedPayeeIndex(i)}
                              style={{
                                background: isSel ? '#eff6ff' : c.white,
                                border: isSel ? `2px solid ${c.primary}` : `1px solid ${c.border}`,
                                borderRadius: 12, padding: '12px 14px', cursor: 'pointer',
                                transition: 'all 0.15s', position: 'relative', display: 'flex', alignItems: 'center', gap: 12
                              }}
                              onMouseEnter={e => { if (!isSel) e.currentTarget.style.borderColor = c.primary; }}
                              onMouseLeave={e => { if (!isSel) e.currentTarget.style.borderColor = c.border; }}>
                              <div style={{
                                width: 40, height: 40, borderRadius: '50%', background: p.color || '#2563EB',
                                color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontWeight: 800, fontSize: 14, flexShrink: 0
                              }}>
                                {p.initials}
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {p.name}
                                </div>
                                <div style={{ fontSize: 11, color: c.gray500, marginTop: 1 }}>
                                  {p.bank} · {p.acNo}
                                </div>
                                <div style={{ fontSize: 10, color: c.gray400, marginTop: 1 }}>
                                  IFSC: {p.ifsc}
                                </div>
                              </div>
                              {isSel && (
                                <div style={{ width: 20, height: 20, borderRadius: '50%', background: c.primary, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <Icon d={IC.check} size={12} color="#fff" />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* ─── TAB 2: TO BANK ACCOUNT ─── */}
                {activeTab === 'To Bank Account' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ fontWeight: 800, fontSize: 15, color: c.gray900, marginBottom: 2 }}>Beneficiary Bank Details</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>Beneficiary Full Name *</label>
                        <input
                          value={bankBeneficiaryName}
                          onChange={e => setBankBeneficiaryName(e.target.value)}
                          placeholder="As per bank passbook"
                          style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>Destination Bank *</label>
                        <select
                          value={bankSelectedName}
                          onChange={e => setBankSelectedName(e.target.value)}
                          style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none', background: c.white }}>
                          {['HDFC Bank', 'ICICI Bank', 'State Bank of India (SBI)', 'Axis Bank', 'Kotak Mahindra Bank', 'Punjab National Bank (PNB)', 'Bank of Baroda', 'IndusInd Bank', 'Other Commercial Bank'].map(b => (
                            <option key={b} value={b}>{b}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>Account Number *</label>
                        <input
                          type="password"
                          value={bankAccNumber}
                          onChange={e => setBankAccNumber(e.target.value.replace(/\D/g, ''))}
                          placeholder="Enter 9 to 18 digits"
                          style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none', fontFamily: 'monospace' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>
                          Re-enter Account Number *
                          {bankConfirmAccNumber && (
                            <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 800, color: bankAccNumber === bankConfirmAccNumber ? c.green : c.red }}>
                              {bankAccNumber === bankConfirmAccNumber ? '✓ Matched' : '✗ Mismatch'}
                            </span>
                          )}
                        </label>
                        <input
                          type="text"
                          value={bankConfirmAccNumber}
                          onChange={e => setBankConfirmAccNumber(e.target.value.replace(/\D/g, ''))}
                          placeholder="Re-enter to confirm"
                          style={{
                            width: '100%', padding: '10px 12px', borderRadius: 10,
                            border: `1.5px solid ${bankConfirmAccNumber ? (bankAccNumber === bankConfirmAccNumber ? c.green : c.red) : c.border}`,
                            fontSize: 13, outline: 'none', fontFamily: 'monospace'
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>IFSC Code *</label>
                      <div style={{ display: 'flex', gap: 10 }}>
                        <input
                          value={bankIfsc}
                          onChange={e => setBankIfsc(e.target.value.toUpperCase())}
                          placeholder="e.g. HDFC0000060"
                          maxLength={11}
                          style={{ flex: 1, padding: '10px 12px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none', textTransform: 'uppercase', fontFamily: 'monospace' }}
                        />
                        <div style={{ padding: '8px 14px', background: c.greenLight, color: c.green, borderRadius: 10, fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Icon d={IC.check} size={14} color={c.green} /> RTGS / NEFT / IMPS Active
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                      <input
                        type="checkbox"
                        id="savePayeeChk"
                        checked={savePayeeCheckbox}
                        onChange={e => setSavePayeeCheckbox(e.target.checked)}
                        style={{ width: 16, height: 16, cursor: 'pointer' }}
                      />
                      <label htmlFor="savePayeeChk" style={{ fontSize: 13, color: c.gray700, fontWeight: 600, cursor: 'pointer' }}>
                        Save this beneficiary to my payees for future instant transfers
                      </label>
                    </div>
                  </div>
                )}

                {/* ─── TAB 3: TO UPI / MOBILE ─── */}
                {activeTab === 'To UPI ID / Mobile' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', gap: 10, borderBottom: `1px solid ${c.border}`, paddingBottom: 10 }}>
                      <button
                        onClick={() => setUpiSubTab('upi')}
                        style={{
                          padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer', border: 'none',
                          background: upiSubTab === 'upi' ? c.primary : c.gray100,
                          color: upiSubTab === 'upi' ? '#fff' : c.gray600
                        }}>
                        UPI ID / VPA
                      </button>
                      <button
                        onClick={() => setUpiSubTab('mobile')}
                        style={{
                          padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer', border: 'none',
                          background: upiSubTab === 'mobile' ? c.primary : c.gray100,
                          color: upiSubTab === 'mobile' ? '#fff' : c.gray600
                        }}>
                        Mobile Number (PhonePe / GPay)
                      </button>
                    </div>

                    {upiSubTab === 'upi' ? (
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>Recipient UPI ID *</label>
                        <div style={{ display: 'flex', gap: 10 }}>
                          <input
                            value={upiId}
                            onChange={e => { setUpiId(e.target.value.toLowerCase()); setUpiVerifiedName(''); }}
                            placeholder="username@okhdfcbank or 9876543210@paytm"
                            style={{ flex: 1, padding: '10px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none' }}
                          />
                          <button
                            onClick={handleVerifyUpi}
                            disabled={upiVerifying || !upiId}
                            style={{
                              background: c.primaryLight, color: c.primary, border: `1px solid ${c.primary}`,
                              borderRadius: 10, padding: '0 16px', fontWeight: 700, fontSize: 13, cursor: 'pointer'
                            }}>
                            {upiVerifying ? 'Verifying...' : 'Verify'}
                          </button>
                        </div>
                        {/* UPI Suggestions */}
                        <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                          {['@okhdfcbank', '@okicici', '@oksbi', '@paytm', '@ybl'].map(suffix => (
                            <button
                              key={suffix}
                              onClick={() => {
                                const base = upiId.split('@')[0] || 'user';
                                setUpiId(base + suffix);
                              }}
                              style={{ padding: '4px 8px', borderRadius: 6, border: `1px solid ${c.border}`, background: c.gray50, fontSize: 11, color: c.gray600, cursor: 'pointer', fontWeight: 600 }}>
                              {suffix}
                            </button>
                          ))}
                        </div>
                        {upiVerifiedName && (
                          <div style={{ marginTop: 10, padding: '10px 14px', background: c.greenLight, borderRadius: 10, display: 'flex', alignItems: 'center', gap: 8, color: c.green, fontWeight: 800, fontSize: 13 }}>
                            <Icon d={IC.check} size={16} color={c.green} />
                            Verified Name: {upiVerifiedName} (NPCI Registered)
                          </div>
                        )}
                      </div>
                    ) : (
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>10-Digit Mobile Number *</label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ padding: '10px 12px', background: c.gray100, borderRadius: 10, fontWeight: 700, fontSize: 13, color: c.gray700 }}>+91</span>
                          <input
                            value={mobileNumber}
                            onChange={e => setMobileNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                            placeholder="e.g. 9876543210"
                            style={{ flex: 1, padding: '10px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none', letterSpacing: 1 }}
                          />
                        </div>
                        <div style={{ fontSize: 11, color: c.gray400, marginTop: 6 }}>
                          Automatically queries Google Pay, PhonePe, and Paytm UPI handles linked to this number.
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ─── TAB 4: SCAN & PAY ─── */}
                {activeTab === 'Scan & Pay' && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
                    {/* Simulated Camera Viewfinder */}
                    <div style={{
                      width: '100%', maxWidth: 360, height: 220, background: '#0f172a', borderRadius: 16,
                      position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column',
                      alignItems: 'center', justifyContent: 'center', color: '#fff', border: `2px solid ${c.primary}`
                    }}>
                      {/* Laser scanner effect */}
                      <div style={{
                        position: 'absolute', top: 0, left: 0, right: 0, height: 3,
                        background: 'linear-gradient(90deg, transparent, #38bdf8, transparent)',
                        boxShadow: '0 0 12px #38bdf8',
                        animation: 'scanLaser 2.2s infinite ease-in-out'
                      }} />
                      <style>{`
                        @keyframes scanLaser {
                          0% { top: 10%; }
                          50% { top: 85%; }
                          100% { top: 10%; }
                        }
                      `}</style>
                      <div style={{ width: 140, height: 140, border: '2px dashed rgba(255,255,255,0.4)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Icon d={IC.qr} size={48} color="rgba(255,255,255,0.7)" />
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,0.8)', marginTop: 10 }}>
                        {qrScannedData ? `✓ Scanned: ${qrScannedData.name}` : 'Align any Bharat / UPI QR within frame'}
                      </div>
                    </div>

                    {/* Quick Demo QRs to Click */}
                    <div style={{ width: '100%' }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: c.gray600, marginBottom: 8 }}>Or click a sample QR to test instantly:</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
                        {SAMPLE_QRS.map((sq, i) => (
                          <div
                            key={i}
                            onClick={() => {
                              setQrScannedData(sq);
                              setAmount(String(sq.amount));
                              setRemarks(`Payment to ${sq.name}`);
                              showToast(`✓ QR Scanned: ${sq.name} (₹${sq.amount})`, 'success');
                            }}
                            style={{
                              background: qrScannedData?.upi === sq.upi ? '#eff6ff' : c.gray50,
                              border: qrScannedData?.upi === sq.upi ? `1.5px solid ${c.primary}` : `1px solid ${c.border}`,
                              borderRadius: 10, padding: '10px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10
                            }}>
                            <span style={{ fontSize: 22 }}>{sq.icon}</span>
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ fontWeight: 800, fontSize: 12, color: c.gray900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sq.title}</div>
                              <div style={{ fontSize: 11, color: c.green, fontWeight: 700 }}>₹{sq.amount}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Amount & Transfer Mode */}
              <div style={{ background: c.white, border: `1.5px solid ${c.border}`, borderRadius: 16, padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <label style={{ fontSize: 13, fontWeight: 800, color: c.gray800 }}>Enter Transfer Amount</label>
                  <span style={{ fontSize: 12, color: c.gray500, fontWeight: 600 }}>
                    Max per transfer: ₹5,00,000
                  </span>
                </div>

                <div style={{
                  background: c.gray50, border: `2px solid ${c.border}`, borderRadius: 14, padding: '14px 18px',
                  display: 'flex', alignItems: 'center', gap: 10, transition: 'all 0.15s'
                }}>
                  <span style={{ fontSize: 26, fontWeight: 900, color: c.gray500 }}>₹</span>
                  <input
                    type="number"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    placeholder="0.00"
                    style={{
                      flex: 1, border: 'none', outline: 'none', fontSize: 26, fontWeight: 900,
                      color: c.gray900, background: 'transparent'
                    }}
                  />
                  {amount && Number(amount) > 0 && (
                    <button
                      onClick={() => setAmount('')}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: c.gray400 }}>
                      <Icon d={IC.cross} size={16} color={c.gray400} />
                    </button>
                  )}
                </div>

                {/* Amount in words */}
                {amount && Number(amount) > 0 && (
                  <div style={{ fontSize: 12, fontWeight: 700, color: c.primary, marginTop: 8, paddingLeft: 4 }}>
                    {numWords(amount)} Rupees Only
                  </div>
                )}

                {/* Quick Add Chips */}
                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  {quickAmts.map(q => (
                    <button
                      key={q}
                      onClick={() => setAmount(String(q))}
                      style={{
                        padding: '6px 12px', borderRadius: 20,
                        border: `1.5px solid ${amount === String(q) ? c.primary : c.border}`,
                        background: amount === String(q) ? c.primaryLight : c.white,
                        color: amount === String(q) ? c.primary : c.gray700,
                        fontWeight: 700, fontSize: 12, cursor: 'pointer', transition: 'all 0.15s'
                      }}>
                      + ₹{q.toLocaleString('en-IN')}
                    </button>
                  ))}
                  <button
                    onClick={() => setAmount(String(availableBalance))}
                    style={{
                      padding: '6px 12px', borderRadius: 20,
                      border: `1.5px solid ${c.border}`, background: c.gray50,
                      color: c.gray600, fontWeight: 700, fontSize: 12, cursor: 'pointer'
                    }}>
                    Max Balance
                  </button>
                </div>

                {/* Insufficient balance warning */}
                {Number(amount) > availableBalance && (
                  <div style={{ marginTop: 14, padding: '10px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, color: c.red, fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Icon d={IC.cross} size={16} color={c.red} />
                    Entered amount exceeds your available balance (₹{availableBalance.toLocaleString('en-IN')}). Please enter a lower amount or add funds.
                  </div>
                )}

                {/* Transfer Mode Selector (for bank transfers) */}
                {activeTab !== 'Scan & Pay' && activeTab !== 'To UPI ID / Mobile' && (
                  <div style={{ marginTop: 18 }}>
                    <label style={{ fontSize: 12, fontWeight: 800, color: c.gray700, display: 'block', marginBottom: 8 }}>Payment Network / Mode</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                      {[
                        { id: 'IMPS', title: 'IMPS (Instant)', desc: '24x7 Real-time · ₹0 Fee', limit: 'Up to ₹5 Lakh' },
                        { id: 'NEFT', title: 'NEFT (Batches)', desc: 'Clears hourly · ₹0 Fee', limit: 'No Limit' },
                        { id: 'RTGS', title: 'RTGS (Real-time)', desc: 'Instant high-value · ₹0 Fee', limit: 'Min ₹2 Lakh' },
                      ].map(m => (
                        <div
                          key={m.id}
                          onClick={() => setTransferMode(m.id)}
                          style={{
                            border: transferMode === m.id ? `2px solid ${c.primary}` : `1px solid ${c.border}`,
                            background: transferMode === m.id ? c.primaryLight : c.white,
                            borderRadius: 10, padding: '10px', cursor: 'pointer', transition: 'all 0.15s'
                          }}>
                          <div style={{ fontWeight: 800, fontSize: 13, color: transferMode === m.id ? c.primary : c.gray900 }}>{m.title}</div>
                          <div style={{ fontSize: 11, color: c.gray500, marginTop: 2 }}>{m.desc}</div>
                          <div style={{ fontSize: 10, color: c.gray400, marginTop: 2 }}>{m.limit}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Remarks */}
                <div style={{ marginTop: 18 }}>
                  <label style={{ fontSize: 12, fontWeight: 800, color: c.gray700, display: 'block', marginBottom: 6 }}>Remarks / Purpose (Optional)</label>
                  <input
                    value={remarks}
                    onChange={e => setRemarks(e.target.value.slice(0, 50))}
                    placeholder="e.g. House Rent, Dinner Share, Project Fee"
                    style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none' }}
                  />
                  <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                    {['Personal', 'House Rent', 'Utility Bill', 'Family Support', 'Gift'].map(r => (
                      <button
                        key={r}
                        onClick={() => setRemarks(r)}
                        style={{ padding: '3px 8px', borderRadius: 6, border: `1px solid ${c.border}`, background: remarks === r ? c.primaryLight : c.gray50, color: remarks === r ? c.primary : c.gray600, fontSize: 11, cursor: 'pointer', fontWeight: 600 }}>
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Proceed CTA Button */}
              <button
                onClick={handleProceedToReview}
                disabled={!amount || Number(amount) <= 0 || Number(amount) > availableBalance}
                style={{
                  background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
                  color: '#fff', border: 'none', borderRadius: 14, padding: '16px',
                  fontWeight: 800, fontSize: 16, cursor: 'pointer',
                  boxShadow: '0 4px 18px rgba(37,99,235,0.35)',
                  opacity: (!amount || Number(amount) <= 0 || Number(amount) > availableBalance) ? 0.6 : 1,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'opacity 0.2s'
                }}>
                Review Transfer Details →
              </button>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════
              STEP 2: REVIEW & MPIN CONFIRMATION
             ══════════════════════════════════════════════════════ */}
          {step === 2 && (
            <div style={{ background: c.white, border: `1.5px solid ${c.border}`, borderRadius: 16, padding: '24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 900, fontSize: 18, color: c.gray900 }}>Confirm Transfer Details</h3>
                <div style={{ fontSize: 13, color: c.gray500, marginTop: 2 }}>Please verify beneficiary information before completing transfer</div>
              </div>

              {/* Amount Highlight Card */}
              <div style={{ background: 'linear-gradient(135deg, #1e3a8a, #2563EB)', borderRadius: 14, padding: '20px', color: '#fff', textAlign: 'center' }}>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>Total Transfer Amount</div>
                <div style={{ fontSize: 36, fontWeight: 900, marginTop: 4 }}>₹{Number(amount).toLocaleString('en-IN')}</div>
                <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.9)', marginTop: 2 }}>{numWords(amount)} Rupees Only</div>
              </div>

              {/* Breakdown Table */}
              <div style={{ border: `1px solid ${c.border}`, borderRadius: 12, overflow: 'hidden' }}>
                {[
                  { label: 'Debited Account', val: `${currentAccount.account_type} (${currentAccount.account_number})` },
                  { label: 'Beneficiary Name', val: getPayeeDetails().name, bold: true },
                  { label: 'Destination Bank', val: getPayeeDetails().bank },
                  { label: 'Account / UPI ID', val: getPayeeDetails().acNo },
                  { label: 'IFSC Code', val: getPayeeDetails().ifsc },
                  { label: 'Transfer Mode', val: getPayeeDetails().mode },
                  { label: 'Convenience Fee', val: '₹0.00 (Zero Fee Waiver)', green: true },
                  { label: 'Remarks', val: remarks || '—' },
                ].map((row, idx) => (
                  <div
                    key={row.label}
                    style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '11px 16px', background: idx % 2 === 0 ? c.gray50 : c.white,
                      borderBottom: idx < 7 ? `1px solid ${c.border}` : 'none'
                    }}>
                    <span style={{ fontSize: 13, color: c.gray600, fontWeight: 600 }}>{row.label}</span>
                    <span style={{
                      fontSize: 13, fontWeight: row.bold ? 800 : 700,
                      color: row.green ? c.green : c.gray900, textAlign: 'right'
                    }}>
                      {row.val}
                    </span>
                  </div>
                ))}
              </div>

              {/* Security MPIN Entry */}
              <div style={{ background: '#f8fafc', border: `1.5px solid ${c.border}`, borderRadius: 14, padding: '18px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label style={{ fontSize: 13, fontWeight: 800, color: c.gray900, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Icon d={IC.shield} size={16} color={c.primary} />
                    Enter 4-Digit Security MPIN *
                  </label>
                  <span style={{ fontSize: 11, color: c.gray500, fontWeight: 600 }}>Default demo PIN: 1234</span>
                </div>

                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <input
                    type={showMpin ? 'text' : 'password'}
                    value={mpin}
                    onChange={e => {
                      setMpin(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setMpinError('');
                    }}
                    placeholder="••••"
                    maxLength={4}
                    style={{
                      width: 140, padding: '10px 14px', borderRadius: 10,
                      border: `2px solid ${mpinError ? c.red : c.primary}`,
                      fontSize: 22, fontWeight: 900, textAlign: 'center', letterSpacing: 8, outline: 'none'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowMpin(!showMpin)}
                    style={{ background: c.white, border: `1px solid ${c.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer', color: c.gray600 }}>
                    {showMpin ? 'Hide' : 'Show'}
                  </button>
                  <div style={{ fontSize: 12, color: c.gray500, marginLeft: 6 }}>
                    Protected by 256-bit bank grade encryption.
                  </div>
                </div>

                {mpinError && (
                  <div style={{ fontSize: 12, fontWeight: 700, color: c.red, marginTop: 6 }}>
                    {mpinError}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  onClick={() => setStep(1)}
                  disabled={sending}
                  style={{
                    flex: 1, background: c.white, border: `1.5px solid ${c.border}`, borderRadius: 12,
                    padding: '14px', fontWeight: 700, fontSize: 14, cursor: 'pointer', color: c.gray700
                  }}>
                  ← Back to Edit
                </button>
                <button
                  onClick={handleExecuteTransfer}
                  disabled={sending || mpin.length !== 4}
                  style={{
                    flex: 2, background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
                    color: '#fff', border: 'none', borderRadius: 12, padding: '14px',
                    fontWeight: 800, fontSize: 15, cursor: 'pointer',
                    boxShadow: '0 4px 16px rgba(37,99,235,0.35)',
                    opacity: (sending || mpin.length !== 4) ? 0.6 : 1,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                  }}>
                  {sending ? <Spinner /> : 'Authorize & Transfer →'}
                </button>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════
              STEP 3: TRANSFER COMPLETED
             ══════════════════════════════════════════════════════ */}
          {step === 3 && lastTxReceipt && (
            <div style={{ background: c.white, border: `1.5px solid ${c.border}`, borderRadius: 18, padding: '36px 28px', textAlign: 'center' }}>
              {/* Success Badge */}
              <div style={{ width: 76, height: 76, borderRadius: '50%', background: c.greenLight, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <Icon d={IC.check} size={38} color={c.green} />
              </div>
              <div style={{ fontSize: 13, fontWeight: 800, color: c.green, textTransform: 'uppercase', letterSpacing: 1 }}>Transfer Successful</div>
              <h2 style={{ margin: '6px 0 2px', fontWeight: 900, fontSize: 32, color: c.gray900 }}>
                ₹{Number(lastTxReceipt.amount).toLocaleString('en-IN')}
              </h2>
              <div style={{ fontSize: 14, color: c.gray600, fontWeight: 600 }}>
                Sent to <strong style={{ color: c.gray900 }}>{lastTxReceipt.payee_name}</strong>
              </div>
              <div style={{ fontSize: 12, color: c.gray400, marginTop: 2 }}>
                {lastTxReceipt.payee_bank} · {lastTxReceipt.payee_account}
              </div>

              {/* Reference Details Box */}
              <div style={{ background: c.gray50, border: `1px solid ${c.border}`, borderRadius: 14, padding: '16px 20px', margin: '24px 0', textAlign: 'left' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <div>
                    <div style={{ fontSize: 11, color: c.gray400, fontWeight: 700 }}>BANK UTR / REF NO.</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      <span style={{ fontSize: 13, fontWeight: 800, color: c.gray900, fontFamily: 'monospace' }}>
                        {lastTxReceipt.utr}
                      </span>
                      <button
                        onClick={() => copyText(lastTxReceipt.utr, 'UTR')}
                        title="Copy UTR"
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'flex' }}>
                        <Icon d={IC.copy} size={14} color={c.primary} />
                      </button>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: c.gray400, fontWeight: 700 }}>PAYMENT MODE</div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: c.primary, marginTop: 2 }}>
                      {lastTxReceipt.mode} · Instant 24x7
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: c.gray400, fontWeight: 700 }}>DEBITED FROM</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: c.gray800, marginTop: 2 }}>
                      A/C {lastTxReceipt.from_account_num}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: c.gray400, fontWeight: 700 }}>UPDATED BALANCE</div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: c.green, marginTop: 2 }}>
                      ₹{Number(lastTxReceipt.new_balance).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setShowReceiptModal(true)}
                  style={{
                    background: c.white, color: c.gray700, border: `1.5px solid ${c.border}`,
                    borderRadius: 12, padding: '12px 20px', fontWeight: 700, fontSize: 14, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: 8
                  }}>
                  <Icon d={IC.doc} size={16} color={c.primary} /> View Detailed Advice / Receipt
                </button>
                <button
                  onClick={() => {
                    setStep(1);
                    setAmount('5000');
                    setRemarks('Personal Transfer');
                  }}
                  style={{
                    background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
                    color: '#fff', border: 'none', borderRadius: 12, padding: '12px 24px',
                    fontWeight: 800, fontSize: 14, cursor: 'pointer',
                    boxShadow: '0 4px 14px rgba(37,99,235,0.3)'
                  }}>
                  + Make Another Transfer
                </button>
                {setActive && (
                  <button
                    onClick={() => setActive('Transactions')}
                    style={{
                      background: c.gray100, color: c.gray700, border: 'none',
                      borderRadius: 12, padding: '12px 18px', fontWeight: 700, fontSize: 14, cursor: 'pointer'
                    }}>
                    Go to All Transactions →
                  </button>
                )}
              </div>
            </div>
          )}

        </div>

        {/* ── Right Column: Quick Pay, Limits & Recent Transfers ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* 1. Quick Pay To Avatars */}
          <div style={{ background: c.white, border: `1px solid ${c.border}`, borderRadius: 16, padding: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>Quick Pay</div>
              <button
                onClick={() => setShowManagePayeesModal(true)}
                style={{ fontSize: 12, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer' }}>
                All ({payees.length})
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {payees.slice(0, 4).map((p, i) => (
                <button
                  key={p.id || i}
                  onClick={() => {
                    setActiveTab('To Saved Payee');
                    setSelectedPayeeIndex(i);
                    if (step !== 1) setStep(1);
                  }}
                  style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                    background: 'none', border: 'none', cursor: 'pointer', padding: '6px 4px',
                    borderRadius: 10, transition: 'background 0.15s'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = c.gray50}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                  <div style={{
                    width: 44, height: 44, borderRadius: '50%', background: p.color || '#2563EB',
                    color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 800, fontSize: 15,
                    outline: (activeTab === 'To Saved Payee' && selectedPayeeIndex === i) ? `3px solid ${c.primary}` : 'none',
                    outlineOffset: 2
                  }}>
                    {p.initials}
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: c.gray800, textAlign: 'center', lineHeight: 1.2 }}>
                    {p.name.split(' ')[0]}
                  </span>
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowAddPayeeModal(true)}
              style={{
                width: '100%', marginTop: 12, padding: '9px', border: `1.5px solid ${c.border}`,
                borderRadius: 10, fontWeight: 700, fontSize: 12, color: c.primary,
                background: c.primaryLight, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
              }}>
              <Icon d={IC.plus} size={14} color={c.primary} /> Add Beneficiary
            </button>
          </div>

          {/* 2. Daily Limits Status Card */}
          <div style={{ background: c.white, border: `1px solid ${c.border}`, borderRadius: 16, padding: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>Daily Limits</div>
              <span style={{ fontSize: 11, color: c.green, fontWeight: 800, background: c.greenLight, padding: '2px 8px', borderRadius: 20 }}>Active</span>
            </div>

            {/* UPI Limit Bar */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, color: c.gray600, marginBottom: 4 }}>
                <span>UPI Daily Limit</span>
                <span style={{ fontWeight: 800, color: c.gray900 }}>₹85,000 / ₹1,00,000</span>
              </div>
              <div style={{ height: 6, background: c.gray100, borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: '15%', height: '100%', background: c.primary, borderRadius: 3 }} />
              </div>
            </div>

            {/* IMPS Limit Bar */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, color: c.gray600, marginBottom: 4 }}>
                <span>IMPS Limit</span>
                <span style={{ fontWeight: 800, color: c.gray900 }}>₹4,20,000 / ₹5,00,000</span>
              </div>
              <div style={{ height: 6, background: c.gray100, borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: '16%', height: '100%', background: c.green, borderRadius: 3 }} />
              </div>
            </div>
          </div>

          {/* 3. Recent Transfer Activities */}
          <div style={{ background: c.white, border: `1px solid ${c.border}`, borderRadius: 16, padding: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>Recent Transfers</div>
              {setActive && (
                <button
                  onClick={() => setActive('Transactions')}
                  style={{ fontSize: 12, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer' }}>
                  View All
                </button>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentTx.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '16px 0', fontSize: 12, color: c.gray400 }}>No transfers yet</div>
              ) : (
                recentTx.slice(0, 4).map(tx => (
                  <div
                    key={tx.id}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '8px 10px', borderRadius: 10, background: c.gray50
                    }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: 8,
                        background: tx.type === 'CREDIT' ? c.greenLight : '#fee2e2',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}>
                        <Icon d={tx.type === 'CREDIT' ? IC.arrowDown : IC.send} size={15} color={tx.type === 'CREDIT' ? c.green : c.red} />
                      </div>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 800, color: c.gray900, maxWidth: 130, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {tx.counterparty || 'Transfer'}
                        </div>
                        <div style={{ fontSize: 10, color: c.gray400 }}>
                          {tx.timestamp ? new Date(tx.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Recent'}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 13, fontWeight: 900, color: tx.type === 'CREDIT' ? c.green : c.gray900 }}>
                        {tx.type === 'CREDIT' ? '+' : '-'}₹{fmt(tx.amount)}
                      </div>
                      <button
                        onClick={() => {
                          setAmount(String(Math.min(tx.amount, availableBalance)));
                          setStep(1);
                          showToast(`Loaded ₹${tx.amount} to send again`);
                        }}
                        style={{ fontSize: 10, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                        Repeat ↺
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 4. RBI Security & Trust Banner */}
          <div style={{ background: 'linear-gradient(135deg, #f0fdf4, #eff6ff)', border: `1px solid ${c.primary}22`, borderRadius: 16, padding: '16px', display: 'flex', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: c.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Icon d={IC.shield} size={18} color={c.primary} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: c.primary }}>RBI Cybersecurity Safety Tip</div>
              <div style={{ fontSize: 11, color: c.gray600, marginTop: 3, lineHeight: 1.4 }}>
                Next Best Banking never asks for your MPIN, password, or OTP over phone, email, or SMS.
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* ══════════════════════════════════════════════════════
          MODAL 1: ADD NEW BENEFICIARY / PAYEE
         ══════════════════════════════════════════════════════ */}
      {showAddPayeeModal && (
        <AddPayeeModal
          onClose={() => setShowAddPayeeModal(false)}
          onAdd={newP => {
            savePayeesList([newP, ...payees]);
            setSelectedPayeeIndex(0);
            setActiveTab('To Saved Payee');
            setShowAddPayeeModal(false);
            showToast(`✓ Payee "${newP.name}" added successfully!`);
          }}
        />
      )}

      {/* ══════════════════════════════════════════════════════
          MODAL 2: MANAGE ALL PAYEES
         ══════════════════════════════════════════════════════ */}
      {showManagePayeesModal && (
        <ManagePayeesModal
          payees={payees}
          onClose={() => setShowManagePayeesModal(false)}
          onDelete={id => {
            const updated = payees.filter(p => p.id !== id);
            savePayeesList(updated);
            showToast('Payee removed');
          }}
          onToggleFav={id => {
            const updated = payees.map(p => p.id === id ? { ...p, favorite: !p.favorite } : p);
            savePayeesList(updated);
          }}
          onAddNew={() => {
            setShowManagePayeesModal(false);
            setShowAddPayeeModal(true);
          }}
        />
      )}

      {/* ══════════════════════════════════════════════════════
          MODAL 3: ACCOUNT SELECTOR MODAL
         ══════════════════════════════════════════════════════ */}
      {showAccountSelector && (
        <AccountSelectorModal
          accounts={accountData?.accounts || []}
          selectedId={selectedAccountId}
          onSelect={accId => {
            setSelectedAccountId(accId);
            setShowAccountSelector(false);
          }}
          onClose={() => setShowAccountSelector(false)}
        />
      )}

      {/* ══════════════════════════════════════════════════════
          MODAL 4: TRANSACTION ADVICE / RECEIPT MODAL
         ══════════════════════════════════════════════════════ */}
      {showReceiptModal && lastTxReceipt && (
        <TransferReceiptModal
          receipt={lastTxReceipt}
          onClose={() => setShowReceiptModal(false)}
          onCopy={copyText}
        />
      )}

    </div>
  );
}

// ─── ADD BENEFICIARY MODAL ──────────────────────────────────────────────────
function AddPayeeModal({ onClose, onAdd }) {
  const [name, setName] = useState('');
  const [bank, setBank] = useState('HDFC Bank');
  const [acNo, setAcNo] = useState('');
  const [confirmAcNo, setConfirmAcNo] = useState('');
  const [ifsc, setIfsc] = useState('HDFC0001234');
  const [upi, setUpi] = useState('');
  const [limit, setLimit] = useState('100000');
  const [error, setError] = useState('');

  const banks = [
    'HDFC Bank', 'ICICI Bank', 'State Bank of India (SBI)',
    'Axis Bank', 'Kotak Mahindra Bank', 'Punjab National Bank (PNB)',
    'Bank of Baroda', 'IndusInd Bank', 'Canara Bank', 'Other Bank'
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter beneficiary full name');
      return;
    }
    if (!acNo || acNo.length < 9) {
      setError('Account number must be between 9 and 18 digits');
      return;
    }
    if (acNo !== confirmAcNo) {
      setError('Account numbers do not match');
      return;
    }
    if (!ifsc || ifsc.length !== 11) {
      setError('Please enter valid 11-digit IFSC code');
      return;
    }

    const initials = name.trim().split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
    const colors = ['#2563EB', '#6B46C1', '#059669', '#d97706', '#dc2626', '#0891b2'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];

    onAdd({
      id: `p_${Date.now()}`,
      name: name.trim(),
      initials,
      bank,
      acNo: `XXXX ${acNo.slice(-4)}`,
      rawAcNo: acNo,
      ifsc: ifsc.toUpperCase().trim(),
      upi: upi.trim() || undefined,
      color: randomColor,
      limit: Number(limit) || 100000,
      favorite: false
    });
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }}>
      <div style={{ background: c.white, borderRadius: 20, width: '100%', maxWidth: 500, padding: 26, boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: c.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon d={IC.user} size={18} color={c.primary} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontWeight: 900, fontSize: 17, color: c.gray900 }}>Add New Beneficiary</h3>
              <div style={{ fontSize: 11, color: c.gray400 }}>Instant verification &amp; 30-minute cooling period waived</div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
            <Icon d={IC.cross} size={18} color={c.gray400} />
          </button>
        </div>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: c.red, padding: '10px 14px', borderRadius: 10, fontSize: 13, fontWeight: 700, marginBottom: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 4 }}>Beneficiary Full Name *</label>
            <input
              value={name} onChange={e => setName(e.target.value)}
              placeholder="As per bank passbook"
              style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 4 }}>Destination Bank *</label>
              <select
                value={bank} onChange={e => setBank(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none', background: c.white }}>
                {banks.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 4 }}>IFSC Code *</label>
              <input
                value={ifsc} onChange={e => setIfsc(e.target.value.toUpperCase())}
                placeholder="e.g. HDFC0001234" maxLength={11}
                style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none', fontFamily: 'monospace', textTransform: 'uppercase' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 4 }}>Account Number *</label>
              <input
                type="password" value={acNo} onChange={e => setAcNo(e.target.value.replace(/\D/g, ''))}
                placeholder="Account number"
                style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none', fontFamily: 'monospace' }}
              />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 4 }}>Confirm Account *</label>
              <input
                type="text" value={confirmAcNo} onChange={e => setConfirmAcNo(e.target.value.replace(/\D/g, ''))}
                placeholder="Re-enter to confirm"
                style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none', fontFamily: 'monospace' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 4 }}>UPI ID (Optional)</label>
              <input
                value={upi} onChange={e => setUpi(e.target.value.toLowerCase())}
                placeholder="e.g. name@upi"
                style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none' }}
              />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 4 }}>Daily Transfer Limit (₹)</label>
              <input
                type="number" value={limit} onChange={e => setLimit(e.target.value)}
                placeholder="100000"
                style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
            <button
              type="button" onClick={onClose}
              style={{ flex: 1, background: c.white, border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '11px', fontWeight: 700, fontSize: 13, cursor: 'pointer', color: c.gray600 }}>
              Cancel
            </button>
            <button
              type="submit"
              style={{ flex: 2, background: c.primary, color: '#fff', border: 'none', borderRadius: 10, padding: '11px', fontWeight: 800, fontSize: 13, cursor: 'pointer', boxShadow: '0 4px 12px rgba(37,99,235,0.3)' }}>
              Save Beneficiary
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── MANAGE BENEFICIARIES MODAL ─────────────────────────────────────────────
function ManagePayeesModal({ payees, onClose, onDelete, onToggleFav, onAddNew }) {
  const [query, setQuery] = useState('');
  const filtered = payees.filter(p =>
    p.name.toLowerCase().includes(query.toLowerCase()) ||
    p.bank.toLowerCase().includes(query.toLowerCase()) ||
    p.acNo.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }}>
      <div style={{ background: c.white, borderRadius: 20, width: '100%', maxWidth: 580, maxHeight: '85vh', display: 'flex', flexDirection: 'column', padding: 24, boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontWeight: 900, fontSize: 18, color: c.gray900 }}>Manage Saved Beneficiaries</h3>
            <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>Total {payees.length} active beneficiaries</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            <Icon d={IC.cross} size={18} color={c.gray400} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
          <input
            value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Search payees by name, bank..."
            style={{ flex: 1, padding: '9px 12px', borderRadius: 10, border: `1px solid ${c.border}`, fontSize: 13, outline: 'none' }}
          />
          <button
            onClick={onAddNew}
            style={{ background: c.primary, color: '#fff', border: 'none', borderRadius: 10, padding: '0 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon d={IC.plus} size={14} color="#fff" /> Add New
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, paddingRight: 4 }}>
          {filtered.map(p => (
            <div
              key={p.id}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '12px 14px', borderRadius: 12, border: `1px solid ${c.border}`, background: c.gray50
              }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 38, height: 38, borderRadius: '50%', background: p.color || '#2563EB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, flexShrink: 0 }}>
                  {p.initials}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>{p.name}</span>
                    <button
                      onClick={() => onToggleFav(p.id)}
                      title={p.favorite ? 'Remove Favorite' : 'Mark Favorite'}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: 14 }}>
                      {p.favorite ? '★' : '☆'}
                    </button>
                  </div>
                  <div style={{ fontSize: 11, color: c.gray500, marginTop: 1 }}>
                    {p.bank} · A/C {p.acNo} · IFSC {p.ifsc}
                  </div>
                  {p.upi && (
                    <div style={{ fontSize: 10, color: c.primary, marginTop: 1 }}>
                      UPI: {p.upi}
                    </div>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ textAlign: 'right', marginRight: 6 }}>
                  <div style={{ fontSize: 10, color: c.gray400 }}>Daily Limit</div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: c.gray800 }}>₹{Number(p.limit || 100000).toLocaleString('en-IN')}</div>
                </div>
                <button
                  onClick={() => onDelete(p.id)}
                  title="Remove Payee"
                  style={{ background: '#fee2e2', color: c.red, border: 'none', borderRadius: 8, padding: '6px 10px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── ACCOUNT SELECTOR MODAL ─────────────────────────────────────────────────
function AccountSelectorModal({ accounts, selectedId, onSelect, onClose }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }}>
      <div style={{ background: c.white, borderRadius: 20, width: '100%', maxWidth: 440, padding: 22, boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontWeight: 900, fontSize: 16, color: c.gray900 }}>Select Debit Account</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            <Icon d={IC.cross} size={18} color={c.gray400} />
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {accounts.map(acc => {
            const isSel = acc.id === selectedId;
            return (
              <div
                key={acc.id}
                onClick={() => onSelect(acc.id)}
                style={{
                  border: isSel ? `2px solid ${c.primary}` : `1px solid ${c.border}`,
                  background: isSel ? '#eff6ff' : c.white,
                  borderRadius: 12, padding: '12px 14px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>{acc.account_type} Account</div>
                  <div style={{ fontSize: 12, color: c.gray500, fontFamily: 'monospace', marginTop: 2 }}>{acc.account_number}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 11, color: c.gray400 }}>Available Balance</div>
                  <div style={{ fontSize: 15, fontWeight: 900, color: c.green, marginTop: 1 }}>₹{fmt(acc.balance)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── TRANSFER RECEIPT ADVICE MODAL ──────────────────────────────────────────
function TransferReceiptModal({ receipt, onClose, onCopy }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.6)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }}>
      <div style={{
        background: c.white, borderRadius: 20, width: '100%', maxWidth: 520, maxHeight: '90vh',
        overflowY: 'auto', padding: 28, boxShadow: '0 25px 50px rgba(0,0,0,0.25)', position: 'relative'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: `2px dashed ${c.border}`, paddingBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: 'linear-gradient(135deg,#2563EB,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon d={IC.bank} size={20} color="white" />
            </div>
            <div>
              <div style={{ fontWeight: 900, fontSize: 15, color: c.gray900 }}>Next Best Bank</div>
              <div style={{ fontSize: 11, color: c.primary, fontWeight: 800, letterSpacing: 1 }}>TRANSACTION ADVICE</div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
            <Icon d={IC.cross} size={18} color={c.gray400} />
          </button>
        </div>

        {/* Status & Amount */}
        <div style={{ textAlign: 'center', margin: '20px 0 16px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: c.greenLight, color: c.green, padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 800 }}>
            <Icon d={IC.check} size={14} color={c.green} /> Payment Successful
          </div>
          <div style={{ fontSize: 32, fontWeight: 900, color: c.gray900, marginTop: 8 }}>
            ₹{Number(receipt.amount).toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>
            {new Date(receipt.timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
          </div>
        </div>

        {/* Key Values */}
        <div style={{ background: c.gray50, borderRadius: 14, padding: '14px 16px', border: `1px solid ${c.border}`, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            { label: 'Transaction Reference (UTR)', val: receipt.utr, copyable: true },
            { label: 'Payment Mode', val: `${receipt.mode} Transfer` },
            { label: 'Paid To Beneficiary', val: receipt.payee_name },
            { label: 'Beneficiary Bank', val: receipt.payee_bank },
            { label: 'Beneficiary Account / ID', val: receipt.payee_account },
            { label: 'Beneficiary IFSC', val: receipt.payee_ifsc },
            { label: 'Debited From Account', val: receipt.from_account_num },
            { label: 'Remarks / Purpose', val: receipt.remarks },
            { label: 'Remaining Account Balance', val: `₹${Number(receipt.new_balance).toLocaleString('en-IN')}`, green: true },
          ].map(r => (
            <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
              <span style={{ color: c.gray500, fontWeight: 600 }}>{r.label}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontWeight: 800, color: r.green ? c.green : c.gray900, fontFamily: r.copyable ? 'monospace' : 'inherit' }}>
                  {r.val}
                </span>
                {r.copyable && (
                  <button
                    onClick={() => onCopy(r.val, 'UTR')}
                    title="Copy UTR"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                    <Icon d={IC.copy} size={13} color={c.primary} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Footer Disclaimer */}
        <div style={{ fontSize: 10, color: c.gray400, textAlign: 'center', marginTop: 16 }}>
          This is a computer-generated transfer receipt issued under the RBI RTGS/NEFT/IMPS Procedural Guidelines. No physical signature is required.
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
          <button
            onClick={() => window.print()}
            style={{ flex: 1, background: c.white, border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '11px', fontWeight: 700, fontSize: 13, cursor: 'pointer', color: c.gray700 }}>
            🖨️ Print Receipt
          </button>
          <button
            onClick={onClose}
            style={{ flex: 1, background: c.primary, color: '#fff', border: 'none', borderRadius: 10, padding: '11px', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}


// ─── PAY BILLS SECTION ───────────────────────────────────────────────────────
function BillsSection({ user, setActive }) {
  const [activeTab, setActiveTab] = useState('PAY_BILLS'); // 'PAY_BILLS' | 'UPCOMING' | 'HISTORY'
  const [selectedCat, setSelectedCat] = useState(null);
  const [selectedProvider, setSelectedProvider] = useState('');
  const [consumerId, setConsumerId] = useState('');
  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  
  // Step workflow
  const [step, setStep] = useState('SELECT_BILLER'); // 'SELECT_BILLER' | 'BILL_DETAILS' | 'MPIN' | 'SUCCESS'
  const [mpin, setMpin] = useState('');
  const [mpinError, setMpinError] = useState('');
  
  // Fetch bill simulator
  const [fetching, setFetching] = useState(false);
  const [fetchedBill, setFetchedBill] = useState(null);
  const [fetchError, setFetchError] = useState('');
  
  // Accounts
  const [accounts, setAccounts] = useState([]);
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  
  // Recharge plans
  const [rechargeTab, setRechargeTab] = useState('Popular');
  const [selectedPlan, setSelectedPlan] = useState(null);
  
  // Offers / Promos
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState('');
  
  // Process & Receipt
  const [paying, setPaying] = useState(false);
  const [processingText, setProcessingText] = useState('Connecting to BBPS Gateway...');
  const [receipt, setReceipt] = useState(null);
  const [toast, setToast] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  // Categories & Billers configuration
  const categories = [
    {
      id: 'electricity',
      icon: '⚡',
      label: 'Electricity',
      color: '#D97706',
      bg: '#FEF3C7',
      group: 'UTILITIES',
      idLabel: 'Consumer Number (CA / Account No.)',
      placeholder: 'e.g. 102938475',
      providers: ['Tata Power', 'Adani Electricity', 'BSES Rajdhani Delhi', 'BESCOM Bengaluru', 'MSEB Mahavitaran', 'Torrent Power', 'WBSEDCL']
    },
    {
      id: 'mobile',
      icon: '📱',
      label: 'Mobile Recharge',
      color: '#059669',
      bg: '#D1FAE5',
      group: 'RECHARGE',
      idLabel: '10-Digit Mobile Number',
      placeholder: 'e.g. 9876543210',
      providers: ['Jio Prepaid', 'Airtel Prepaid', 'Vi (Vodafone Idea)', 'BSNL Prepaid', 'Jio Postpaid', 'Airtel Postpaid']
    },
    {
      id: 'water',
      icon: '💧',
      label: 'Water Bill',
      color: '#2563EB',
      bg: '#DBEAFE',
      group: 'UTILITIES',
      idLabel: 'K No. / RR Number / Consumer ID',
      placeholder: 'e.g. DEL-884920',
      providers: ['Delhi Jal Board', 'Bangalore Water Supply (BWSSB)', 'Brihanmumbai MC (BMC)', 'Hyderabad Water Board (HMWSSB)', 'Chennai Metrowater']
    },
    {
      id: 'broadband',
      icon: '🌐',
      label: 'Broadband & Wi-Fi',
      color: '#7C3AED',
      bg: '#EDE9FE',
      group: 'UTILITIES',
      idLabel: 'Account ID / Landline Number',
      placeholder: 'e.g. 0804928109 or ACT-9921',
      providers: ['JioFiber', 'Airtel Xstream Fiber', 'ACT Fibernet', 'Hathway Broadband', 'Tata Play Fiber', 'Excitel']
    },
    {
      id: 'gas',
      icon: '⛽',
      label: 'Gas & LPG Cylinder',
      color: '#DC2626',
      bg: '#FEE2E2',
      group: 'UTILITIES',
      idLabel: 'Consumer No. / 17-digit LPG ID',
      placeholder: 'e.g. 24891029384 or LPG-ID',
      providers: ['Indane Gas (IOCL)', 'Bharat Gas (BPCL)', 'HP Gas (HPCL)', 'Indraprastha Gas (IGL)', 'Mahanagar Gas (MGL)', 'Gujarat Gas']
    },
    {
      id: 'dth',
      icon: '📺',
      label: 'DTH / Cable TV',
      color: '#EA580C',
      bg: '#FFEDD5',
      group: 'RECHARGE',
      idLabel: 'Subscriber ID / Smart Card No.',
      placeholder: 'e.g. 1029481928',
      providers: ['Tata Play (Tata Sky)', 'Airtel Digital TV', 'Dish TV', 'Sun Direct', 'd2h (Videocon)']
    },
    {
      id: 'fastag',
      icon: '🚗',
      label: 'FASTag Recharge',
      color: '#0891B2',
      bg: '#CFFAFE',
      group: 'RECHARGE',
      idLabel: 'Vehicle Registration Number',
      placeholder: 'e.g. MH02DW8821',
      providers: ['Paytm Payments Bank FASTag', 'ICICI Bank FASTag', 'State Bank of India FASTag', 'HDFC Bank FASTag', 'IDFC FIRST FASTag', 'Axis Bank FASTag']
    },
    {
      id: 'creditcard',
      icon: '💳',
      label: 'Credit Card Bill',
      color: '#4F46E5',
      bg: '#E0E7FF',
      group: 'FINANCE',
      idLabel: 'Card Number (Last 4 digits or Full)',
      placeholder: 'e.g. 4532 8921 0029 4812',
      providers: ['HDFC Bank Credit Cards', 'SBI Card', 'ICICI Bank Cards', 'Axis Bank Credit Card', 'Kotak Mahindra Cards', 'American Express']
    },
    {
      id: 'education',
      icon: '🎓',
      label: 'Education & Fees',
      color: '#475569',
      bg: '#F1F5F9',
      group: 'FINANCE',
      idLabel: 'Student Enrollment / Roll Number',
      placeholder: 'e.g. ENR-2026-9041',
      providers: ['Delhi Public School (DPS)', 'Amity University', 'Kendriya Vidyalaya Sangathan', 'Ryan International School', 'Manipal University']
    },
    {
      id: 'rent',
      icon: '🏠',
      label: 'House Rent & Society',
      color: '#0D9488',
      bg: '#CCFBF1',
      group: 'FINANCE',
      idLabel: 'Flat No. / Tenancy Agreement Ref',
      placeholder: 'e.g. Wing B-402, Green Park',
      providers: ['MyGate Society Dues', 'NoBroker Society Pay', 'Housing.com RentPay', 'Standard Landlord Transfer']
    }
  ];

  // Mobile Recharge Plans Catalog
  const rechargePlans = {
    'Popular': [
      { id: 'p1', amount: 299, validity: '28 Days', data: '1.5 GB/Day', calls: 'Truly Unlimited', ott: 'Apollo 24|7 & Free Hellotunes', desc: 'Best-selling monthly combo pack with 100 SMS/day' },
      { id: 'p2', amount: 349, validity: '28 Days', data: '2.0 GB/Day', calls: 'Truly Unlimited', ott: 'SonyLIV + ZEE5 28d', desc: 'Hero Unlimited night data (12 AM - 6 AM)' },
      { id: 'p3', amount: 719, validity: '84 Days', data: '1.5 GB/Day', calls: 'Truly Unlimited', ott: 'Rewards Mini Pack', desc: 'Most popular 3-month savings plan' },
      { id: 'p4', amount: 839, validity: '84 Days', data: '2.0 GB/Day', calls: 'Truly Unlimited', ott: 'Disney+ Hotstar 3 Months', desc: 'Cricket & Entertainment combo pack' },
    ],
    'Unlimited 5G': [
      { id: 'p5', amount: 399, validity: '28 Days', data: '3.0 GB/Day + True 5G', calls: 'Truly Unlimited', ott: 'Unlimited 5G Data Access', desc: 'Ultra-high speed 5G unlimited browsing' },
      { id: 'p6', amount: 999, validity: '84 Days', data: '3.0 GB/Day + True 5G', calls: 'Truly Unlimited', ott: 'Amazon Prime Video Mobile 84d', desc: 'Heavy streamer 5G flagship combo' },
    ],
    'Annual Plans': [
      { id: 'p7', amount: 2999, validity: '365 Days', data: '2.0 GB/Day', calls: 'Truly Unlimited', ott: 'Yearly Disney+ Hotstar Mobile', desc: 'One year hassle-free prepaid connection' },
      { id: 'p8', amount: 3599, validity: '365 Days', data: '2.5 GB/Day + 5G', calls: 'Truly Unlimited', ott: 'SonyLIV + ZEE5 1 Year', desc: 'Ultimate all-in-one annual pack' },
    ],
    'Data Add-on': [
      { id: 'p9', amount: 19, validity: '1 Day', data: '1.0 GB High Speed', calls: 'NA', ott: 'Data Booster', desc: 'Instant booster when daily quota expires' },
      { id: 'p10', amount: 65, validity: 'Existing Pack', data: '4.0 GB High Speed', calls: 'NA', ott: 'Work from home booster', desc: 'Valid till current base pack validity' },
      { id: 'p11', amount: 181, validity: '30 Days', data: '30 GB Bulk Data', calls: 'NA', ott: 'No Daily Limit', desc: 'Use anytime within 30 days' },
    ]
  };

  // Mock Upcoming Bills
  const [upcomingBills, setUpcomingBills] = useState([
    {
      id: 'up-1',
      catId: 'electricity',
      catLabel: 'Electricity',
      provider: 'Tata Power',
      icon: '⚡',
      color: '#D97706',
      consumerId: '902819281',
      dueDate: 'In 3 days (11 Mar)',
      amount: 1420,
      lateFee: 50,
      billNumber: 'TP-MUM-89210'
    },
    {
      id: 'up-2',
      catId: 'broadband',
      catLabel: 'Broadband & Wi-Fi',
      provider: 'Airtel Xstream Fiber',
      icon: '🌐',
      color: '#7C3AED',
      consumerId: '080-4928109',
      dueDate: 'In 6 days (14 Mar)',
      amount: 999,
      lateFee: 40,
      billNumber: 'AX-FBR-44910'
    },
    {
      id: 'up-3',
      catId: 'gas',
      catLabel: 'Gas & LPG Cylinder',
      provider: 'Mahanagar Gas (MGL)',
      icon: '⛽',
      color: '#DC2626',
      consumerId: 'MGL-788910',
      dueDate: 'In 9 days (17 Mar)',
      amount: 780,
      lateFee: 25,
      billNumber: 'MGL-BIL-0912'
    }
  ]);

  // Mock Recent History
  const [billHistory, setBillHistory] = useState([
    { id: 'tx-b1', biller: 'Jio Prepaid (9876543210)', amount: 299, date: '04 Mar 2026', bbpsRef: 'BBPS984710294812', status: 'SUCCESS', icon: '📱', cat: 'Mobile Recharge' },
    { id: 'tx-b2', biller: 'Adani Electricity (109283746)', amount: 2150, date: '26 Feb 2026', bbpsRef: 'BBPS883920194821', status: 'SUCCESS', icon: '⚡', cat: 'Electricity' },
    { id: 'tx-b3', biller: 'ICICI Bank FASTag (MH02DW8821)', amount: 1000, date: '19 Feb 2026', bbpsRef: 'BBPS773619284019', status: 'SUCCESS', icon: '🚗', cat: 'FASTag' },
    { id: 'tx-b4', biller: 'Indane Gas Refill (LPG-99218)', amount: 903, date: '11 Feb 2026', bbpsRef: 'BBPS662819304918', status: 'SUCCESS', icon: '⛽', cat: 'Gas & LPG' },
  ]);

  // Load user accounts
  useEffect(() => {
    api.getAccounts().then(res => {
      const accs = Array.isArray(res) ? res : res.accounts || [];
      setAccounts(accs);
      if (accs.length > 0 && !selectedAccountId) {
        setSelectedAccountId(accs[0].id);
      }
    }).catch(() => {
      setAccounts([
        { id: 'acc-def-1', account_number: '•••• 4521', account_type: 'SAVINGS', balance: 54320.50 }
      ]);
    });
  }, []);

  // Filter categories
  const filteredCategories = categories.filter(c => {
    const matchSearch = c.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.providers.some(p => p.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchGroup = catFilter === 'ALL' || c.group === catFilter;
    return matchSearch && matchGroup;
  });

  // Handle select category
  const handleSelectCategory = (cat) => {
    setSelectedCat(cat);
    setSelectedProvider(cat.providers[0] || '');
    setConsumerId('');
    setAmount('');
    setFetchedBill(null);
    setFetchError('');
    setSelectedPlan(null);
    setStep('BILL_DETAILS');
  };

  // Handle Pay from Upcoming list
  const handlePayUpcoming = (bill) => {
    const matchedCat = categories.find(c => c.id === bill.catId) || categories[0];
    setSelectedCat(matchedCat);
    setSelectedProvider(bill.provider);
    setConsumerId(bill.consumerId);
    setAmount(bill.amount.toString());
    setFetchedBill({
      biller: bill.provider,
      category: matchedCat.label,
      consumer_id: bill.consumerId,
      customer_name: (user?.name || 'RAJ SHARMA').toUpperCase(),
      bill_number: bill.billNumber,
      bill_date: '01 Mar 2026',
      due_date: bill.dueDate,
      amount: bill.amount,
      late_fee: bill.lateFee,
      status: 'UNPAID'
    });
    setStep('BILL_DETAILS');
    setActiveTab('PAY_BILLS');
  };

  // Simulate Fetch Bill
  const handleFetchBill = async () => {
    if (!consumerId.trim()) {
      setFetchError('Please enter a valid Consumer / Account number first.');
      return;
    }
    setFetching(true);
    setFetchError('');
    try {
      const res = await api.fetchBill({
        category: selectedCat?.label || 'Electricity',
        biller: selectedProvider,
        consumer_id: consumerId
      });
      setFetchedBill(res);
      setAmount(res.amount.toString());
      showToast('Bill fetched successfully from BBPS registry!');
    } catch (err) {
      setFetchError(err.message || 'Unable to fetch bill. Please check the consumer number or enter amount manually.');
    } finally {
      setFetching(false);
    }
  };

  // Promo Code Validation
  const handleApplyPromo = () => {
    setPromoError('');
    const code = promoCode.trim().toUpperCase();
    if (!code) return;
    
    const numAmt = Number(amount) || 0;
    if (code === 'BILL50') {
      if (numAmt < 500) {
        setPromoError('BILL50 requires minimum bill amount of ₹500');
        return;
      }
      setAppliedPromo({ code: 'BILL50', discount: 50, label: '₹50 Flat Cashback' });
      showToast('Coupon BILL50 applied! ₹50 Instant Cashback.');
    } else if (code === 'SUPER10') {
      const disc = Math.min(Math.round(numAmt * 0.10), 30);
      setAppliedPromo({ code: 'SUPER10', discount: disc, label: `₹${disc} (10% Off)` });
      showToast(`Coupon SUPER10 applied! ₹${disc} discount.`);
    } else if (code === 'SAVEGAS') {
      if (selectedCat?.id !== 'gas') {
        setPromoError('SAVEGAS is only valid for Gas & LPG Cylinder payments');
        return;
      }
      setAppliedPromo({ code: 'SAVEGAS', discount: 25, label: '₹25 Cylinder Subsidy Cashback' });
      showToast('Coupon SAVEGAS applied! ₹25 Cashback.');
    } else {
      setPromoError('Invalid coupon code. Try BILL50 or SUPER10');
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoCode('');
  };

  const finalPayableAmount = Math.max(0, (Number(amount) || 0) - (appliedPromo?.discount || 0));

  // Proceed to MPIN
  const handleProceedToMpin = () => {
    if (!selectedProvider) {
      alert('Please select an operator / biller');
      return;
    }
    if (!consumerId.trim()) {
      alert(`Please enter your ${selectedCat?.idLabel || 'Account number'}`);
      return;
    }
    if (!amount || Number(amount) <= 0) {
      alert('Please enter a valid bill amount');
      return;
    }
    
    // Check balance
    const currentAcc = accounts.find(a => a.id === selectedAccountId) || accounts[0];
    if (currentAcc && currentAcc.balance < finalPayableAmount) {
      alert(`Insufficient account balance in ${currentAcc.account_type}. Available: ₹${currentAcc.balance.toLocaleString('en-IN')}`);
      return;
    }

    setMpin('');
    setMpinError('');
    setStep('MPIN');
  };

  // Submit Payment with MPIN
  const handleConfirmPayment = async () => {
    if (mpin.length < 4) {
      setMpinError('Please enter your 4-digit Transaction MPIN');
      return;
    }

    setPaying(true);
    setProcessingText('Verifying credentials with BBPS switch...');
    
    setTimeout(() => {
      setProcessingText('Debiting selected bank account...');
    }, 900);

    setTimeout(async () => {
      try {
        const payload = {
          biller: selectedProvider,
          category: selectedCat?.label || 'Utilities',
          consumer_id: consumerId,
          mobile: consumerId,
          amount: finalPayableAmount,
          account_id: selectedAccountId,
          remarks: remarks || `${selectedCat?.label} Payment`
        };

        const res = await api.payBill(payload);
        
        const completeReceipt = {
          ...res,
          category: selectedCat?.label || 'Bill Payment',
          provider: selectedProvider,
          consumerId: consumerId,
          grossAmount: Number(amount),
          discount: appliedPromo?.discount || 0,
          netAmount: finalPayableAmount,
          accountDebited: accounts.find(a => a.id === selectedAccountId)?.account_number || '•••• 4521',
          accountType: accounts.find(a => a.id === selectedAccountId)?.account_type || 'SAVINGS',
          date: new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
          planDetails: selectedPlan
        };

        setReceipt(completeReceipt);
        setStep('SUCCESS');

        // Update local history
        setBillHistory(prev => [
          {
            id: res.transaction_id || `tx-${Date.now()}`,
            biller: `${selectedProvider} (${consumerId})`,
            amount: finalPayableAmount,
            date: 'Today',
            bbpsRef: res.bbps_ref || `BBPS${Math.floor(100000000000 + Math.random() * 900000000000)}`,
            status: 'SUCCESS',
            icon: selectedCat?.icon || '⚡',
            cat: selectedCat?.label || 'Bill'
          },
          ...prev
        ]);

        // Remove from upcoming if matched
        setUpcomingBills(prev => prev.filter(u => u.consumerId !== consumerId));

      } catch (err) {
        alert(err.message || 'Bill payment failed. Please try again.');
        setStep('BILL_DETAILS');
      } finally {
        setPaying(false);
      }
    }, 1800);
  };

  // Reset form for next payment
  const handleReset = () => {
    setSelectedCat(null);
    setSelectedProvider('');
    setConsumerId('');
    setAmount('');
    setRemarks('');
    setFetchedBill(null);
    setSelectedPlan(null);
    setAppliedPromo(null);
    setPromoCode('');
    setMpin('');
    setMpinError('');
    setReceipt(null);
    setStep('SELECT_BILLER');
  };

  // Printable receipt
  const handlePrintReceipt = () => {
    if (!receipt) return;
    const w = window.open('', '_blank');
    w.document.write(`
      <html>
        <head>
          <title>BBPS Receipt - ${receipt.bbps_ref || 'Payment'}</title>
          <style>
            body { font-family: 'Segoe UI', system-ui, sans-serif; padding: 40px; color: #1e293b; }
            .card { border: 1.5px solid #e2e8f0; border-radius: 12px; max-width: 500px; margin: 0 auto; padding: 30px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
            .header { text-align: center; border-bottom: 2px dashed #cbd5e1; padding-bottom: 20px; }
            .badge { display: inline-block; background: #dcfce7; color: #166534; font-weight: 700; font-size: 12px; padding: 4px 12px; border-radius: 20px; margin-top: 8px; }
            .row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
            .row.total { font-size: 18px; font-weight: 800; color: #0f172a; border-top: 2px solid #0f172a; border-bottom: none; margin-top: 10px; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; line-height: 1.5; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header">
              <div style="font-size: 28px; font-weight: 900; color: #1e3a8a;">NEXT BEST BANK</div>
              <div style="font-size: 13px; color: #64748b; font-weight: 600;">Bharat Bill Payment System (BBPS) Receipt</div>
              <div class="badge">PAYMENT SUCCESSFUL</div>
            </div>
            <div style="padding-top: 20px;">
              <div class="row"><span style="color:#64748b;">BBPS Ref No:</span><strong>${receipt.bbps_ref || 'BBPS984710293847'}</strong></div>
              <div class="row"><span style="color:#64748b;">Transaction ID:</span><strong>${receipt.transaction_id || 'TXN-0012'}</strong></div>
              <div class="row"><span style="color:#64748b;">Biller / Operator:</span><strong>${receipt.provider || receipt.biller}</strong></div>
              <div class="row"><span style="color:#64748b;">Category:</span><strong>${receipt.category}</strong></div>
              <div class="row"><span style="color:#64748b;">Consumer / Acc No:</span><strong>${receipt.consumerId}</strong></div>
              <div class="row"><span style="color:#64748b;">Debited Account:</span><strong>${receipt.accountType} (${receipt.accountDebited})</strong></div>
              <div class="row"><span style="color:#64748b;">Date & Time:</span><strong>${receipt.date}</strong></div>
              <div class="row"><span style="color:#64748b;">Bill Amount:</span><span>₹${Number(receipt.grossAmount).toLocaleString('en-IN')}</span></div>
              ${receipt.discount > 0 ? `<div class="row" style="color:#16a34a;"><span>Promo Discount:</span><span>-₹${receipt.discount}</span></div>` : ''}
              <div class="row total"><span>Total Paid:</span><span>₹${Number(receipt.netAmount).toLocaleString('en-IN')}</span></div>
            </div>
            <div class="footer">
              This is a computer generated electronic receipt verified under NPCI Bharat BillPay standards. No physical signature required.
            </div>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `);
    w.document.close();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Top Banner & Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <SectionHeader title="Pay Bills & Recharge" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#EFF6FF', border: '1px solid #BFDBFE', padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, color: '#1D4ED8' }}>
              <span>🛡️</span> BBPS Certified
            </div>
          </div>
          <p style={{ color: c.gray500, fontSize: 13, margin: '4px 0 0 0' }}>
            Instant electricity, water, gas, mobile recharge & utility settlements guaranteed by NPCI.
          </p>
        </div>

        {/* Action Tabs */}
        <div style={{ display: 'flex', background: c.gray100, padding: 4, borderRadius: 12, gap: 4 }}>
          {[
            { id: 'PAY_BILLS', label: 'All Billers', icon: '⚡' },
            { id: 'UPCOMING', label: `Upcoming Due (${upcomingBills.length})`, icon: '📅' },
            { id: 'HISTORY', label: 'Payment History', icon: '📜' }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => { setActiveTab(t.id); if (step === 'SUCCESS') handleReset(); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 9,
                border: 'none',
                background: activeTab === t.id ? c.white : 'transparent',
                color: activeTab === t.id ? c.gray900 : c.gray600,
                fontWeight: activeTab === t.id ? 800 : 600,
                fontSize: 13,
                cursor: 'pointer',
                boxShadow: activeTab === t.id ? '0 2px 4px rgba(0,0,0,0.06)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <span>{t.icon}</span> {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Toast alert */}
      {toast && (
        <div style={{ background: '#10B981', color: '#fff', padding: '10px 18px', borderRadius: 10, fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 4px 12px rgba(16,185,129,0.3)', animation: 'slideIn 0.3s ease' }}>
          <span>✅</span> {toast}
        </div>
      )}

      {/* ─── TAB 1: UPCOMING DUE BILLS ─── */}
      {activeTab === 'UPCOMING' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ ...sxCard, background: 'linear-gradient(135deg, #F0FDF4 0%, #DCFCE7 100%)', border: '1px solid #86EFAC', padding: '18px 24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 900, color: '#166534' }}>⚡ Smart Bill Tracker Active</div>
                <div style={{ fontSize: 13, color: '#15803D', marginTop: 2 }}>You have {upcomingBills.length} unpaid bills linked to your registered phone number. Pay before due date to avoid late fees.</div>
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, color: '#166534' }}>
                Total Due: ₹{upcomingBills.reduce((acc, b) => acc + b.amount, 0).toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {upcomingBills.length === 0 ? (
            <div style={{ ...sxCard, textAlign: 'center', padding: 50, color: c.gray500 }}>
              <div style={{ fontSize: 44, marginBottom: 10 }}>🎉</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: c.gray800 }}>All Caught Up!</div>
              <div style={{ fontSize: 13, color: c.gray500, marginTop: 4 }}>No pending or due bills found for your linked accounts.</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
              {upcomingBills.map(bill => (
                <div key={bill.id} style={{ ...sxCard, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 20, borderTop: `4px solid ${bill.color}` }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 42, height: 42, borderRadius: 12, background: `${bill.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
                          {bill.icon}
                        </div>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 15, color: c.gray900 }}>{bill.provider}</div>
                          <div style={{ fontSize: 11, color: c.gray500, fontWeight: 600 }}>{bill.catLabel} · Acc #{bill.consumerId}</div>
                        </div>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 800, color: '#B45309', background: '#FEF3C7', padding: '3px 8px', borderRadius: 6 }}>
                        {bill.dueDate}
                      </span>
                    </div>

                    <div style={{ background: c.gray50, padding: 12, borderRadius: 10, margin: '10px 0 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, color: c.gray600 }}>Due Amount:</span>
                      <span style={{ fontSize: 18, fontWeight: 900, color: c.gray900 }}>₹{bill.amount.toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handlePayUpcoming(bill)}
                    style={{
                      width: '100%',
                      background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
                      color: '#fff',
                      border: 'none',
                      borderRadius: 10,
                      padding: '11px',
                      fontWeight: 800,
                      fontSize: 14,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6
                    }}
                  >
                    <span>⚡ Pay Now</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 2: BILL HISTORY ─── */}
      {activeTab === 'HISTORY' && (
        <div style={sxCard}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, color: c.gray900 }}>Utility & Recharge History</div>
              <div style={{ fontSize: 12, color: c.gray500 }}>All payments processed with Bharat BillPay electronic receipts</div>
            </div>
            <button
              onClick={() => setActive('Transactions')}
              style={{ background: 'none', border: `1px solid ${c.border}`, borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 700, color: c.primary, cursor: 'pointer' }}
            >
              Full Passbook →
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
              <thead>
                <tr style={{ background: c.gray50, borderBottom: `1.5px solid ${c.border}` }}>
                  <th style={{ padding: '12px 14px', color: c.gray600, fontWeight: 700 }}>Biller / Consumer</th>
                  <th style={{ padding: '12px 14px', color: c.gray600, fontWeight: 700 }}>Category</th>
                  <th style={{ padding: '12px 14px', color: c.gray600, fontWeight: 700 }}>BBPS Reference</th>
                  <th style={{ padding: '12px 14px', color: c.gray600, fontWeight: 700 }}>Date</th>
                  <th style={{ padding: '12px 14px', color: c.gray600, fontWeight: 700 }}>Amount</th>
                  <th style={{ padding: '12px 14px', color: c.gray600, fontWeight: 700 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {billHistory.map((item, idx) => (
                  <tr key={item.id || idx} style={{ borderBottom: `1px solid ${c.gray100}` }}>
                    <td style={{ padding: '14px', fontWeight: 700, color: c.gray900, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 16 }}>{item.icon}</span> {item.biller}
                    </td>
                    <td style={{ padding: '14px', color: c.gray600 }}>{item.cat}</td>
                    <td style={{ padding: '14px', fontFamily: 'monospace', color: c.primary, fontWeight: 600 }}>{item.bbpsRef}</td>
                    <td style={{ padding: '14px', color: c.gray500 }}>{item.date}</td>
                    <td style={{ padding: '14px', fontWeight: 800, color: c.gray900 }}>₹{Number(item.amount).toLocaleString('en-IN')}</td>
                    <td style={{ padding: '14px' }}>
                      <span style={{ background: '#DCFCE7', color: '#166534', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 800 }}>
                        ● SUCCESS
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── TAB 3: MAIN BILL PAYMENT WIZARD ─── */}
      {activeTab === 'PAY_BILLS' && (
        <>
          {/* STEP 1: SUCCESS RECEIPT */}
          {step === 'SUCCESS' && receipt && (
            <div style={{ ...sxCard, maxWidth: 640, margin: '0 auto', padding: '36px 30px', textAlign: 'center', borderTop: `6px solid ${c.green}` }}>
              <div style={{ width: 72, height: 72, borderRadius: '50%', background: '#DCFCE7', color: '#166534', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, margin: '0 auto 16px', boxShadow: '0 8px 24px rgba(22,101,52,0.15)' }}>
                ✓
              </div>
              
              <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.5, color: '#16A34A', textTransform: 'uppercase' }}>
                Payment Confirmed & Settled
              </div>
              <h2 style={{ fontSize: 24, fontWeight: 900, color: c.gray900, margin: '6px 0 4px' }}>
                ₹{Number(receipt.netAmount).toLocaleString('en-IN')} Paid Successfully!
              </h2>
              <p style={{ fontSize: 13, color: c.gray500, margin: '0 0 24px' }}>
                To <strong style={{ color: c.gray800 }}>{receipt.provider || receipt.biller}</strong> for Consumer ID: <strong style={{ color: c.gray800 }}>{receipt.consumerId}</strong>
              </p>

              {/* BBPS Receipt Details Card */}
              <div style={{ background: c.gray50, borderRadius: 14, padding: 18, border: `1px solid ${c.border}`, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: c.gray500 }}>BBPS Reference No:</span>
                  <span style={{ fontWeight: 800, fontFamily: 'monospace', color: c.primary }}>{receipt.bbps_ref || 'BBPS982710293847'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: c.gray500 }}>Transaction ID:</span>
                  <span style={{ fontWeight: 700, fontFamily: 'monospace', color: c.gray800 }}>{receipt.transaction_id || 'TXN-90218'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: c.gray500 }}>Payment Method:</span>
                  <span style={{ fontWeight: 700, color: c.gray800 }}>{receipt.accountType} (A/C {receipt.accountDebited})</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: c.gray500 }}>Date & Time:</span>
                  <span style={{ fontWeight: 600, color: c.gray800 }}>{receipt.date}</span>
                </div>
                {receipt.discount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#16A34A', fontWeight: 700 }}>
                    <span>Coupon Savings:</span>
                    <span>-₹{receipt.discount}</span>
                  </div>
                )}
                <div style={{ borderTop: `1px dashed ${c.border}`, paddingTop: 10, display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 900 }}>
                  <span style={{ color: c.gray900 }}>Updated Account Balance:</span>
                  <span style={{ color: c.green }}>₹{Number(receipt.new_balance || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={handlePrintReceipt}
                  style={{ background: c.gray100, border: `1px solid ${c.border}`, borderRadius: 10, padding: '12px 20px', fontWeight: 700, fontSize: 13, color: c.gray800, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <span>🖨️</span> Print / Download Receipt
                </button>
                <button
                  onClick={handleReset}
                  style={{ background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: '#fff', border: 'none', borderRadius: 10, padding: '12px 24px', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}
                >
                  Pay Another Bill
                </button>
                <button
                  onClick={() => setActive('Dashboard')}
                  style={{ background: 'transparent', border: 'none', color: c.primary, padding: '12px 16px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
                >
                  Go to Dashboard →
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: MPIN CONFIRMATION MODAL / SCREEN */}
          {step === 'MPIN' && (
            <div style={{ ...sxCard, maxWidth: 520, margin: '0 auto', padding: '32px 26px', textAlign: 'center' }}>
              <div style={{ fontSize: 36, marginBottom: 12 }}>🔒</div>
              <h3 style={{ fontSize: 20, fontWeight: 900, color: c.gray900, margin: '0 0 6px' }}>Authorize Bill Payment</h3>
              <p style={{ fontSize: 13, color: c.gray500, margin: '0 0 20px' }}>
                Debiting <strong style={{ color: c.gray900 }}>₹{finalPayableAmount.toLocaleString('en-IN')}</strong> for <strong style={{ color: c.gray900 }}>{selectedProvider}</strong>
              </p>

              <div style={{ background: c.gray50, padding: 14, borderRadius: 12, border: `1px solid ${c.border}`, textAlign: 'left', marginBottom: 20, fontSize: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: c.gray500 }}>Consumer Number:</span>
                  <span style={{ fontWeight: 700, color: c.gray800 }}>{consumerId}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: c.gray500 }}>Debiting Account:</span>
                  <span style={{ fontWeight: 700, color: c.gray800 }}>
                    {accounts.find(a => a.id === selectedAccountId)?.account_type || 'Savings'} ({accounts.find(a => a.id === selectedAccountId)?.account_number || '•••• 4521'})
                  </span>
                </div>
                {appliedPromo && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16A34A', fontWeight: 700 }}>
                    <span>Offer Applied ({appliedPromo.code}):</span>
                    <span>-₹{appliedPromo.discount}</span>
                  </div>
                )}
              </div>

              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 8, textTransform: 'uppercase' }}>
                  Enter 4-Digit Banking MPIN
                </div>
                <input
                  type="password"
                  maxLength={4}
                  value={mpin}
                  onChange={e => { setMpin(e.target.value.replace(/\D/g, '')); setMpinError(''); }}
                  placeholder="••••"
                  autoFocus
                  style={{
                    width: 180,
                    textAlign: 'center',
                    padding: '12px 16px',
                    fontSize: 26,
                    fontWeight: 900,
                    letterSpacing: 10,
                    border: `2px solid ${mpinError ? c.red : c.primary}`,
                    borderRadius: 12,
                    outline: 'none',
                    margin: '0 auto',
                    display: 'block'
                  }}
                />
                {mpinError && <div style={{ color: c.red, fontSize: 12, fontWeight: 700, marginTop: 6 }}>{mpinError}</div>}
              </div>

              {paying ? (
                <div style={{ padding: '16px 0' }}>
                  <Spinner />
                  <div style={{ fontSize: 13, fontWeight: 700, color: c.primary, marginTop: 10 }}>{processingText}</div>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    onClick={() => setStep('BILL_DETAILS')}
                    style={{ flex: 1, background: c.gray100, border: `1px solid ${c.border}`, borderRadius: 10, padding: 12, fontWeight: 700, fontSize: 13, color: c.gray700, cursor: 'pointer' }}
                  >
                    ← Back
                  </button>
                  <button
                    onClick={handleConfirmPayment}
                    disabled={mpin.length < 4}
                    style={{
                      flex: 2,
                      background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
                      color: '#fff',
                      border: 'none',
                      borderRadius: 10,
                      padding: 12,
                      fontWeight: 800,
                      fontSize: 14,
                      cursor: 'pointer',
                      opacity: mpin.length < 4 ? 0.6 : 1
                    }}
                  >
                    Confirm & Pay ₹{finalPayableAmount.toLocaleString('en-IN')}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: BILL DETAILS & PAYMENT CONFIGURATION */}
          {step === 'BILL_DETAILS' && selectedCat && (
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 22 }}>
              {/* Left Column: Form & Providers */}
              <div style={{ ...sxCard, display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    onClick={() => setStep('SELECT_BILLER')}
                    style={{ background: 'none', border: 'none', color: c.primary, fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, padding: 0 }}
                  >
                    ← Change Biller Category
                  </button>
                  <span style={{ fontSize: 12, fontWeight: 800, color: selectedCat.color, background: selectedCat.bg, padding: '3px 8px', borderRadius: 6 }}>
                    {selectedCat.icon} {selectedCat.label}
                  </span>
                </div>

                {/* Operator / Provider dropdown */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6, textTransform: 'uppercase' }}>
                    Select Service Provider / Board
                  </label>
                  <select
                    value={selectedProvider}
                    onChange={e => { setSelectedProvider(e.target.value); setFetchedBill(null); }}
                    style={{ width: '100%', padding: '12px 14px', border: `1.5px solid ${c.border}`, borderRadius: 10, fontSize: 14, fontWeight: 600, color: c.gray900, outline: 'none', background: '#fff' }}
                  >
                    {selectedCat.providers.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                {/* Consumer ID input */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6, textTransform: 'uppercase' }}>
                    {selectedCat.idLabel}
                  </label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      type={selectedCat.id === 'mobile' ? 'tel' : 'text'}
                      maxLength={selectedCat.id === 'mobile' ? 10 : 30}
                      value={consumerId}
                      onChange={e => { setConsumerId(e.target.value); setFetchedBill(null); setFetchError(''); }}
                      placeholder={selectedCat.placeholder}
                      style={{ flex: 1, padding: '12px 14px', border: `1.5px solid ${c.border}`, borderRadius: 10, fontSize: 14, fontWeight: 600, outline: 'none' }}
                    />
                    {selectedCat.id !== 'mobile' && (
                      <button
                        onClick={handleFetchBill}
                        disabled={fetching || !consumerId.trim()}
                        style={{
                          background: '#EFF6FF',
                          border: '1.5px solid #BFDBFE',
                          borderRadius: 10,
                          padding: '0 16px',
                          color: '#1D4ED8',
                          fontWeight: 800,
                          fontSize: 13,
                          cursor: 'pointer',
                          opacity: fetching || !consumerId.trim() ? 0.6 : 1
                        }}
                      >
                        {fetching ? 'Fetching…' : 'Fetch Bill'}
                      </button>
                    )}
                  </div>
                  {fetchError && <div style={{ color: c.red, fontSize: 12, fontWeight: 600, marginTop: 4 }}>{fetchError}</div>}
                </div>

                {/* Mobile Recharge Plans Catalog (When Mobile is selected) */}
                {selectedCat.id === 'mobile' && (
                  <div style={{ border: `1px solid ${c.border}`, borderRadius: 12, padding: 14, background: c.gray50 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span style={{ fontSize: 12, fontWeight: 800, color: c.gray800 }}>Browse Recharge Plans</span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {['Popular', 'Unlimited 5G', 'Annual Plans', 'Data Add-on'].map(tab => (
                          <button
                            key={tab}
                            onClick={() => setRechargeTab(tab)}
                            style={{
                              border: 'none',
                              background: rechargeTab === tab ? c.primary : 'transparent',
                              color: rechargeTab === tab ? '#fff' : c.gray600,
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '4px 8px',
                              borderRadius: 6,
                              cursor: 'pointer'
                            }}
                          >
                            {tab}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
                      {(rechargePlans[rechargeTab] || []).map(plan => (
                        <div
                          key={plan.id}
                          onClick={() => { setSelectedPlan(plan); setAmount(plan.amount.toString()); }}
                          style={{
                            background: selectedPlan?.id === plan.id ? '#EFF6FF' : '#fff',
                            border: `1.5px solid ${selectedPlan?.id === plan.id ? c.primary : c.border}`,
                            borderRadius: 10,
                            padding: '10px 12px',
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontSize: 15, fontWeight: 900, color: c.gray900 }}>₹{plan.amount}</span>
                              <span style={{ fontSize: 11, fontWeight: 700, background: '#E2E8F0', padding: '2px 6px', borderRadius: 4 }}>{plan.validity}</span>
                              <span style={{ fontSize: 11, fontWeight: 700, color: '#059669', background: '#D1FAE5', padding: '2px 6px', borderRadius: 4 }}>{plan.data}</span>
                            </div>
                            <div style={{ fontSize: 11, color: c.gray500, marginTop: 3 }}>{plan.desc}</div>
                          </div>
                          <button
                            type="button"
                            style={{
                              background: selectedPlan?.id === plan.id ? c.primary : c.gray100,
                              color: selectedPlan?.id === plan.id ? '#fff' : c.gray700,
                              border: 'none',
                              borderRadius: 6,
                              padding: '5px 10px',
                              fontSize: 11,
                              fontWeight: 800
                            }}
                          >
                            {selectedPlan?.id === plan.id ? 'Selected' : 'Select'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Fetched Bill Preview Card */}
                {fetchedBill && (
                  <div style={{ background: '#EFF6FF', border: '1.5px solid #BFDBFE', borderRadius: 12, padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, fontWeight: 800, color: '#1E40AF' }}>✓ Verified BBPS Bill Fetched</span>
                      <span style={{ fontSize: 11, fontWeight: 700, background: '#DCFCE7', color: '#166534', padding: '2px 6px', borderRadius: 4 }}>Due {fetchedBill.due_date}</span>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: c.gray900 }}>Customer: {fetchedBill.customer_name}</div>
                    <div style={{ fontSize: 12, color: c.gray600 }}>Bill Ref: {fetchedBill.bill_number} · Bill Date: {fetchedBill.bill_date}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, paddingTop: 6, borderTop: '1px dashed #BFDBFE' }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: c.gray700 }}>Payable Net Amount:</span>
                      <span style={{ fontSize: 18, fontWeight: 900, color: '#1E40AF' }}>₹{fetchedBill.amount.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                )}

                {/* Amount Input */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6, textTransform: 'uppercase' }}>
                    Payment Amount (₹)
                  </label>
                  <input
                    type="number"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    placeholder="Enter amount to pay"
                    style={{ width: '100%', padding: '12px 14px', border: `1.5px solid ${c.border}`, borderRadius: 10, fontSize: 16, fontWeight: 800, outline: 'none' }}
                  />
                </div>

                {/* Optional Remarks */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: c.gray700, marginBottom: 6, textTransform: 'uppercase' }}>
                    Note / Remarks (Optional)
                  </label>
                  <input
                    type="text"
                    value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                    placeholder="e.g. March Maintenance / Home Wi-Fi"
                    style={{ width: '100%', padding: '10px 14px', border: `1.5px solid ${c.border}`, borderRadius: 10, fontSize: 13, outline: 'none' }}
                  />
                </div>
              </div>

              {/* Right Column: Account Selector, Coupons & Payment Summary */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Account to debit */}
                <div style={sxCard}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: c.gray900, marginBottom: 10 }}>Debit From Bank Account</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {accounts.map(acc => (
                      <div
                        key={acc.id}
                        onClick={() => setSelectedAccountId(acc.id)}
                        style={{
                          border: `1.5px solid ${selectedAccountId === acc.id ? c.primary : c.border}`,
                          background: selectedAccountId === acc.id ? '#EFF6FF' : '#fff',
                          borderRadius: 10,
                          padding: '10px 12px',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 13, color: c.gray900 }}>{acc.account_type} ACCOUNT</div>
                          <div style={{ fontSize: 11, color: c.gray500, fontFamily: 'monospace' }}>{acc.account_number}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>₹{Number(acc.balance).toLocaleString('en-IN')}</div>
                          <div style={{ fontSize: 10, color: c.green, fontWeight: 700 }}>Available</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Offers & Coupons Card */}
                <div style={sxCard}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: c.gray900, marginBottom: 10 }}>Apply Discount or Coupon</div>
                  {appliedPromo ? (
                    <div style={{ background: '#DCFCE7', border: '1px solid #86EFAC', borderRadius: 8, padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 13, color: '#166534' }}>Coupon: {appliedPromo.code}</div>
                        <div style={{ fontSize: 11, color: '#15803D' }}>{appliedPromo.label}</div>
                      </div>
                      <button onClick={handleRemovePromo} style={{ background: 'none', border: 'none', color: '#DC2626', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>Remove</button>
                    </div>
                  ) : (
                    <div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input
                          value={promoCode}
                          onChange={e => { setPromoCode(e.target.value); setPromoError(''); }}
                          placeholder="e.g. BILL50 or SUPER10"
                          style={{ flex: 1, padding: '9px 12px', border: `1px solid ${c.border}`, borderRadius: 8, fontSize: 12, fontWeight: 700, textTransform: 'uppercase' }}
                        />
                        <button
                          onClick={handleApplyPromo}
                          style={{ background: c.gray900, color: '#fff', border: 'none', borderRadius: 8, padding: '0 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                        >
                          Apply
                        </button>
                      </div>
                      {promoError && <div style={{ color: c.red, fontSize: 11, marginTop: 4, fontWeight: 600 }}>{promoError}</div>}
                      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                        {['BILL50', 'SUPER10'].map(code => (
                          <span
                            key={code}
                            onClick={() => { setPromoCode(code); }}
                            style={{ fontSize: 10, fontWeight: 800, background: c.gray100, color: c.primary, padding: '3px 6px', borderRadius: 4, cursor: 'pointer', border: '1px dashed #CBD5E1' }}
                          >
                            Use {code}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Final Breakdown & Proceed Button */}
                <div style={{ ...sxCard, background: c.gray50, border: `1.5px solid ${c.border}` }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: c.gray900, marginBottom: 12 }}>Payment Summary</div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: c.gray600 }}>
                      <span>Bill Amount:</span>
                      <span>₹{Number(amount || 0).toLocaleString('en-IN')}</span>
                    </div>
                    {appliedPromo && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16A34A', fontWeight: 700 }}>
                        <span>Discount ({appliedPromo.code}):</span>
                        <span>-₹{appliedPromo.discount}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: c.gray600 }}>
                      <span>BBPS Platform Fee:</span>
                      <span style={{ color: '#059669', fontWeight: 700 }}>FREE (₹0)</span>
                    </div>
                    <div style={{ borderTop: `1px dashed ${c.border}`, paddingTop: 10, display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 900, color: c.gray900 }}>
                      <span>Total Payable:</span>
                      <span style={{ color: c.primary }}>₹{finalPayableAmount.toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <button
                    onClick={handleProceedToMpin}
                    disabled={!amount || Number(amount) <= 0 || !consumerId.trim()}
                    style={{
                      width: '100%',
                      marginTop: 16,
                      background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
                      color: '#fff',
                      border: 'none',
                      borderRadius: 10,
                      padding: 14,
                      fontWeight: 800,
                      fontSize: 15,
                      cursor: 'pointer',
                      opacity: (!amount || Number(amount) <= 0 || !consumerId.trim()) ? 0.6 : 1,
                      boxShadow: '0 4px 12px rgba(37,99,235,0.25)'
                    }}
                  >
                    Proceed to Pay ₹{finalPayableAmount.toLocaleString('en-IN')} →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: SELECT CATEGORY / BILLER GRID (DEFAULT VIEW) */}
          {step === 'SELECT_BILLER' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Filter and Search Bar */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                {/* Search */}
                <div style={{ flex: 1, minWidth: 260, position: 'relative' }}>
                  <input
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search billers (e.g. Tata Power, Jio, Delhi Jal Board)..."
                    style={{
                      width: '100%',
                      padding: '11px 16px',
                      borderRadius: 10,
                      border: `1.5px solid ${c.border}`,
                      fontSize: 14,
                      outline: 'none',
                      background: '#fff'
                    }}
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      style={{ position: 'absolute', right: 12, top: 12, background: 'none', border: 'none', color: c.gray400, cursor: 'pointer' }}
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Filter chips */}
                <div style={{ display: 'flex', gap: 6 }}>
                  {[
                    { id: 'ALL', label: 'All Categories' },
                    { id: 'UTILITIES', label: '⚡ Utilities' },
                    { id: 'RECHARGE', label: '📱 Mobile & Fastag' },
                    { id: 'FINANCE', label: '💳 Cards & Rent' }
                  ].map(f => (
                    <button
                      key={f.id}
                      onClick={() => setCatFilter(f.id)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 8,
                        border: `1px solid ${catFilter === f.id ? c.primary : c.border}`,
                        background: catFilter === f.id ? '#EFF6FF' : '#fff',
                        color: catFilter === f.id ? c.primary : c.gray700,
                        fontWeight: catFilter === f.id ? 800 : 600,
                        fontSize: 12,
                        cursor: 'pointer'
                      }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Categories Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
                {filteredCategories.map(cat => (
                  <div
                    key={cat.id}
                    onClick={() => handleSelectCategory(cat)}
                    style={{
                      ...sxCard,
                      padding: '18px 16px',
                      cursor: 'pointer',
                      border: `1.5px solid ${c.border}`,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = cat.color;
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.08)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = c.border;
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 14,
                        background: cat.bg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 24,
                        flexShrink: 0
                      }}
                    >
                      {cat.icon}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>{cat.label}</div>
                      <div style={{ fontSize: 11, color: c.gray500, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {cat.providers.slice(0, 2).join(', ')} +more
                      </div>
                    </div>
                    <span style={{ color: c.gray400, fontSize: 14, fontWeight: 700 }}>→</span>
                  </div>
                ))}
              </div>

              {/* BBPS Assurance banner */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: c.gray50, border: `1px solid ${c.border}`, borderRadius: 12, padding: '14px 20px', marginTop: 10, flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 24 }}>🛡️</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: c.gray900 }}>Assured by Bharat BillPay (BBPS) & NPCI</div>
                    <div style={{ fontSize: 11, color: c.gray500 }}>Immediate payment confirmation message and electronic tax invoice generated.</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 16, fontSize: 12, color: c.gray600, fontWeight: 700 }}>
                  <span>✓ Zero Surcharge</span>
                  <span>✓ 256-bit Bank Encryption</span>
                  <span>✓ 100% Refund Guarantee</span>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── PROFILE & SETTINGS ──────────────────────────────────────────────────────
function ProfileSection({ user, onLogout }) {
  const [profile, setProfile]     = useState(null);
  const [loading, setLoading]     = useState(true);
  const [activeTab, setActiveTab] = useState('Profile Overview');
  const [copied, setCopied]       = useState(false);
  const [toast, setToast]         = useState('');
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Edit Personal Info State
  const [isEditing, setIsEditing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editForm, setEditForm]   = useState({
    name: '',
    email: '',
    phone: '',
    salary_band: '',
    dob: '1995-03-12',
    gender: 'Male',
    address: '12, Green Park, Andheri West, Mumbai, Maharashtra - 400058',
    pan: 'ABCDE1234F',
    aadhaar: 'XXXX XXXX 1234'
  });

  // Security Settings State
  const [currPass, setCurrPass]       = useState('');
  const [newPass, setNewPass]         = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [currPin, setCurrPin]         = useState('');
  const [newPin, setNewPin]           = useState('');
  const [twoFactor, setTwoFactor]     = useState(true);
  const [biometrics, setBiometrics]   = useState(true);
  const [loginAlerts, setLoginAlerts] = useState(true);

  // Preferences State
  const [language, setLanguage]       = useState('English');
  const [currency, setCurrency]       = useState('INR (₹)');
  const [theme, setTheme]             = useState('Light');
  const [accountNick, setAccountNick] = useState("Raj's Primary Account");
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts]     = useState(true);
  const [waAlerts, setWaAlerts]       = useState(true);
  const [promoAlerts, setPromoAlerts] = useState(false);

  // Linked Accounts State
  const [linkedList, setLinkedList]   = useState([
    { id: 1, type: 'UPI ID', title: 'rajsharma@okhdfcbank', sub: 'Primary UPI Handle', badge: 'Active Primary', isPrimary: true, icon: IC.send, iconBg: '#eff6ff', iconColor: c.primary },
    { id: 2, type: 'UPI ID', title: '9876543210@paytm', sub: 'Secondary UPI Handle', badge: 'Active', isPrimary: false, icon: IC.send, iconBg: '#eff6ff', iconColor: c.primary },
    { id: 3, type: 'Demat', title: 'HDFC Securities Demat', sub: 'BOID: 1208160001234567', badge: 'Connected', icon: IC.trending, iconBg: '#f5f3ff', iconColor: c.purple },
    { id: 4, type: 'Credit Card', title: 'Bank of Tomorrow Coral Visa', sub: 'Linked Card •••• 5678', badge: 'Active', icon: IC.cards, iconBg: '#fef3c7', iconColor: c.amber },
    { id: 5, type: 'Insurance', title: 'Max Life Smart Term', sub: 'Policy #POL-89421', badge: 'Active', icon: IC.shield, iconBg: '#d1fae5', iconColor: c.green }
  ]);
  const [newUpiId, setNewUpiId]       = useState('');
  const [showAddUpi, setShowAddUpi]   = useState(false);

  // Devices State
  const [devices, setDevices]         = useState([
    { id: 'dev-1', name: 'Windows 11 PC — Chrome 128', loc: 'Mumbai, Maharashtra · IP: 103.21.124.89', time: 'Active Now', isCurrent: true, icon: '💻' },
    { id: 'dev-2', name: 'iPhone 15 Pro — Safari Mobile', loc: 'Mumbai, India · IP: 49.36.110.12', time: '2 hours ago', isCurrent: false, icon: '📱' },
    { id: 'dev-3', name: 'iPad Air 5th Gen — Banking App', loc: 'Pune, Maharashtra · IP: 157.34.89.201', time: '3 days ago', isCurrent: false, icon: '📱' }
  ]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  useEffect(() => {
    api.getProfile().then(p => {
      setProfile(p);
      setEditForm(prev => ({
        ...prev,
        name: p.name || prev.name,
        email: p.email || prev.email,
        phone: p.phone || prev.phone,
        salary_band: p.salary_band || '₹50,000 - ₹1,00,000',
      }));
    }).catch(() => {
      setProfile(user);
      if (user) {
        setEditForm(prev => ({
          ...prev,
          name: user.name || prev.name,
          email: user.email || prev.email,
          phone: user.phone || prev.phone,
        }));
      }
    }).finally(() => setLoading(false));
  }, [user]);

  if (loading) return <Spinner />;
  const p = profile || user || {};

  const tabs = [
    'Profile Overview',
    'Personal Information',
    'Security Settings',
    'Preferences',
    'Linked Accounts',
    'Manage Devices',
  ];

  const handleCopyId = () => {
    const custId = p.id ? 'NBB' + String(p.id).replace(/-/g, '').slice(0, 8).toUpperCase() : 'NBB1002938';
    navigator.clipboard?.writeText(custId);
    setCopied(true);
    showToast('Customer ID copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  // ── Save Personal Info ──
  async function handleSaveProfile(e) {
    if (e) e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await api.updateProfile({
        name: editForm.name,
        email: editForm.email,
        phone: editForm.phone,
        salary_band: editForm.salary_band,
      });
      setProfile(updated);
      setIsEditing(false);
      showToast('✅ Profile information updated successfully in database!');
    } catch (err) {
      showToast('⚠️ Could not update profile: ' + err.message);
    }
    setSavingProfile(false);
  }

  // ── Save Security Password ──
  function handleUpdatePassword(e) {
    e.preventDefault();
    if (!newPass || newPass.length < 6) {
      showToast('⚠️ New password must be at least 6 characters');
      return;
    }
    if (newPass !== confirmPass) {
      showToast('⚠️ Passwords do not match');
      return;
    }
    setCurrPass(''); setNewPass(''); setConfirmPass('');
    showToast('✅ Login password updated successfully!');
  }

  // ── Save Security MPIN ──
  function handleUpdatePin(e) {
    e.preventDefault();
    if (newPin.length !== 4) {
      showToast('⚠️ MPIN must be exactly 4 digits');
      return;
    }
    setCurrPin(''); setNewPin('');
    showToast('✅ 4-Digit Transaction MPIN changed successfully!');
  }

  // ── Add UPI ──
  function handleAddUpi(e) {
    e.preventDefault();
    if (!newUpiId || !newUpiId.includes('@')) {
      showToast('⚠️ Please enter a valid UPI ID (e.g. name@bank)');
      return;
    }
    const newEntry = {
      id: Date.now(),
      type: 'UPI ID',
      title: newUpiId,
      sub: 'Secondary UPI Handle',
      badge: 'Active',
      isPrimary: false,
      icon: IC.send,
      iconBg: '#eff6ff',
      iconColor: c.primary,
    };
    setLinkedList([...linkedList, newEntry]);
    setNewUpiId('');
    setShowAddUpi(false);
    showToast('✅ UPI ID linked successfully!');
  }

  // ── Unlink Account ──
  function handleUnlink(id, title) {
    setLinkedList(linkedList.filter(item => item.id !== id));
    showToast(`Unlinked ${title}`);
  }

  // ── Revoke Device ──
  function handleRevokeDevice(id, name) {
    setDevices(devices.filter(d => d.id !== id));
    showToast(`Access revoked for ${name}`);
  }

  function handleRevokeAllOther() {
    setDevices(devices.filter(d => d.isCurrent));
    showToast('✅ Successfully logged out from all other 2 devices!');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0, position: 'relative' }}>

      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed', top: 24, right: 24, zIndex: 9999,
          background: '#0f172a', color: '#fff', padding: '12px 20px', borderRadius: 12,
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)', fontWeight: 700, fontSize: 13,
          display: 'flex', alignItems: 'center', gap: 10, animation: 'fadeIn 0.2s ease-out'
        }}>
          <span>{toast}</span>
        </div>
      )}

      {/* ── Top Title & Actions Bar ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <div>
          <h2 style={{ margin: 0, fontWeight: 900, fontSize: 22, color: c.gray900 }}>Profile &amp; Account Settings</h2>
          <div style={{ fontSize: 13, color: c.gray400, marginTop: 4 }}>
            Manage personal details, security settings, linked handles and active sessions.
          </div>
        </div>

        <button
          onClick={() => setShowLogoutModal(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: 8, background: '#fef2f2',
            border: '1.5px solid #fecaca', borderRadius: 10, padding: '9px 18px',
            color: '#ef4444', fontWeight: 800, fontSize: 13, cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(239,68,68,0.1)', transition: 'all 0.15s'
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#fee2e2'; }}
          onMouseLeave={e => { e.currentTarget.style.background = '#fef2f2'; }}
        >
          <Icon d={IC.logout} size={16} color="#ef4444" />
          <span>Log Out</span>
        </button>
      </div>

      {/* ── Tabs Bar ── */}
      <div style={{ display: 'flex', gap: 4, borderBottom: `2px solid ${c.border}`, marginBottom: 22, overflowX: 'auto' }}>
        {tabs.map(tab => {
          const isAct = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '11px 20px', fontSize: 13, fontWeight: 700, background: 'none', border: 'none',
                cursor: 'pointer', color: isAct ? c.primary : c.gray600,
                borderBottom: isAct ? `2.5px solid ${c.primary}` : '2.5px solid transparent',
                marginBottom: -2, transition: 'all 0.15s', whiteSpace: 'nowrap',
                display: 'flex', alignItems: 'center', gap: 8
              }}
            >
              <span>{tab}</span>
            </button>
          );
        })}
      </div>

      {/* ═════════════════════════════════════════════════════════════════════════
          TAB 1: PROFILE OVERVIEW
         ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Profile Overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Hero Profile Card */}
          <div style={{ ...sxCard, padding: '24px', display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 24, alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              {/* Avatar with Verified badge */}
              <div style={{ position: 'relative' }}>
                <div style={{
                  width: 76, height: 76, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #1e3a8a, #2563EB)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontWeight: 900, fontSize: 26,
                  boxShadow: '0 6px 16px rgba(37,99,235,0.25)',
                }}>
                  {(p.name || 'User').split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
                <div style={{
                  position: 'absolute', bottom: 0, right: 0,
                  width: 24, height: 24, borderRadius: '50%', background: '#059669',
                  border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontSize: 12, fontWeight: 900,
                }}>
                  ✓
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <h3 style={{ margin: 0, fontWeight: 900, fontSize: 20, color: c.gray900 }}>{p.name || 'User'}</h3>
                  <Badge color="#059669" bg="#d1fae5">KYC {p.kyc_status || 'VERIFIED'}</Badge>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: c.gray500, marginTop: 4 }}>
                  <span>Customer ID: <strong>{p.id ? 'NBB' + String(p.id).replace(/-/g, '').slice(0, 8).toUpperCase() : 'NBB1002938'}</strong></span>
                  <button onClick={handleCopyId} title="Copy Customer ID" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: copied ? c.green : c.gray400 }}>
                    <Icon d={IC.copy} size={13} color={copied ? c.green : c.gray400} />
                  </button>
                  {copied && <span style={{ fontSize: 10, color: c.green, fontWeight: 700 }}>Copied!</span>}
                </div>
                <div style={{ fontSize: 12, color: c.gray600, marginTop: 3 }}>✉️ {p.email || 'user@example.com'}</div>
                <div style={{ fontSize: 12, color: c.gray600, marginTop: 2 }}>📞 {p.phone ? `+91 ${p.phone}` : '+91 98765 43210'}</div>
              </div>
            </div>

            {/* Profile Completion & Quick Stats */}
            <div style={{ borderLeft: `1px solid ${c.border}`, paddingLeft: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 800, color: c.gray700 }}>Profile Health Score</span>
                <span style={{ fontSize: 13, fontWeight: 900, color: c.green }}>85% (Excellent)</span>
              </div>
              <div style={{ width: '100%', height: 8, background: c.gray200, borderRadius: 10, overflow: 'hidden' }}>
                <div style={{ width: '85%', height: '100%', background: 'linear-gradient(90deg,#059669,#10b981)', borderRadius: 10 }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 4 }}>
                <div style={{ background: '#f8fafc', borderRadius: 10, padding: '8px 12px', border: `1px solid ${c.border}` }}>
                  <div style={{ fontSize: 10, color: c.gray400, fontWeight: 700 }}>CREDIT SCORE</div>
                  <div style={{ fontSize: 16, fontWeight: 900, color: c.primary, marginTop: 2 }}>{p.credit_score || 780}</div>
                  <div style={{ fontSize: 10, color: c.green, fontWeight: 700 }}>CIBIL Tier-1</div>
                </div>
                <div style={{ background: '#f8fafc', borderRadius: 10, padding: '8px 12px', border: `1px solid ${c.border}` }}>
                  <div style={{ fontSize: 10, color: c.gray400, fontWeight: 700 }}>REWARD POINTS</div>
                  <div style={{ fontSize: 16, fontWeight: 900, color: '#d97706', marginTop: 2 }}>12,450</div>
                  <div style={{ fontSize: 10, color: c.gray600 }}>Worth ₹3,112.50</div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Shortcuts to Profile Sub-Sections */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
            {[
              { title: 'Personal Info', sub: 'Name, PAN, address, salary', tab: 'Personal Information', icon: IC.user, color: c.primary, bg: '#eff6ff' },
              { title: 'Security & 2FA', sub: 'Password, MPIN, 2FA toggle', tab: 'Security Settings', icon: IC.lock, color: '#7c3aed', bg: '#f5f3ff' },
              { title: 'Preferences', sub: 'Language, themes, alerts', tab: 'Preferences', icon: IC.settings, color: '#059669', bg: '#d1fae5' },
              { title: 'Manage Devices', sub: '3 active sessions connected', tab: 'Manage Devices', icon: IC.phone, color: '#d97706', bg: '#fffbeb' },
            ].map(item => (
              <div
                key={item.title}
                onClick={() => setActiveTab(item.tab)}
                style={{
                  ...sxCard, padding: '18px 16px', cursor: 'pointer', transition: 'all 0.15s',
                  display: 'flex', flexDirection: 'column', gap: 10,
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = item.color; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = c.border; e.currentTarget.style.transform = 'none'; }}
              >
                <div style={{ width: 38, height: 38, borderRadius: 10, background: item.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon d={item.icon} size={18} color={item.color} />
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: c.gray900 }}>{item.title}</div>
                  <div style={{ fontSize: 11, color: c.gray500, marginTop: 2 }}>{item.sub}</div>
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: item.color, display: 'flex', alignItems: 'center', gap: 4, marginTop: 'auto' }}>
                  <span>Configure</span>
                  <Icon d={IC.arrowR} size={12} color={item.color} />
                </div>
              </div>
            ))}
          </div>

          {/* Quick Banking Overview Grid */}
          <div style={sxCard}>
            <SectionHeader title="Linked Banking Summary" action="View Accounts →" onAction={() => setActiveTab('Linked Accounts')} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
              <div style={{ background: '#f8fafc', border: `1px solid ${c.border}`, borderRadius: 14, padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: c.gray600 }}>Primary Savings Account</span>
                  <Badge color={c.green}>Active</Badge>
                </div>
                <div style={{ fontSize: 18, fontWeight: 900, color: c.gray900 }}>₹1,24,560.00</div>
                <div style={{ fontSize: 11, color: c.gray400, marginTop: 4, fontFamily: 'monospace' }}>A/c: SB82910482</div>
              </div>

              <div style={{ background: '#f8fafc', border: `1px solid ${c.border}`, borderRadius: 14, padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: c.gray600 }}>Current Account</span>
                  <Badge color={c.green}>Active</Badge>
                </div>
                <div style={{ fontSize: 18, fontWeight: 900, color: c.gray900 }}>₹75,340.25</div>
                <div style={{ fontSize: 11, color: c.gray400, marginTop: 4, fontFamily: 'monospace' }}>A/c: CA93018241</div>
              </div>

              <div style={{ background: '#f8fafc', border: `1px solid ${c.border}`, borderRadius: 14, padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: c.gray600 }}>Fixed Deposit</span>
                  <Badge color={c.primary}>7.50% p.a.</Badge>
                </div>
                <div style={{ fontSize: 18, fontWeight: 900, color: c.gray900 }}>₹2,50,000.00</div>
                <div style={{ fontSize: 11, color: c.gray400, marginTop: 4, fontFamily: 'monospace' }}>A/c: FD10928374</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════
          TAB 2: PERSONAL INFORMATION (WORKING & EDITABLE)
         ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Personal Information' && (
        <div style={sxCard}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingBottom: 14, borderBottom: `1px solid ${c.border}` }}>
            <div>
              <h3 style={{ margin: 0, fontWeight: 800, fontSize: 17, color: c.gray900 }}>Personal Information</h3>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: c.gray500 }}>
                {isEditing ? 'Make changes to your verified banking information and click Save.' : 'Review and update your personal and contact details.'}
              </p>
            </div>
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                style={{
                  background: c.primary, color: '#fff', border: 'none', borderRadius: 10,
                  padding: '9px 18px', fontWeight: 700, fontSize: 13, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 6
                }}
              >
                <Icon d={IC.edit} size={15} color="#fff" />
                <span>Edit Profile</span>
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  style={{
                    background: c.gray100, color: c.gray700, border: 'none', borderRadius: 10,
                    padding: '9px 16px', fontWeight: 700, fontSize: 13, cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  disabled={savingProfile}
                  style={{
                    background: c.green, color: '#fff', border: 'none', borderRadius: 10,
                    padding: '9px 20px', fontWeight: 800, fontSize: 13, cursor: 'pointer',
                    opacity: savingProfile ? 0.7 : 1
                  }}
                >
                  {savingProfile ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            )}
          </div>

          <form onSubmit={handleSaveProfile} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <label style={{ display: 'block' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Full Legal Name</div>
              <input
                disabled={!isEditing}
                value={editForm.name}
                onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                style={{ width: '100%', border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '11px 14px', fontSize: 14, fontWeight: 600, background: isEditing ? '#fff' : '#f8fafc', color: c.gray900, outline: 'none', boxSizing: 'border-box' }}
              />
            </label>

            <label style={{ display: 'block' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Email Address</div>
              <input
                type="email"
                disabled={!isEditing}
                value={editForm.email}
                onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                style={{ width: '100%', border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '11px 14px', fontSize: 14, fontWeight: 600, background: isEditing ? '#fff' : '#f8fafc', color: c.gray900, outline: 'none', boxSizing: 'border-box' }}
              />
            </label>

            <label style={{ display: 'block' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Mobile Number</div>
              <input
                disabled={!isEditing}
                value={editForm.phone}
                onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                style={{ width: '100%', border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '11px 14px', fontSize: 14, fontWeight: 600, background: isEditing ? '#fff' : '#f8fafc', color: c.gray900, outline: 'none', boxSizing: 'border-box' }}
              />
            </label>

            <label style={{ display: 'block' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Salary Band / Income Range</div>
              <select
                disabled={!isEditing}
                value={editForm.salary_band}
                onChange={e => setEditForm({ ...editForm, salary_band: e.target.value })}
                style={{ width: '100%', border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '11px 14px', fontSize: 14, fontWeight: 600, background: isEditing ? '#fff' : '#f8fafc', color: c.gray900, outline: 'none', boxSizing: 'border-box' }}
              >
                <option value="₹25,000 - ₹50,000">₹25,000 - ₹50,000</option>
                <option value="₹50,000 - ₹1,00,000">₹50,000 - ₹1,00,000</option>
                <option value="₹1,00,000 - ₹2,00,000">₹1,00,000 - ₹2,00,000</option>
                <option value="₹2,00,000+">₹2,00,000+ per month</option>
              </select>
            </label>

            <label style={{ display: 'block' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Date of Birth</div>
              <input
                type="date"
                disabled={!isEditing}
                value={editForm.dob}
                onChange={e => setEditForm({ ...editForm, dob: e.target.value })}
                style={{ width: '100%', border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '11px 14px', fontSize: 14, fontWeight: 600, background: isEditing ? '#fff' : '#f8fafc', color: c.gray900, outline: 'none', boxSizing: 'border-box' }}
              />
            </label>

            <label style={{ display: 'block' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Gender</div>
              <select
                disabled={!isEditing}
                value={editForm.gender}
                onChange={e => setEditForm({ ...editForm, gender: e.target.value })}
                style={{ width: '100%', border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '11px 14px', fontSize: 14, fontWeight: 600, background: isEditing ? '#fff' : '#f8fafc', color: c.gray900, outline: 'none', boxSizing: 'border-box' }}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label style={{ display: 'block', gridColumn: '1 / -1' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Permanent Residential Address</div>
              <textarea
                rows={2}
                disabled={!isEditing}
                value={editForm.address}
                onChange={e => setEditForm({ ...editForm, address: e.target.value })}
                style={{ width: '100%', border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '11px 14px', fontSize: 14, fontWeight: 600, background: isEditing ? '#fff' : '#f8fafc', color: c.gray900, outline: 'none', boxSizing: 'border-box', resize: 'vertical' }}
              />
            </label>

            <div style={{ background: '#f8fafc', border: `1px solid ${c.border}`, borderRadius: 12, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 11, color: c.gray400, fontWeight: 700 }}>PAN CARD NUMBER</div>
                <div style={{ fontSize: 15, fontWeight: 800, color: c.gray900, fontFamily: 'monospace', marginTop: 2 }}>{editForm.pan}</div>
              </div>
              <Badge color={c.green}>Verified PAN</Badge>
            </div>

            <div style={{ background: '#f8fafc', border: `1px solid ${c.border}`, borderRadius: 12, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 11, color: c.gray400, fontWeight: 700 }}>AADHAAR UID</div>
                <div style={{ fontSize: 15, fontWeight: 800, color: c.gray900, fontFamily: 'monospace', marginTop: 2 }}>{editForm.aadhaar}</div>
              </div>
              <Badge color={c.green}>e-KYC Completed</Badge>
            </div>
          </form>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════
          TAB 3: SECURITY SETTINGS (WORKING & INTERACTIVE)
         ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Security Settings' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Change Login Password */}
          <div style={sxCard}>
            <h3 style={{ margin: '0 0 4px', fontWeight: 800, fontSize: 16, color: c.gray900 }}>Change Login Password</h3>
            <p style={{ margin: '0 0 16px', fontSize: 12, color: c.gray500 }}>Update your account login password periodically for optimal safety.</p>

            <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label>
                <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 5 }}>Current Password</div>
                <input
                  type="password" required value={currPass} onChange={e => setCurrPass(e.target.value)} placeholder="••••••••"
                  style={{ width: '100%', border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '10px 14px', fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
                />
              </label>

              <label>
                <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 5 }}>New Password</div>
                <input
                  type="password" required value={newPass} onChange={e => setNewPass(e.target.value)} placeholder="Minimum 6 characters"
                  style={{ width: '100%', border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '10px 14px', fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
                />
              </label>

              <label>
                <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 5 }}>Confirm New Password</div>
                <input
                  type="password" required value={confirmPass} onChange={e => setConfirmPass(e.target.value)} placeholder="Re-enter new password"
                  style={{ width: '100%', border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '10px 14px', fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
                />
              </label>

              <button
                type="submit"
                style={{
                  marginTop: 6, background: c.primary, color: '#fff', border: 'none', borderRadius: 10,
                  padding: '11px', fontWeight: 800, fontSize: 13, cursor: 'pointer'
                }}
              >
                Update Password
              </button>
            </form>
          </div>

          {/* Change UPI / Transaction MPIN */}
          <div style={sxCard}>
            <h3 style={{ margin: '0 0 4px', fontWeight: 800, fontSize: 16, color: c.gray900 }}>4-Digit Transaction MPIN</h3>
            <p style={{ margin: '0 0 16px', fontSize: 12, color: c.gray500 }}>Used to authorize funds transfers, bills and investments.</p>

            <form onSubmit={handleUpdatePin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label>
                <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 5 }}>Current 4-Digit MPIN</div>
                <input
                  type="password" maxLength={4} required value={currPin} onChange={e => setCurrPin(e.target.value)} placeholder="••••"
                  style={{ width: '100%', border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '10px 14px', fontSize: 16, fontWeight: 800, textAlign: 'center', letterSpacing: 8, outline: 'none', boxSizing: 'border-box' }}
                />
              </label>

              <label>
                <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 5 }}>New 4-Digit MPIN</div>
                <input
                  type="password" maxLength={4} required value={newPin} onChange={e => setNewPin(e.target.value)} placeholder="••••"
                  style={{ width: '100%', border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '10px 14px', fontSize: 16, fontWeight: 800, textAlign: 'center', letterSpacing: 8, outline: 'none', boxSizing: 'border-box' }}
                />
              </label>

              <button
                type="submit"
                style={{
                  marginTop: 6, background: '#059669', color: '#fff', border: 'none', borderRadius: 10,
                  padding: '11px', fontWeight: 800, fontSize: 13, cursor: 'pointer'
                }}
              >
                Update Transaction MPIN
              </button>
            </form>
          </div>

          {/* 2FA & Biometrics Toggles */}
          <div style={{ ...sxCard, gridColumn: '1 / -1' }}>
            <h3 style={{ margin: '0 0 16px', fontWeight: 800, fontSize: 16, color: c.gray900 }}>Authentication &amp; Access Controls</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: '#f8fafc', borderRadius: 12, border: `1px solid ${c.border}` }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>Two-Factor Authentication (2FA)</div>
                  <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>Requires an SMS OTP or Authenticator app code upon signing in.</div>
                </div>
                <button
                  type="button"
                  onClick={() => { setTwoFactor(!twoFactor); showToast(twoFactor ? '2FA disabled' : '2FA enabled successfully!'); }}
                  style={{
                    background: twoFactor ? c.green : c.gray200, color: twoFactor ? '#fff' : c.gray600,
                    border: 'none', borderRadius: 20, padding: '6px 16px', fontWeight: 800, fontSize: 12, cursor: 'pointer'
                  }}
                >
                  {twoFactor ? '✓ ENABLED' : 'DISABLED'}
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: '#f8fafc', borderRadius: 12, border: `1px solid ${c.border}` }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>Biometric Login (Touch ID / Face ID)</div>
                  <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>Unlock your mobile banking app with biometric hardware authentication.</div>
                </div>
                <button
                  type="button"
                  onClick={() => { setBiometrics(!biometrics); showToast(biometrics ? 'Biometrics disabled' : 'Biometrics activated!'); }}
                  style={{
                    background: biometrics ? c.green : c.gray200, color: biometrics ? '#fff' : c.gray600,
                    border: 'none', borderRadius: 20, padding: '6px 16px', fontWeight: 800, fontSize: 12, cursor: 'pointer'
                  }}
                >
                  {biometrics ? '✓ ENABLED' : 'DISABLED'}
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: '#f8fafc', borderRadius: 12, border: `1px solid ${c.border}` }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>Instant Login Alerts via SMS</div>
                  <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>Get an immediate notification if your account is accessed on an unrecognized device.</div>
                </div>
                <button
                  type="button"
                  onClick={() => { setLoginAlerts(!loginAlerts); showToast(loginAlerts ? 'Alerts disabled' : 'Login SMS alerts enabled!'); }}
                  style={{
                    background: loginAlerts ? c.green : c.gray200, color: loginAlerts ? '#fff' : c.gray600,
                    border: 'none', borderRadius: 20, padding: '6px 16px', fontWeight: 800, fontSize: 12, cursor: 'pointer'
                  }}
                >
                  {loginAlerts ? '✓ ACTIVE' : 'MUTED'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════
          TAB 4: PREFERENCES (WORKING & INTERACTIVE)
         ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Preferences' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Display & Language */}
          <div style={sxCard}>
            <h3 style={{ margin: '0 0 4px', fontWeight: 800, fontSize: 16, color: c.gray900 }}>Display &amp; Language</h3>
            <p style={{ margin: '0 0 16px', fontSize: 12, color: c.gray500 }}>Customize language, currencies and default view.</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <label>
                <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 5 }}>Language Preference</div>
                <select
                  value={language} onChange={e => { setLanguage(e.target.value); showToast(`Language changed to ${e.target.value}`); }}
                  style={{ width: '100%', border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '10px 14px', fontSize: 13, fontWeight: 600, outline: 'none' }}
                >
                  <option value="English">English (Default)</option>
                  <option value="Hindi">हिन्दी (Hindi)</option>
                  <option value="Marathi">मराठी (Marathi)</option>
                  <option value="Gujarati">ગુજરાતી (Gujarati)</option>
                  <option value="Tamil">தமிழ் (Tamil)</option>
                  <option value="Telugu">తెలుగు (Telugu)</option>
                </select>
              </label>

              <label>
                <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 5 }}>Primary Currency</div>
                <select
                  value={currency} onChange={e => { setCurrency(e.target.value); showToast(`Currency set to ${e.target.value}`); }}
                  style={{ width: '100%', border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '10px 14px', fontSize: 13, fontWeight: 600, outline: 'none' }}
                >
                  <option value="INR (₹)">Indian Rupee — INR (₹)</option>
                  <option value="USD ($)">US Dollar — USD ($)</option>
                  <option value="EUR (€)">Euro — EUR (€)</option>
                </select>
              </label>

              <label>
                <div style={{ fontSize: 11, fontWeight: 700, color: c.gray700, marginBottom: 5 }}>Primary Account Nickname</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    value={accountNick} onChange={e => setAccountNick(e.target.value)}
                    style={{ flex: 1, border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '10px 14px', fontSize: 13, fontWeight: 600, outline: 'none' }}
                  />
                  <button
                    onClick={() => showToast('✅ Account nickname saved!')}
                    style={{ background: c.primary, color: '#fff', border: 'none', borderRadius: 10, padding: '0 16px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}
                  >
                    Save
                  </button>
                </div>
              </label>
            </div>
          </div>

          {/* Theme & Visuals */}
          <div style={sxCard}>
            <h3 style={{ margin: '0 0 4px', fontWeight: 800, fontSize: 16, color: c.gray900 }}>Theme Mode</h3>
            <p style={{ margin: '0 0 16px', fontSize: 12, color: c.gray500 }}>Select your preferred dashboard appearance style.</p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 20 }}>
              {[
                { name: 'Light', desc: 'Crisp & Clean', bg: '#ffffff', border: '#cbd5e1' },
                { name: 'Dark Accent', desc: 'Midnight Blue', bg: '#0f172a', border: '#334155' },
                { name: 'System', desc: 'Match OS', bg: '#f1f5f9', border: '#94a3b8' },
              ].map(t => {
                const isSel = theme === t.name;
                return (
                  <div
                    key={t.name}
                    onClick={() => { setTheme(t.name); showToast(`Theme updated to ${t.name}`); }}
                    style={{
                      border: isSel ? `2px solid ${c.primary}` : `1px solid ${c.border}`,
                      borderRadius: 12, padding: '14px 12px', cursor: 'pointer', textAlign: 'center',
                      background: isSel ? '#eff6ff' : '#fff', transition: 'all 0.15s'
                    }}
                  >
                    <div style={{ width: 28, height: 28, borderRadius: 8, background: t.bg, border: `1px solid ${t.border}`, margin: '0 auto 8px' }} />
                    <div style={{ fontSize: 13, fontWeight: 800, color: c.gray900 }}>{t.name}</div>
                    <div style={{ fontSize: 10, color: c.gray500, marginTop: 2 }}>{t.desc}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Communication Channels */}
          <div style={{ ...sxCard, gridColumn: '1 / -1' }}>
            <h3 style={{ margin: '0 0 14px', fontWeight: 800, fontSize: 16, color: c.gray900 }}>Notifications &amp; Alerts</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: '#f8fafc', borderRadius: 12, border: `1px solid ${c.border}` }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: c.gray800 }}>Email Statements &amp; Tax Digests</span>
                <input type="checkbox" checked={emailAlerts} onChange={e => setEmailAlerts(e.target.checked)} style={{ width: 18, height: 18, cursor: 'pointer' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: '#f8fafc', borderRadius: 12, border: `1px solid ${c.border}` }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: c.gray800 }}>SMS Transaction Debits &gt; ₹500</span>
                <input type="checkbox" checked={smsAlerts} onChange={e => setSmsAlerts(e.target.checked)} style={{ width: 18, height: 18, cursor: 'pointer' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: '#f8fafc', borderRadius: 12, border: `1px solid ${c.border}` }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: c.gray800 }}>WhatsApp Banking Alerts</span>
                <input type="checkbox" checked={waAlerts} onChange={e => setWaAlerts(e.target.checked)} style={{ width: 18, height: 18, cursor: 'pointer' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: '#f8fafc', borderRadius: 12, border: `1px solid ${c.border}` }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: c.gray800 }}>Promotional Offers &amp; Product Recommendations</span>
                <input type="checkbox" checked={promoAlerts} onChange={e => setPromoAlerts(e.target.checked)} style={{ width: 18, height: 18, cursor: 'pointer' }} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════
          TAB 5: LINKED ACCOUNTS (WORKING & INTERACTIVE)
         ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Linked Accounts' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={sxCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 800, fontSize: 17, color: c.gray900 }}>Linked Accounts &amp; Handles</h3>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: c.gray500 }}>Active payment handles, Demat portfolios, and integrated policies.</p>
              </div>
              <button
                onClick={() => setShowAddUpi(!showAddUpi)}
                style={{
                  background: c.primary, color: '#fff', border: 'none', borderRadius: 10,
                  padding: '9px 18px', fontWeight: 700, fontSize: 13, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 6
                }}
              >
                <span>{showAddUpi ? 'Close' : '➕ Link New Handle'}</span>
              </button>
            </div>

            {/* Inline Add UPI Form */}
            {showAddUpi && (
              <form onSubmit={handleAddUpi} style={{ background: '#f8fafc', border: `1.5px dashed ${c.primary}`, borderRadius: 14, padding: '16px 18px', marginBottom: 18, display: 'flex', gap: 12, alignItems: 'center' }}>
                <input
                  value={newUpiId} onChange={e => setNewUpiId(e.target.value)} placeholder="e.g. yourname@oksbi or mobile@upi"
                  style={{ flex: 1, border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '10px 14px', fontSize: 13, fontWeight: 600, outline: 'none' }}
                />
                <button
                  type="submit"
                  style={{ background: c.primary, color: '#fff', border: 'none', borderRadius: 10, padding: '10px 20px', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}
                >
                  Verify &amp; Link
                </button>
              </form>
            )}

            {/* List of Linked Accounts */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {linkedList.map(item => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '14px 16px', borderRadius: 14, border: `1.5px solid ${c.border}`, background: '#fff',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 12, background: item.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon d={item.icon} size={18} color={item.iconColor} />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>{item.title}</span>
                        <Badge color={item.isPrimary ? c.green : c.primary}>{item.badge}</Badge>
                      </div>
                      <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>{item.sub}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {!item.isPrimary && (
                      <button
                        onClick={() => handleUnlink(item.id, item.title)}
                        style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '6px 14px', fontSize: 12, fontWeight: 700, color: '#ef4444', cursor: 'pointer' }}
                      >
                        Unlink
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════
          TAB 6: MANAGE DEVICES (WORKING & INTERACTIVE)
         ═════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'Manage Devices' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={sxCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 800, fontSize: 17, color: c.gray900 }}>Active Trusted Devices</h3>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: c.gray500 }}>
                  Review active browsers and mobile apps currently authorized for your bank account.
                </p>
              </div>
              {devices.length > 1 && (
                <button
                  onClick={handleRevokeAllOther}
                  style={{
                    background: '#fef2f2', border: '1.5px solid #fecaca', borderRadius: 10,
                    padding: '8px 16px', fontWeight: 800, fontSize: 12, color: '#ef4444', cursor: 'pointer'
                  }}
                >
                  Log Out From All Other Devices
                </button>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {devices.map(d => (
                <div
                  key={d.id}
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '14px 18px', borderRadius: 14,
                    border: d.isCurrent ? `1.5px solid ${c.primary}` : `1.5px solid ${c.border}`,
                    background: d.isCurrent ? '#f0f9ff' : '#fff',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 12, background: d.isCurrent ? '#dbeafe' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>
                      {d.icon}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>{d.name}</span>
                        {d.isCurrent && <Badge color={c.green} bg="#d1fae5">🟢 Current Active Device</Badge>}
                      </div>
                      <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>{d.loc}</div>
                      <div style={{ fontSize: 11, color: c.gray400, marginTop: 2 }}>Last Activity: {d.time}</div>
                    </div>
                  </div>

                  {!d.isCurrent ? (
                    <button
                      onClick={() => handleRevokeDevice(d.id, d.name)}
                      style={{
                        background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8,
                        padding: '6px 14px', fontSize: 12, fontWeight: 700, color: '#ef4444', cursor: 'pointer'
                      }}
                    >
                      Revoke Access
                    </button>
                  ) : (
                    <span style={{ fontSize: 12, fontWeight: 700, color: c.primary }}>In Use Now</span>
                  )}
                </div>
              ))}
            </div>

            <div style={{ marginTop: 20, background: '#f8fafc', border: `1px solid ${c.border}`, borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 20 }}>🛡️</span>
              <div style={{ fontSize: 12, color: c.gray600, lineHeight: 1.4 }}>
                <strong>Security Recommendation:</strong> If you see an unfamiliar device in the list above, revoke its access immediately and update your account login password.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── LOGOUT CONFIRMATION MODAL ── */}
      {showLogoutModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(15,23,42,0.6)',
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
        }}>
          <div style={{ background: '#fff', borderRadius: 20, padding: '28px 30px', maxWidth: 420, width: '100%', boxShadow: '0 25px 50px rgba(0,0,0,0.25)', textAlign: 'center' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#fee2e2', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: 24 }}>
              🚪
            </div>
            <h3 style={{ margin: 0, fontWeight: 900, fontSize: 19, color: c.gray900 }}>Confirm Logout</h3>
            <p style={{ margin: '8px 0 22px', fontSize: 13, color: c.gray500, lineHeight: 1.5 }}>
              Are you sure you want to log out of Next Best Banking? You will be signed out from this browser session and Supabase Cloud Auth.
            </p>
            <div style={{ display: 'flex', gap: 12 }}>
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                style={{ flex: 1, padding: '12px', borderRadius: 12, border: `1.5px solid ${c.border}`, background: '#fff', fontWeight: 700, fontSize: 13, color: c.gray700, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutModal(false);
                  onLogout();
                }}
                style={{ flex: 1, padding: '12px', borderRadius: 12, border: 'none', background: '#ef4444', fontWeight: 800, fontSize: 13, color: '#fff', cursor: 'pointer', boxShadow: '0 4px 12px rgba(239,68,68,0.3)' }}
              >
                Yes, Log Out
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// ─── TRANSACTIONS SECTION ────────────────────────────────────────────────────
function TransactionsSection() {
  const [txData, setTxData]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [activeTab, setActiveTab] = useState('All Transactions');
  const [search, setSearch]       = useState('');
  const [dateFilter, setDateFilter] = useState('All Time');
  const [amountFilter, setAmountFilter] = useState('All');
  const [selectedCat, setSelectedCat] = useState('All');

  // Modals state
  const [selectedTx, setSelectedTx] = useState(null);
  const [disputeTx, setDisputeTx] = useState(null);
  const [disputeReason, setDisputeReason] = useState('Unauthorized Transaction');
  const [disputeNotes, setDisputeNotes] = useState('');
  const [toast, setToast] = useState(null);

  const showToastMsg = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadTransactions = useCallback(() => {
    setLoading(true);
    api.getTransactions(100)
      .then(r => setTxData(r.transactions || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const tabs = ['All Transactions', 'Credit Only', 'Debit Only', 'Filter & Search'];

  // Map real database transactions
  const displayTx = txData.map((tx, i) => {
    const isCredit = tx.type === 'CREDIT' || tx.amount > 0;
    const rawDate = tx.timestamp || tx.created_at;
    const tDateObj = rawDate ? new Date(rawDate) : new Date();
    return {
      id: tx.id || `TXN-${i}`,
      rawDate: tDateObj,
      date: rawDate ? fmtDate(rawDate) : 'Today',
      time: rawDate ? tDateObj.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '',
      desc: tx.counterparty || tx.description || (isCredit ? 'Credit Received' : 'Debit Payment'),
      sub: tx.reference_id ? `Ref: ${tx.reference_id}` : (isCredit ? 'Credited to Savings Account' : 'Debited from Savings Account'),
      account: 'Savings A/c',
      acNo: 'XXXX 1234 5678',
      type: isCredit ? 'Credit' : 'Debit',
      amt: Math.abs(Number(tx.amount) || 0),
      isCredit,
      bal: tx.balance || 0,
      refNo: tx.reference_id || `UTR${Math.floor(100000000000 + Math.random() * 900000000000)}`,
      mode: (tx.counterparty || '').toLowerCase().includes('upi') ? 'UPI 2.0' : (tx.counterparty || '').toLowerCase().includes('bill') ? 'BBPS' : (tx.counterparty || '').toLowerCase().includes('fd') ? 'Term Deposit' : 'IMPS'
    };
  });

  // Filter logic
  const now = new Date();
  const filtered = displayTx.filter(tx => {
    // Tab filter
    if (activeTab === 'Credit Only' && !tx.isCredit) return false;
    if (activeTab === 'Debit Only' && tx.isCredit) return false;

    // Search query
    const matchSearch = !search ||
      tx.desc.toLowerCase().includes(search.toLowerCase()) ||
      tx.sub.toLowerCase().includes(search.toLowerCase()) ||
      tx.refNo.toLowerCase().includes(search.toLowerCase());
    if (!matchSearch) return false;

    // Date range filter
    if (dateFilter === 'Today') {
      const isToday = tx.rawDate.toDateString() === now.toDateString();
      if (!isToday) return false;
    } else if (dateFilter === 'Last 7 Days') {
      const diffDays = (now - tx.rawDate) / (1000 * 3600 * 24);
      if (diffDays > 7) return false;
    } else if (dateFilter === 'This Month') {
      const isThisMonth = tx.rawDate.getMonth() === now.getMonth() && tx.rawDate.getFullYear() === now.getFullYear();
      if (!isThisMonth) return false;
    }

    // Amount range filter
    if (amountFilter === 'Under ₹1k' && tx.amt >= 1000) return false;
    if (amountFilter === '₹1k - ₹10k' && (tx.amt < 1000 || tx.amt > 10000)) return false;
    if (amountFilter === 'Above ₹10k' && tx.amt <= 10000) return false;

    // Category filter
    if (selectedCat !== 'All') {
      const name = tx.desc.toLowerCase();
      if (selectedCat === 'Salary & Income' && !name.includes('salary') && !name.includes('income')) return false;
      if (selectedCat === 'Fund Transfers' && !name.includes('transfer') && !name.includes('upi') && !name.includes('rahul') && !name.includes('priya')) return false;
      if (selectedCat === 'Bills & Utilities' && !name.includes('bill') && !name.includes('electricity') && !name.includes('recharge')) return false;
      if (selectedCat === 'Investments' && !name.includes('fd') && !name.includes('deposit') && !name.includes('mutual')) return false;
    }

    return true;
  });

  // Dynamic calculations from live transactions
  const totalInflow = displayTx.filter(t => t.isCredit).reduce((sum, t) => sum + t.amt, 0);
  const totalOutflow = displayTx.filter(t => !t.isCredit).reduce((sum, t) => sum + t.amt, 0);
  const netChange = totalInflow - totalOutflow;
  const totalCount = displayTx.length;
  const creditCount = displayTx.filter(t => t.isCredit).length;
  const debitCount = displayTx.filter(t => !t.isCredit).length;

  // Real category breakdown computed from live data
  const catTotals = {
    'Salary & Income': 0,
    'Fund Transfers': 0,
    'Bills & Utilities': 0,
    'Shopping & E-Commerce': 0,
    'Food & Dining': 0,
    'Investments & FD': 0,
    'Other Expenses': 0
  };
  displayTx.forEach(t => {
    const name = t.desc.toLowerCase();
    if (name.includes('salary') || name.includes('income')) catTotals['Salary & Income'] += t.amt;
    else if (name.includes('transfer') || name.includes('upi') || name.includes('rahul') || name.includes('priya') || name.includes('amit') || name.includes('vikas')) catTotals['Fund Transfers'] += t.amt;
    else if (name.includes('bill') || name.includes('electricity') || name.includes('water') || name.includes('recharge') || name.includes('gas') || name.includes('broadband')) catTotals['Bills & Utilities'] += t.amt;
    else if (name.includes('amazon') || name.includes('flipkart') || name.includes('shopping')) catTotals['Shopping & E-Commerce'] += t.amt;
    else if (name.includes('zomato') || name.includes('swiggy') || name.includes('food')) catTotals['Food & Dining'] += t.amt;
    else if (name.includes('fd') || name.includes('deposit') || name.includes('mutual')) catTotals['Investments & FD'] += t.amt;
    else catTotals['Other Expenses'] += t.amt;
  });

  const grandTotalAmt = Object.values(catTotals).reduce((s, v) => s + v, 0) || 1;
  const catColors = {
    'Salary & Income': c.primary,
    'Fund Transfers': c.green,
    'Bills & Utilities': c.amber,
    'Shopping & E-Commerce': c.purple,
    'Food & Dining': c.red,
    'Investments & FD': '#0284c7',
    'Other Expenses': c.gray400
  };
  const categories = Object.entries(catTotals)
    .filter(([_, val]) => val > 0)
    .map(([label, val]) => ({
      label,
      amt: `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
      pct: Math.round((val / grandTotalAmt) * 100),
      color: catColors[label] || c.gray400
    }));

  const getAvatarColor = (name) => {
    const n = (name || '').toLowerCase();
    if (n.includes('salary')) return '#059669';
    if (n.includes('amazon')) return '#000000';
    if (n.includes('zomato')) return '#e23744';
    if (n.includes('flipkart')) return '#2874f0';
    if (n.includes('transfer') || n.includes('upi')) return '#7c3aed';
    if (n.includes('bill') || n.includes('electricity')) return '#d97706';
    if (n.includes('fd') || n.includes('deposit')) return '#1d4ed8';
    return c.primary;
  };

  // Real CSV Statement Downloader
  const downloadStatement = () => {
    if (!filtered.length) {
      showToastMsg('No transactions to download in current filter', 'error');
      return;
    }
    const headers = "Date,Time,Description,Account,Type,Amount (INR),Balance,Reference UTR\n";
    const rows = filtered.map(t =>
      `"${t.date}","${t.time}","${t.desc.replace(/"/g, '""')}","${t.account}","${t.type}","${t.isCredit ? '+' : '-'}${t.amt}","${t.bal}","${t.refNo}"`
    ).join("\n");
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `NextBestBanking_Statement_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToastMsg('Account statement (.csv) downloaded successfully!');
  };

  // Handle Dispute Submission
  const handleRaiseDispute = (e) => {
    e.preventDefault();
    if (!disputeTx) return;

    const ticketId = `#NB-DISP-${Math.floor(10000 + Math.random() * 90000)}`;
    const newTicket = {
      id: ticketId,
      category: 'Payments',
      subject: `Dispute: ${disputeReason} (${disputeTx.refNo})`,
      desc: `Disputed amount: ₹${disputeTx.amt.toLocaleString('en-IN')}. Reason: ${disputeReason}. Payee: ${disputeTx.desc}. Notes: ${disputeNotes || 'Customer raised dispute.'}`,
      status: 'Open',
      date: 'Today',
      priority: 'High'
    };

    try {
      const existing = JSON.parse(localStorage.getItem('nba_support_tickets') || '[]');
      localStorage.setItem('nba_support_tickets', JSON.stringify([newTicket, ...existing]));
    } catch (err) {}

    showToastMsg(`Dispute ticket ${ticketId} raised! Support team will contact you within 24 hours.`, 'success');
    setDisputeTx(null);
    setDisputeNotes('');
    setSelectedTx(null);
  };

  // Dynamic Donut component
  const DonutSummary = () => {
    const r = 40, cx = 50, cy = 50, sw = 18;
    const circ = 2 * Math.PI * r;
    const totalVolume = totalInflow + totalOutflow || 1;
    const credDash = totalCount > 0 ? (totalInflow / totalVolume) * circ : 0;
    const debDash = totalCount > 0 ? (totalOutflow / totalVolume) * circ : 0;
    return (
      <svg width={100} height={100} viewBox="0 0 100 100">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={c.gray100} strokeWidth={sw} />
        {totalCount > 0 && (
          <>
            <circle cx={cx} cy={cy} r={r} fill="none" stroke={c.red} strokeWidth={sw}
              strokeDasharray={`${debDash} ${circ - debDash}`}
              style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }} />
            <circle cx={cx} cy={cy} r={r} fill="none" stroke={c.primary} strokeWidth={sw}
              strokeDasharray={`${credDash} ${circ - credDash}`}
              strokeDashoffset={-debDash}
              style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }} />
          </>
        )}
        <text x={cx} y={cy - 4} textAnchor="middle" fontSize="14" fontWeight="900" fill={c.gray900}>{totalCount}</text>
        <text x={cx} y={cy + 10} textAnchor="middle" fontSize="8" fontWeight="600" fill={c.gray500}>Total</text>
      </svg>
    );
  };

  if (loading) return <Spinner />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: 24,
          right: 24,
          zIndex: 99999,
          background: toast.type === 'error' ? c.red : c.green,
          color: '#fff',
          padding: '14px 22px',
          borderRadius: 12,
          fontWeight: 700,
          fontSize: 14,
          boxShadow: '0 8px 30px rgba(0,0,0,0.25)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          animation: 'fadeIn 0.2s ease'
        }}>
          <span>{toast.type === 'error' ? '⚠️' : '✅'}</span>
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Title */}
      <div style={{ marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0, fontWeight: 900, fontSize: 22, color: c.gray900 }}>Transactions & Ledger</h2>
          <div style={{ fontSize: 13, color: c.gray400, marginTop: 4 }}>
            Live ledger transactions synced in real-time with your accounts.
          </div>
        </div>
        <button onClick={downloadStatement} style={{
          display: 'flex', alignItems: 'center', gap: 8, background: c.primary, color: '#fff',
          border: 'none', borderRadius: 12, padding: '11px 18px', fontWeight: 800, fontSize: 13,
          cursor: 'pointer', boxShadow: '0 4px 12px rgba(37,99,235,0.25)'
        }}>
          <span>📥</span> Download Statement (.csv)
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: `2px solid ${c.border}`, marginBottom: 20 }}>
        {tabs.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            padding: '10px 22px', fontSize: 13, fontWeight: 700, background: 'none', border: 'none',
            cursor: 'pointer', color: activeTab === tab ? c.primary : c.gray600,
            borderBottom: activeTab === tab ? `2.5px solid ${c.primary}` : '2.5px solid transparent',
            marginBottom: -2, transition: 'all 0.15s', whiteSpace: 'nowrap',
          }}>{tab}</button>
        ))}
      </div>

      {/* Filter & Search Controls bar (visible when on Filter & Search tab or for fast filtering) */}
      {activeTab === 'Filter & Search' && (
        <div style={{ ...sxCard, padding: '16px 20px', marginBottom: 20, display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', background: '#f8fafc' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: c.gray600, marginBottom: 4 }}>Date Range</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {['All Time', 'Today', 'Last 7 Days', 'This Month'].map(d => (
                <button key={d} onClick={() => setDateFilter(d)} style={{
                  background: dateFilter === d ? c.primaryDark : '#fff',
                  color: dateFilter === d ? '#fff' : c.gray700,
                  border: `1px solid ${dateFilter === d ? c.primaryDark : c.gray300}`,
                  borderRadius: 6,
                  padding: '5px 10px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}>
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: c.gray600, marginBottom: 4 }}>Amount Range</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {['All', 'Under ₹1k', '₹1k - ₹10k', 'Above ₹10k'].map(a => (
                <button key={a} onClick={() => setAmountFilter(a)} style={{
                  background: amountFilter === a ? c.primaryDark : '#fff',
                  color: amountFilter === a ? '#fff' : c.gray700,
                  border: `1px solid ${amountFilter === a ? c.primaryDark : c.gray300}`,
                  borderRadius: 6,
                  padding: '5px 10px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}>
                  {a}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: c.gray600, marginBottom: 4 }}>Category</div>
            <select value={selectedCat} onChange={e => setSelectedCat(e.target.value)} style={{
              background: '#fff',
              border: `1px solid ${c.gray300}`,
              borderRadius: 6,
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 700,
              color: c.gray800
            }}>
              <option value="All">All Categories</option>
              <option value="Salary & Income">Salary & Income</option>
              <option value="Fund Transfers">Fund Transfers</option>
              <option value="Bills & Utilities">Bills & Utilities</option>
              <option value="Investments">Investments & FD</option>
            </select>
          </div>

          {(dateFilter !== 'All Time' || amountFilter !== 'All' || selectedCat !== 'All') && (
            <button onClick={() => { setDateFilter('All Time'); setAmountFilter('All'); setSelectedCat('All'); }} style={{
              background: 'none',
              border: 'none',
              color: c.red,
              fontWeight: 700,
              fontSize: 12,
              cursor: 'pointer',
              marginTop: 18
            }}>
              Reset Filters ✕
            </button>
          )}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 20, alignItems: 'start' }}>

        {/* ── Left Column ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Filter Bar */}
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Search */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '9px 14px', background: c.white, flex: 1, minWidth: 200 }}>
              <Icon d={IC.info} size={14} color={c.gray400} />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search payee, merchant, reference UTR..."
                style={{ border: 'none', outline: 'none', fontSize: 13, color: c.gray700, background: 'transparent', flex: 1, minWidth: 0 }} />
              {search && (
                <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: c.gray400, fontSize: 14 }}>✕</button>
              )}
            </div>

            {/* Total count badge */}
            <div style={{ padding: '9px 14px', background: c.gray50, border: `1.5px solid ${c.border}`, borderRadius: 10, fontSize: 12, fontWeight: 700, color: c.gray600 }}>
              Showing {filtered.length} of {totalCount}
            </div>
          </div>

          {/* 4 Stat Cards (100% Dynamic) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
            {[
              { iconBg: '#ecfdf5', iconColor: c.green,  icon: IC.arrowR,   label: 'Total Inflow (Credits)', val: `₹${totalInflow.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, sub: `${creditCount} credits`, valColor: c.green },
              { iconBg: '#fef2f2', iconColor: c.red,    icon: IC.arrowR,   label: 'Total Outflow (Debits)', val: `₹${totalOutflow.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, sub: `${debitCount} debits`, valColor: c.red, rotate: true },
              { iconBg: '#eff6ff', iconColor: c.primary,icon: IC.trending, label: 'Net Flow',             val: `${netChange >= 0 ? '+' : '−'}₹${Math.abs(netChange).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, sub: netChange >= 0 ? 'Surplus' : 'Deficit', valColor: netChange >= 0 ? c.green : c.red },
              { iconBg: '#fdf4ff', iconColor: c.purple, icon: IC.tx,       label: 'Total Activity',        val: String(totalCount), sub: 'Recorded Transactions' },
            ].map((s, i) => (
              <div key={i} style={{ ...sxCard, padding: '16px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: s.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    transform: s.rotate ? 'rotate(180deg)' : 'none' }}>
                    <Icon d={s.icon} size={16} color={s.iconColor} />
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: c.gray400, fontWeight: 600, marginBottom: 3 }}>{s.label}</div>
                    <div style={{ fontSize: 15, fontWeight: 900, color: s.valColor || c.gray900 }}>{s.val}</div>
                    {s.sub && <div style={{ fontSize: 10, color: c.gray400, marginTop: 2 }}>{s.sub}</div>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Transaction History Table */}
          <div style={sxCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 800, fontSize: 16, color: c.gray900 }}>Live Ledger History</h3>
                <div style={{ fontSize: 11, color: c.gray400, marginTop: 2 }}>Click any transaction to inspect digital receipt or raise a dispute</div>
              </div>
              <button onClick={downloadStatement} style={{ display: 'flex', alignItems: 'center', gap: 6, border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '8px 14px', fontWeight: 700, fontSize: 12, color: c.primary, background: 'none', cursor: 'pointer' }}>
                <Icon d={IC.arrowR} size={13} color={c.primary} /> Export CSV
              </button>
            </div>

            {filtered.length > 0 ? (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: `2px solid ${c.border}` }}>
                    {['Date & Time', 'Description / Payee', 'Account', 'Type', 'Amount', 'Status'].map(h => (
                      <th key={h} style={{ padding: '8px 10px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: c.gray500, textTransform: 'uppercase', letterSpacing: 0.3, whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((tx, i) => {
                    const avatarBg = getAvatarColor(tx.desc);
                    return (
                      <tr key={tx.id || i}
                        onClick={() => setSelectedTx(tx)}
                        style={{ borderBottom: `1px solid ${c.border}`, background: i % 2 === 0 ? c.white : c.gray50, transition: 'background 0.1s', cursor: 'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#eff6ff'}
                        onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? c.white : c.gray50}>
                        <td style={{ padding: '12px 10px' }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: c.gray900, whiteSpace: 'nowrap' }}>{tx.date}</div>
                          <div style={{ fontSize: 10, color: c.gray400, marginTop: 1 }}>{tx.time}</div>
                        </td>
                        <td style={{ padding: '12px 10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 34, height: 34, borderRadius: '50%', background: avatarBg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 900, fontSize: 12, flexShrink: 0 }}>
                              {tx.desc ? tx.desc[0].toUpperCase() : '₹'}
                            </div>
                            <div>
                              <div style={{ fontSize: 13, fontWeight: 700, color: c.gray900 }}>{tx.desc}</div>
                              {tx.sub && <div style={{ fontSize: 10, color: c.gray400, marginTop: 1, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tx.sub}</div>}
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '12px 10px' }}>
                          <div style={{ fontSize: 12, fontWeight: 600, color: c.gray700 }}>{tx.account}</div>
                          <div style={{ fontSize: 10, color: c.gray400, fontFamily: 'monospace', marginTop: 1 }}>{tx.acNo}</div>
                        </td>
                        <td style={{ padding: '12px 10px' }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: tx.isCredit ? c.green : c.red,
                            background: tx.isCredit ? c.greenLight : c.redLight,
                            padding: '3px 12px', borderRadius: 20 }}>{tx.type}</span>
                        </td>
                        <td style={{ padding: '12px 10px', fontSize: 14, fontWeight: 900, color: tx.isCredit ? c.green : c.red, whiteSpace: 'nowrap' }}>
                          {tx.isCredit ? '+' : '−'} ₹{tx.amt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td style={{ padding: '12px 10px' }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: c.green, background: c.greenLight, padding: '2px 8px', borderRadius: 6 }}>
                            Completed
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div style={{ textAlign: 'center', padding: '50px 0', color: c.gray400 }}>
                <div style={{ fontSize: 44 }}>🧾</div>
                <div style={{ marginTop: 12, fontWeight: 700, fontSize: 15, color: c.gray700 }}>No Transactions Found</div>
                <div style={{ fontSize: 12, color: c.gray400, marginTop: 4 }}>
                  {search ? 'Try adjusting your search query' : 'Make a quick transfer or pay a bill to see your live ledger activity.'}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Right Sidebar ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Transaction Summary (100% Dynamic) */}
          <div style={sxCard}>
            <div style={{ fontWeight: 800, fontSize: 15, color: c.gray900, marginBottom: 16 }}>Transaction Summary</div>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
              <DonutSummary />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: c.primary, flexShrink: 0 }} />
                <div style={{ flex: 1, fontSize: 12, color: c.gray700, fontWeight: 600 }}>Credits ({creditCount})</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: c.gray900 }}>₹{totalInflow.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: c.red, flexShrink: 0 }} />
                <div style={{ flex: 1, fontSize: 12, color: c.gray700, fontWeight: 600 }}>Debits ({debitCount})</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: c.gray900 }}>₹{totalOutflow.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
          </div>

          {/* By Category (Dynamic) */}
          <div style={sxCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ fontWeight: 800, fontSize: 15, color: c.gray900 }}>By Category</div>
              <span style={{ fontSize: 11, color: c.gray400, fontWeight: 600 }}>Live Analysis</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {categories.length > 0 ? categories.map((cat, i) => (
                <div key={i}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: c.gray900 }}>{cat.label}</span>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: c.gray900 }}>{cat.amt}</div>
                      <div style={{ fontSize: 10, color: c.gray400 }}>{cat.pct}%</div>
                    </div>
                  </div>
                  <div style={{ height: 4, borderRadius: 4, background: c.gray100, overflow: 'hidden' }}>
                    <div style={{ width: `${cat.pct}%`, height: '100%', borderRadius: 4, background: cat.color, transition: 'width 0.6s ease' }} />
                  </div>
                </div>
              )) : (
                <div style={{ fontSize: 12, color: c.gray400, textAlign: 'center', padding: '16px 0' }}>
                  No categorized expenses recorded yet.
                </div>
              )}
            </div>
          </div>

          {/* Need Help */}
          <div style={{ background: '#f0f9ff', border: `1.5px solid ${c.primary}22`, borderRadius: 16, padding: '16px' }}>
            <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900, marginBottom: 4 }}>Need Assistance?</div>
            <div style={{ fontSize: 12, color: c.gray500, marginBottom: 12 }}>Dispute a charge or report an unauthorized transaction instantly.</div>
            <button onClick={() => {
              if (displayTx.length > 0) {
                setDisputeTx(displayTx[0]);
              } else {
                showToastMsg('No transactions available to dispute', 'error');
              }
            }}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', background: c.white, border: `1.5px solid ${c.border}`, borderRadius: 10, padding: '10px 14px', fontWeight: 700, fontSize: 13, color: c.primary, cursor: 'pointer' }}>
              <Icon d={IC.support} size={16} color={c.primary} /> Raise Dispute / Support
            </button>
          </div>
        </div>
      </div>

      {/* ── MODAL: OFFICIAL TRANSACTION RECEIPT ── */}
      {selectedTx && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 16
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 20,
            maxWidth: 480,
            width: '100%',
            padding: 28,
            boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
            animation: 'fadeIn 0.2s ease'
          }}>
            {/* Receipt Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <span style={{
                  background: selectedTx.isCredit ? '#ecfdf5' : '#eff6ff',
                  color: selectedTx.isCredit ? '#065f46' : c.primaryDark,
                  fontSize: 11,
                  fontWeight: 800,
                  padding: '3px 8px',
                  borderRadius: 6
                }}>
                  {selectedTx.mode} • TRANSACTION RECEIPT
                </span>
                <h3 style={{ fontSize: 18, fontWeight: 900, color: c.gray900, margin: '6px 0 2px 0' }}>
                  Next Best Banking Official Receipt
                </h3>
              </div>
              <button onClick={() => setSelectedTx(null)} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: c.gray400 }}>
                ✕
              </button>
            </div>

            {/* Amount Banner */}
            <div style={{
              background: selectedTx.isCredit ? '#f0fdf4' : '#fef2f2',
              border: `1px solid ${selectedTx.isCredit ? '#bbf7d0' : '#fecaca'}`,
              borderRadius: 14,
              padding: 18,
              textAlign: 'center',
              marginBottom: 18
            }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: selectedTx.isCredit ? '#15803d' : '#b91c1c', textTransform: 'uppercase' }}>
                {selectedTx.isCredit ? 'Amount Successfully Credited' : 'Amount Successfully Debited'}
              </div>
              <div style={{ fontSize: 28, fontWeight: 900, color: selectedTx.isCredit ? c.green : c.red, margin: '4px 0' }}>
                {selectedTx.isCredit ? '+' : '−'} ₹{selectedTx.amt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <span style={{ background: selectedTx.isCredit ? '#dcfce7' : '#fee2e2', color: selectedTx.isCredit ? '#166534' : '#991b1b', fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 10 }}>
                COMPLETED & SETTLED ✓
              </span>
            </div>

            {/* Details List */}
            <div style={{ background: '#f8fafc', borderRadius: 12, padding: 14, border: `1px solid ${c.gray200}`, marginBottom: 20, fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: c.gray500 }}>Beneficiary / Narration</span>
                <span style={{ fontWeight: 800, color: c.gray900 }}>{selectedTx.desc}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: c.gray500 }}>Transaction Reference / UTR</span>
                <span style={{ fontWeight: 800, color: c.primaryDark, fontFamily: 'monospace' }}>{selectedTx.refNo}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: c.gray500 }}>Account debited/credited</span>
                <span style={{ fontWeight: 700, color: c.gray800 }}>Savings A/c •••• 5678</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: c.gray500 }}>Date & Timestamp</span>
                <span style={{ fontWeight: 700, color: c.gray800 }}>{selectedTx.date}, {selectedTx.time}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: `1px dashed ${c.gray300}` }}>
                <span style={{ color: c.gray600, fontWeight: 700 }}>Closing Balance</span>
                <span style={{ fontWeight: 900, color: c.gray900 }}>₹{Number(selectedTx.bal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => {
                  setDisputeTx(selectedTx);
                }}
                style={{
                  flex: 1,
                  background: '#fee2e2',
                  color: '#991b1b',
                  border: 'none',
                  borderRadius: 10,
                  padding: 12,
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer'
                }}>
                Dispute Transaction
              </button>
              <button
                onClick={() => {
                  window.print();
                }}
                style={{
                  flex: 1,
                  background: c.primary,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 10,
                  padding: 12,
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer'
                }}>
                Print Receipt 🖨️
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: DISPUTE TRANSACTION ── */}
      {disputeTx && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100000,
          padding: 16
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 20,
            maxWidth: 480,
            width: '100%',
            padding: 26,
            boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
            animation: 'fadeIn 0.2s ease'
          }}>
            <div style={{ fontSize: 32, textAlign: 'center', marginBottom: 8 }}>🛡️</div>
            <h3 style={{ fontSize: 18, fontWeight: 900, textAlign: 'center', margin: '0 0 4px 0', color: c.gray900 }}>
              Raise Transaction Dispute
            </h3>
            <p style={{ fontSize: 13, color: c.gray500, textAlign: 'center', margin: '0 0 16px 0' }}>
              Reference UTR: <strong>{disputeTx.refNo}</strong> (₹{disputeTx.amt.toLocaleString('en-IN')})
            </p>

            <form onSubmit={handleRaiseDispute}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>
                  Dispute Category / Reason
                </label>
                <select
                  value={disputeReason}
                  onChange={e => setDisputeReason(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '11px 14px',
                    borderRadius: 10,
                    border: `1.5px solid ${c.border}`,
                    fontSize: 13,
                    fontWeight: 700,
                    color: c.gray800
                  }}>
                  <option value="Unauthorized Transaction">Unauthorized / Fraudulent Transaction</option>
                  <option value="Duplicate Deduction">Duplicate / Double Deduction</option>
                  <option value="Service or Goods Not Received">Merchant Service / Goods Not Received</option>
                  <option value="Incorrect Charge Amount">Incorrect Billing Amount Charged</option>
                  <option value="ATM Cash Not Dispensed">ATM Cash Not Dispensed</option>
                </select>
              </div>

              <div style={{ marginBottom: 18 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>
                  Additional Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={disputeNotes}
                  onChange={e => setDisputeNotes(e.target.value)}
                  placeholder="Provide any details, merchant correspondence, or context..."
                  style={{
                    width: '100%',
                    padding: '11px 14px',
                    borderRadius: 10,
                    border: `1.5px solid ${c.border}`,
                    fontSize: 13,
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setDisputeTx(null)}
                  style={{
                    flex: 1,
                    background: '#f1f5f9',
                    color: c.gray700,
                    border: 'none',
                    padding: 12,
                    borderRadius: 10,
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer'
                  }}>
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    flex: 1.5,
                    background: c.red,
                    color: '#fff',
                    border: 'none',
                    padding: 12,
                    borderRadius: 10,
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer'
                  }}>
                  Submit Dispute Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


// ─── SUPPORT SECTION ─────────────────────────────────────────────────────────
function SupportSection() {
  const [activeTab, setActiveTab]       = useState('Help Center');
  const [search, setSearch]             = useState('');
  const [selectedCat, setSelectedCat]   = useState('Accounts');
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [expandedFaq, setExpandedFaq]   = useState(null);

  // Tickets state with localStorage persistence
  const [tickets, setTickets] = useState(() => {
    try {
      const saved = localStorage.getItem('nba_support_tickets');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: '#NB-82910', category: 'Cards', subject: 'Contactless NFC activation request', status: 'Resolved', date: '28 Aug 2026', priority: 'Normal' },
      { id: '#NB-94012', category: 'Accounts', subject: 'Account statement email subscription setup', status: 'Open', date: '02 Sep 2026', priority: 'Normal' },
    ];
  });

  // Ticket creation form state
  const [newCat, setNewCat]       = useState('Accounts');
  const [newSubj, setNewSubj]     = useState('');
  const [newDesc, setNewDesc]     = useState('');
  const [newPriority, setNewPriority] = useState('Normal');

  // Interactive Live Chat Assistant state
  const [chatMessages, setChatMessages] = useState([
    { from: 'bot', text: 'Hello! I am your Next Best Banking 24x7 Assistant. How can I help you today?' }
  ]);
  const [chatInput, setChatInput] = useState('');

  const saveTickets = (updated) => {
    setTickets(updated);
    try { localStorage.setItem('nba_support_tickets', JSON.stringify(updated)); } catch {}
  };

  const handleCreateTicket = (e) => {
    e.preventDefault();
    if (!newSubj.trim()) return;
    const newT = {
      id: `#NB-${Math.floor(10000 + Math.random() * 90000)}`,
      category: newCat,
      subject: newSubj.trim(),
      desc: newDesc.trim(),
      status: 'Open',
      date: 'Today',
      priority: newPriority,
    };
    const updated = [newT, ...tickets];
    saveTickets(updated);
    setNewSubj('');
    setNewDesc('');
    setShowNewTicket(false);
    setActiveTab('My Tickets');
  };

  const handleToggleStatus = (id) => {
    const updated = tickets.map(t =>
      t.id === id ? { ...t, status: t.status === 'Open' ? 'Resolved' : 'Open' } : t
    );
    saveTickets(updated);
  };

  const handleSendChat = (textToSend) => {
    const q = (textToSend || chatInput).trim();
    if (!q) return;
    const userMsg = { from: 'user', text: q };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');

    setTimeout(() => {
      let reply = "Thank you for reaching out. Our support agent has received your query and will assist you.";
      const lower = q.toLowerCase();
      if (lower.includes('balance') || lower.includes('account')) {
        reply = "You can view your live account balances anytime under the 'Accounts' tab or right on your Dashboard.";
      } else if (lower.includes('card') || lower.includes('block')) {
        reply = "To instantly block or freeze your card, head over to the 'Cards' tab and toggle 'Card Controls' or select 'Block / Replace Card'.";
      } else if (lower.includes('fd') || lower.includes('rate') || lower.includes('interest')) {
        reply = "Our current Fixed Deposit rates start at 7.25% p.a. for a 12-month tenure with assured quarterly compounding.";
      } else if (lower.includes('loan') || lower.includes('emi')) {
        reply = "Personal loans are available starting at 10.49% p.a. with instant digital approval in under 5 minutes on the Loans tab.";
      } else if (lower.includes('transfer') || lower.includes('money')) {
        reply = "You can make zero-fee instant IMPS/UPI transfers anytime from the 'Send Money' tab!";
      }
      setChatMessages(prev => [...prev, { from: 'bot', text: reply }]);
    }, 600);
  };

  const tabs = ['Help Center', 'My Tickets', 'Contact Us', 'FAQs'];

  const categories = [
    { name: 'Accounts',   count: '12 Articles', icon: IC.bank,     bg: '#eff6ff', color: c.primary },
    { name: 'Cards',      count: '14 Articles', icon: IC.cards,    bg: '#f5f3ff', color: c.purple },
    { name: 'Payments',   count: '18 Articles', icon: IC.send,     bg: '#ecfdf5', color: c.green },
    { name: 'Loans',      count: '10 Articles', icon: IC.loans,    bg: '#fff7ed', color: '#ea580c' },
    { name: 'App & Tech', count: '16 Articles', icon: IC.phone,    bg: '#eff6ff', color: '#0284c7' },
  ];

  const popularArticles = [
    { title: 'How to check account balance?', desc: 'Learn different ways to check your account balance in real-time.', icon: IC.bank, bg: '#eff6ff', color: c.primary },
    { title: 'How to block a lost or stolen card?', desc: 'Steps to instantly freeze or permanently block your card with 1-click.', icon: IC.cards, bg: '#f5f3ff', color: c.purple },
    { title: 'How to send money to another bank?', desc: 'Use zero-fee UPI, IMPS, or NEFT for instant money transfers.', icon: IC.send, bg: '#ecfdf5', color: c.green },
    { title: 'How to pay bills & recharge mobile?', desc: 'Quick steps for utility bill payments and fast mobile recharge.', icon: IC.bills, bg: '#fffbeb', color: c.amber },
    { title: 'Loan eligibility and application process', desc: 'Check pre-approved loan eligibility and apply in 3 easy steps.', icon: IC.loans, bg: '#eff6ff', color: '#0284c7' },
  ];

  const faqsList = [
    { q: 'How do I download my bank statement?', a: 'Go to the Transactions section and click the "Download Statement (.csv)" button at the top right to instantly generate and download your statement.' },
    { q: 'What is the minimum balance requirement for Savings Account?', a: 'Next Best Banking offers true Zero-Balance savings accounts with 7.25% p.a. interest and free UPI transactions.' },
    { q: 'How long does a domestic fund transfer take?', a: 'UPI and IMPS transfers are settled in real-time within 2 to 5 seconds, 24x7 including bank holidays.' },
    { q: 'What should I do if an ATM fails to dispense cash but debits my account?', a: 'The amount is automatically credited back within 24 to 48 hours. If not, raise an instant ticket under My Tickets with the ATM reference number.' },
    { q: 'How can I change my transaction MPIN or Password?', a: 'Open the Profile section and navigate to the "Security Settings" tab to update your password or 4-digit MPIN securely.' },
  ];

  const quickGuides = [
    { title: 'Getting Started with Next Best Banking', icon: '▶', bg: '#eff6ff', color: c.primary },
    { title: 'Security & Two-Factor Authentication', icon: '🔒', bg: '#f5f3ff', color: c.purple },
    { title: 'Using Instant UPI & Quick Pay', icon: '📱', bg: '#ecfdf5', color: c.green },
    { title: 'Credit & Debit Card Safety Guidelines', icon: '💳', bg: '#fff7ed', color: '#ea580c' },
  ];

  const contactChannels = [
    { title: 'Call Customer Care', sub: '+91 22 1234 5678 (Toll Free)', icon: IC.phone, bg: '#eff6ff', color: c.primary, action: () => window.open('tel:+912212345678') },
    { title: 'Email Support', sub: 'support@nextbestbanking.com', icon: IC.mail, bg: '#eff6ff', color: c.primary, action: () => window.open('mailto:support@nextbestbanking.com') },
    { title: 'Live AI Assistant', sub: 'Instant 24x7 interactive support chat', icon: IC.support, bg: '#ecfdf5', color: c.green, action: () => setShowChatModal(true) },
  ];

  const filteredArticles = popularArticles.filter(a =>
    !search || a.title.toLowerCase().includes(search.toLowerCase()) || a.desc.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>

      {/* ── Title ── */}
      <div style={{ marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0, fontWeight: 900, fontSize: 22, color: c.gray900 }}>Support & Help Center</h2>
          <div style={{ fontSize: 13, color: c.gray400, marginTop: 4 }}>
            24x7 customer assistance, grievance resolution, and ticketing.
          </div>
        </div>
        <button onClick={() => setShowNewTicket(true)} style={{
          display: 'flex', alignItems: 'center', gap: 8, background: c.primary, color: '#fff',
          border: 'none', borderRadius: 12, padding: '11px 20px', fontWeight: 800, fontSize: 13,
          cursor: 'pointer', boxShadow: '0 4px 12px rgba(37,99,235,0.25)', transition: 'all 0.15s'
        }}>
          <Icon d={IC.plus} size={15} color="#fff" /> Raise New Ticket
        </button>
      </div>

      {/* ── Tabs ── */}
      <div style={{ display: 'flex', gap: 0, borderBottom: `2px solid ${c.border}`, marginBottom: 20 }}>
        {tabs.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            padding: '10px 22px', fontSize: 13, fontWeight: 700, background: 'none', border: 'none',
            cursor: 'pointer', color: activeTab === tab ? c.primary : c.gray600,
            borderBottom: activeTab === tab ? `2.5px solid ${c.primary}` : '2.5px solid transparent',
            marginBottom: -2, transition: 'all 0.15s', whiteSpace: 'nowrap',
          }}>
            {tab}
            {tab === 'My Tickets' && (
              <span style={{ marginLeft: 6, background: tickets.filter(t => t.status === 'Open').length > 0 ? c.primaryLight : c.gray100, color: tickets.filter(t => t.status === 'Open').length > 0 ? c.primary : c.gray600, padding: '1px 7px', borderRadius: 10, fontSize: 11, fontWeight: 800 }}>
                {tickets.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── TAB 1: HELP CENTER ── */}
      {activeTab === 'Help Center' && (
        <>
          {/* Top Row: Search & Need Help Banner */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 20, marginBottom: 18, alignItems: 'stretch' }}>
            <div style={{ ...sxCard, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <Icon d={IC.info} size={18} color={c.gray400} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search for help articles, FAQs, or type your query..."
                style={{ flex: 1, border: 'none', outline: 'none', fontSize: 13, color: c.gray700, background: 'transparent' }}
              />
              {search && (
                <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: c.gray400, fontSize: 14 }}>✕</button>
              )}
            </div>

            {/* Need Help Now? Banner */}
            <div style={{
              background: '#f0fdf4', border: `1.5px solid ${c.green}33`, borderRadius: 16,
              padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 42, height: 42, borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>
                  🎧
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13, color: c.gray900 }}>Need Help Now?</div>
                  <div style={{ fontSize: 11, color: c.gray600, marginTop: 2, lineHeight: 1.3 }}>
                    Our AI & support team are online 24x7.
                  </div>
                </div>
              </div>
              <button onClick={() => setShowChatModal(true)} style={{
                background: '#059669', color: '#fff', border: 'none', borderRadius: 8,
                padding: '8px 14px', fontWeight: 700, fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap',
              }}>
                Chat with Us
              </button>
            </div>
          </div>

          {/* 5 Category Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 14, marginBottom: 20 }}>
            {categories.map((cat) => {
              const isSelected = selectedCat === cat.name;
              return (
                <div
                  key={cat.name}
                  onClick={() => setSelectedCat(cat.name)}
                  style={{
                    ...sxCard, padding: '16px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12,
                    border: isSelected ? `2px solid ${c.primary}` : `1px solid ${c.border}`,
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => { if (!isSelected) e.currentTarget.style.borderColor = c.primary; }}
                  onMouseLeave={e => { if (!isSelected) e.currentTarget.style.borderColor = c.border; }}
                >
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: cat.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon d={cat.icon} size={20} color={cat.color} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: c.gray900 }}>{cat.name}</div>
                    <div style={{ fontSize: 11, color: c.gray400, marginTop: 2 }}>{cat.count}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Main 2-Column Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 20, alignItems: 'start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

              {/* Popular Articles */}
              <div style={sxCard}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h3 style={{ margin: 0, fontWeight: 800, fontSize: 16, color: c.gray900 }}>Popular Help Articles</h3>
                  <span style={{ fontSize: 12, fontWeight: 600, color: c.primary }}>{filteredArticles.length} guides</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                  {filteredArticles.map((art, i) => (
                    <div
                      key={i}
                      onClick={() => alert(`Article: "${art.title}"\n\n${art.desc}\n\nFor further assistance, please raise a ticket or talk to our live assistant.`)}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 8px',
                        borderBottom: i < filteredArticles.length - 1 ? `1px solid ${c.border}` : 'none',
                        cursor: 'pointer', borderRadius: 10, transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = c.gray50}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <div style={{ width: 40, height: 40, borderRadius: '50%', background: art.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <Icon d={art.icon} size={18} color={art.color} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 14, color: c.gray900 }}>{art.title}</div>
                          <div style={{ fontSize: 12, color: c.gray400, marginTop: 2 }}>{art.desc}</div>
                        </div>
                      </div>
                      <Icon d={IC.chevR} size={16} color={c.primary} />
                    </div>
                  ))}
                </div>
              </div>

              {/* My Recent Tickets snapshot */}
              <div style={sxCard}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div>
                    <h3 style={{ margin: 0, fontWeight: 800, fontSize: 16, color: c.gray900 }}>My Support Tickets</h3>
                    <div style={{ fontSize: 11, color: c.gray400, marginTop: 2 }}>Track your raised complaints and queries</div>
                  </div>
                  <button onClick={() => setActiveTab('My Tickets')} style={{ fontSize: 12, fontWeight: 700, color: c.primary, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
                    View All ({tickets.length}) →
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                  {tickets.slice(0, 3).map((t, i) => (
                    <div
                      key={t.id}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 8px',
                        borderBottom: i < Math.min(tickets.length, 3) - 1 ? `1px solid ${c.border}` : 'none',
                        borderRadius: 10, transition: 'background 0.15s',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <div style={{ width: 34, height: 34, borderRadius: '50%', background: t.status === 'Resolved' ? c.greenLight : c.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <Icon d={t.status === 'Resolved' ? IC.check : IC.info} size={16} color={t.status === 'Resolved' ? c.green : c.primary} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 13, color: c.gray900 }}>{t.id} • {t.category || 'General'}</div>
                          <div style={{ fontSize: 12, color: c.gray600, marginTop: 1 }}>{t.subject}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: t.status === 'Resolved' ? c.green : c.primary, background: t.status === 'Resolved' ? c.greenLight : c.primaryLight, padding: '3px 12px', borderRadius: 20 }}>
                          {t.status}
                        </span>
                        <button onClick={() => handleToggleStatus(t.id)} style={{
                          border: `1px solid ${c.border}`, background: c.white, borderRadius: 8, padding: '4px 10px',
                          fontSize: 11, fontWeight: 700, color: c.gray700, cursor: 'pointer'
                        }}>
                          {t.status === 'Open' ? 'Mark Resolved' : 'Reopen'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Right Sidebar */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Quick Guides */}
              <div style={sxCard}>
                <div style={{ fontWeight: 800, fontSize: 15, color: c.gray900, marginBottom: 14 }}>Quick Guides</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {quickGuides.map((g, i) => (
                    <div
                      key={i}
                      onClick={() => alert(`Guide: ${g.title}\n\nDetailed tutorial is available in the documentation library.`)}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 6px',
                        borderRadius: 10, cursor: 'pointer', transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = c.gray50}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 30, height: 30, borderRadius: '50%', background: g.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: g.color, flexShrink: 0 }}>
                          {g.icon}
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 700, color: c.gray800 }}>{g.title}</span>
                      </div>
                      <Icon d={IC.chevR} size={14} color={c.gray400} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Contact Channels */}
              <div style={sxCard}>
                <div style={{ fontWeight: 800, fontSize: 15, color: c.gray900, marginBottom: 14 }}>Contact Channels</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {contactChannels.map((ch, i) => (
                    <div
                      key={i}
                      onClick={ch.action}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 8px',
                        borderRadius: 10, cursor: 'pointer', border: `1px solid ${c.border}`, transition: 'all 0.15s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.borderColor = c.primary}
                      onMouseLeave={e => e.currentTarget.style.borderColor = c.border}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 34, height: 34, borderRadius: '50%', background: ch.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <Icon d={ch.icon} size={16} color={ch.color} />
                        </div>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 800, color: c.gray900 }}>{ch.title}</div>
                          <div style={{ fontSize: 11, color: c.gray500, marginTop: 1 }}>{ch.sub}</div>
                        </div>
                      </div>
                      <Icon d={IC.chevR} size={14} color={c.gray400} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── TAB 2: MY TICKETS (100% Dynamic) ── */}
      {activeTab === 'My Tickets' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ ...sxCard, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ margin: 0, fontWeight: 800, fontSize: 16, color: c.gray900 }}>Active Support Tickets</h3>
              <div style={{ fontSize: 12, color: c.gray400, marginTop: 2 }}>You have {tickets.filter(t => t.status === 'Open').length} open tickets awaiting resolution.</div>
            </div>
            <button onClick={() => setShowNewTicket(true)} style={{
              display: 'flex', alignItems: 'center', gap: 6, background: c.primary, color: '#fff',
              border: 'none', borderRadius: 10, padding: '10px 18px', fontWeight: 700, fontSize: 13, cursor: 'pointer'
            }}>
              <Icon d={IC.plus} size={14} color="#fff" /> Raise New Ticket
            </button>
          </div>

          <div style={sxCard}>
            {tickets.length > 0 ? (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: `2px solid ${c.border}` }}>
                    {['Ticket ID', 'Category', 'Subject', 'Date', 'Priority', 'Status', 'Action'].map(h => (
                      <th key={h} style={{ padding: '10px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: c.gray500, textTransform: 'uppercase' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t, i) => (
                    <tr key={t.id} style={{ borderBottom: `1px solid ${c.border}`, background: i % 2 === 0 ? c.white : c.gray50 }}>
                      <td style={{ padding: '14px 10px', fontWeight: 800, color: c.primary, fontSize: 13 }}>{t.id}</td>
                      <td style={{ padding: '14px 10px', fontSize: 13, fontWeight: 600, color: c.gray700 }}>{t.category}</td>
                      <td style={{ padding: '14px 10px' }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: c.gray900 }}>{t.subject}</div>
                        {t.desc && <div style={{ fontSize: 11, color: c.gray400, marginTop: 2 }}>{t.desc}</div>}
                      </td>
                      <td style={{ padding: '14px 10px', fontSize: 12, color: c.gray500 }}>{t.date}</td>
                      <td style={{ padding: '14px 10px' }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: t.priority === 'Critical' ? c.red : t.priority === 'High' ? c.amber : c.primary, background: t.priority === 'Critical' ? c.redLight : t.priority === 'High' ? '#fffbeb' : c.primaryLight, padding: '2px 8px', borderRadius: 12 }}>
                          {t.priority || 'Normal'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 10px' }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: t.status === 'Resolved' ? c.green : c.primary, background: t.status === 'Resolved' ? c.greenLight : c.primaryLight, padding: '3px 12px', borderRadius: 20 }}>
                          {t.status}
                        </span>
                      </td>
                      <td style={{ padding: '14px 10px' }}>
                        <button onClick={() => handleToggleStatus(t.id)} style={{
                          border: `1.5px solid ${c.border}`, background: c.white, borderRadius: 8, padding: '6px 12px',
                          fontSize: 12, fontWeight: 700, color: c.gray700, cursor: 'pointer'
                        }}>
                          {t.status === 'Open' ? 'Mark Resolved' : 'Reopen'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0', color: c.gray400 }}>
                <div style={{ fontSize: 40 }}>🎟️</div>
                <div style={{ marginTop: 10, fontWeight: 700 }}>No Support Tickets Found</div>
                <div style={{ fontSize: 12, marginTop: 4 }}>Have a query or dispute? Click "Raise New Ticket" above.</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 3: CONTACT US ── */}
      {activeTab === 'Contact Us' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={sxCard}>
              <h3 style={{ margin: '0 0 6px 0', fontWeight: 800, fontSize: 17, color: c.gray900 }}>Get in Touch With Us</h3>
              <div style={{ fontSize: 13, color: c.gray500, marginBottom: 18 }}>We are here to support your banking journey through multiple channels.</div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, border: `1.5px solid ${c.border}`, borderRadius: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: c.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon d={IC.phone} size={22} color={c.primary} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: c.gray900 }}>Toll-Free Customer Care</div>
                    <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>+91 22 1234 5678 (Mon - Sun, 24 Hours)</div>
                  </div>
                  <a href="tel:+912212345678" style={{ textDecoration: 'none', background: c.primary, color: '#fff', padding: '8px 16px', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>
                    Call Now
                  </a>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, border: `1.5px solid ${c.border}`, borderRadius: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon d={IC.mail} size={22} color={c.primary} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: c.gray900 }}>Email Support</div>
                    <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>support@nextbestbanking.com (Avg response: 2 hrs)</div>
                  </div>
                  <a href="mailto:support@nextbestbanking.com" style={{ textDecoration: 'none', background: c.primary, color: '#fff', padding: '8px 16px', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>
                    Email Us
                  </a>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, border: `1.5px solid ${c.border}`, borderRadius: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon d={IC.support} size={22} color={c.green} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: c.gray900 }}>Live Chat Assistant</div>
                    <div style={{ fontSize: 12, color: c.gray500, marginTop: 2 }}>Instant answers powered by Next Best Assistant</div>
                  </div>
                  <button onClick={() => setShowChatModal(true)} style={{ background: c.green, color: '#fff', border: 'none', padding: '8px 16px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                    Start Chat
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Registered Branch Info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={sxCard}>
              <h3 style={{ margin: '0 0 12px 0', fontWeight: 800, fontSize: 15, color: c.gray900 }}>Branch & Head Office</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, color: c.gray700 }}>
                <div><strong>Head Office:</strong> Next Best Banking Tower, BKC, Bandra East, Mumbai - 400051</div>
                <div><strong>IFSC Code:</strong> NBBK0001234</div>
                <div><strong>MICR Code:</strong> 400240012</div>
                <div><strong>Working Hours:</strong> Mon - Sat: 9:30 AM to 4:30 PM (2nd & 4th Sat Closed)</div>
                <div><strong>Digital Banking:</strong> 24x7 x 365 Days Uninterrupted</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 4: FAQS (Interactive Accordion) ── */}
      {activeTab === 'FAQs' && (
        <div style={{ ...sxCard, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ margin: '0 0 8px 0', fontWeight: 800, fontSize: 17, color: c.gray900 }}>Frequently Asked Questions</h3>
          {faqsList.map((faq, i) => {
            const isExp = expandedFaq === i;
            return (
              <div key={i} style={{ border: `1.5px solid ${c.border}`, borderRadius: 12, overflow: 'hidden' }}>
                <button onClick={() => setExpandedFaq(isExp ? null : i)} style={{
                  width: '100%', padding: '14px 16px', background: isExp ? c.gray50 : c.white, border: 'none',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', textAlign: 'left'
                }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: c.gray900 }}>{faq.q}</span>
                  <span style={{ fontSize: 18, color: c.primary, fontWeight: 800 }}>{isExp ? '−' : '+'}</span>
                </button>
                {isExp && (
                  <div style={{ padding: '14px 16px', background: c.white, borderTop: `1px solid ${c.border}`, fontSize: 13, color: c.gray600, lineHeight: 1.6 }}>
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── RAISE NEW TICKET MODAL ── */}
      {showNewTicket && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div style={{ background: c.white, borderRadius: 20, width: '100%', maxWidth: 520, padding: 28, boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontWeight: 900, fontSize: 18, color: c.gray900 }}>Raise Support Ticket</h3>
              <button onClick={() => setShowNewTicket(false)} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: c.gray400 }}>✕</button>
            </div>
            <form onSubmit={handleCreateTicket} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>Category</label>
                <select value={newCat} onChange={e => setNewCat(e.target.value)}
                  style={{ width: '100%', padding: '11px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, fontWeight: 600, outline: 'none' }}>
                  <option value="Accounts">Accounts & Banking</option>
                  <option value="Cards">Cards & ATM</option>
                  <option value="Payments">UPI & Fund Transfers</option>
                  <option value="Loans">Loans & EMI</option>
                  <option value="App & Tech">App & Technical Glitch</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>Subject / Issue Summary</label>
                <input required value={newSubj} onChange={e => setNewSubj(e.target.value)} placeholder="e.g. Transaction amount debited but not credited"
                  style={{ width: '100%', padding: '11px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>Details / Description</label>
                <textarea rows={3} value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder="Provide any reference numbers, amounts, or details..."
                  style={{ width: '100%', padding: '11px 14px', borderRadius: 10, border: `1.5px solid ${c.border}`, fontSize: 13, outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: c.gray700, display: 'block', marginBottom: 6 }}>Priority</label>
                <div style={{ display: 'flex', gap: 12 }}>
                  {['Normal', 'High', 'Critical'].map(p => (
                    <label key={p} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: c.gray700, cursor: 'pointer' }}>
                      <input type="radio" name="priority" checked={newPriority === p} onChange={() => setNewPriority(p)} />
                      {p}
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
                <button type="button" onClick={() => setShowNewTicket(false)} style={{ flex: 1, padding: 12, borderRadius: 10, border: `1.5px solid ${c.border}`, background: c.white, fontWeight: 700, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" style={{ flex: 1, padding: 12, borderRadius: 10, border: 'none', background: c.primary, color: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                  Submit Ticket →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 24x7 LIVE CHAT ASSISTANT MODAL ── */}
      {showChatModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div style={{ background: c.white, borderRadius: 20, width: '100%', maxWidth: 460, height: 560, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 24px 48px rgba(0,0,0,0.25)' }}>
            {/* Header */}
            <div style={{ background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, padding: '16px 20px', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>
                  🤖
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>Next Best Banking AI</div>
                  <div style={{ fontSize: 11, opacity: 0.85 }}>● Online 24x7 Assistant</div>
                </div>
              </div>
              <button onClick={() => setShowChatModal(false)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>

            {/* Chat Body */}
            <div style={{ flex: 1, padding: 18, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, background: c.gray50 }}>
              {chatMessages.map((msg, i) => (
                <div key={i} style={{ alignSelf: msg.from === 'user' ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
                  <div style={{
                    padding: '10px 14px', borderRadius: 14,
                    background: msg.from === 'user' ? c.primary : c.white,
                    color: msg.from === 'user' ? '#fff' : c.gray900,
                    fontSize: 13, lineHeight: 1.4,
                    boxShadow: '0 2px 6px rgba(0,0,0,0.05)'
                  }}>
                    {msg.text}
                  </div>
                </div>
              ))}

              {/* Quick Prompt Suggestions */}
              {chatMessages.length <= 2 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: c.gray400 }}>Suggested Questions:</div>
                  {['Check my account balance', 'How to block lost card?', 'What are current FD rates?', 'How to apply for a loan?'].map(q => (
                    <button key={q} onClick={() => handleSendChat(q)} style={{
                      textAlign: 'left', background: c.white, border: `1px solid ${c.border}`, borderRadius: 8,
                      padding: '8px 12px', fontSize: 12, fontWeight: 600, color: c.primary, cursor: 'pointer'
                    }}>
                      💬 {q}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Input Footer */}
            <form onSubmit={e => { e.preventDefault(); handleSendChat(); }} style={{ padding: 12, background: c.white, borderTop: `1.5px solid ${c.border}`, display: 'flex', gap: 8 }}>
              <input
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                placeholder="Ask about accounts, cards, loans..."
                style={{ flex: 1, border: `1px solid ${c.border}`, borderRadius: 10, padding: '10px 14px', fontSize: 13, outline: 'none' }}
              />
              <button type="submit" style={{ background: c.primary, color: '#fff', border: 'none', borderRadius: 10, padding: '10px 18px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                Send
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

// ─── SIDEBAR ─────────────────────────────────────────────────────────────────
const NAV = [
  { key: 'Dashboard',           icon: IC.home,     label: 'Dashboard' },
  { key: 'Accounts',            icon: IC.accounts, label: 'Accounts' },
  { key: 'Send Money',          icon: IC.send,     label: 'Send Money' },
  { key: 'Pay Bills & Recharge',icon: IC.bills,    label: 'Pay Bills' },
  { key: 'Loans',               icon: IC.loans,    label: 'Loans' },
  { key: 'Cards',               icon: IC.cards,    label: 'Cards' },
  { key: 'Investments & FD',    icon: IC.invest,   label: 'Investments' },
  { key: 'Offers & Rewards',    icon: IC.offers,   label: 'Offers' },
  { key: 'Transactions',        icon: IC.tx,       label: 'Transactions' },
  { key: 'Support',             icon: IC.support,  label: 'Support' },
  { key: 'Profile & Settings',  icon: IC.settings, label: 'Profile' },
];

function Sidebar({ active, setActive }) {
  return (
    <aside style={{ width: 220, background: c.white, borderRight: `1px solid ${c.border}`, display: 'flex', flexDirection: 'column', height: '100vh', position: 'sticky', top: 0, flexShrink: 0 }}>
      <div style={{ padding: '20px 18px 14px', borderBottom: `1px solid ${c.gray100}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg,#2563EB,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={IC.bank} size={20} color="white" />
          </div>
          <div><div style={{ fontWeight: 900, fontSize: 14, color: c.gray900 }}>Next Best</div>
            <div style={{ fontWeight: 800, fontSize: 10, color: c.primary, letterSpacing: 2, textTransform: 'uppercase' }}>BANKING</div></div>
        </div>
      </div>
      <nav style={{ flex: 1, overflowY: 'auto', padding: '10px 8px' }}>
        {NAV.map(({ key, icon, label }) => {
          const isActive = active === key;
          return (
            <button key={key} onClick={() => setActive(key)}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 10, marginBottom: 2, border: 'none', cursor: 'pointer', background: isActive ? c.primary : 'transparent', color: isActive ? '#fff' : c.gray600, fontWeight: 600, fontSize: 13, textAlign: 'left', transition: 'all 0.15s' }}
              onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = c.primaryLight; }}
              onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}>
              <Icon d={icon} size={16} color={isActive ? '#fff' : c.gray600} />
              {label}
            </button>
          );
        })}
      </nav>
      <div style={{ padding: '10px 8px 6px', borderTop: `1px solid ${c.gray100}` }}>
        <div style={{ background: 'linear-gradient(135deg,#dbeafe,#ede9fe)', borderRadius: 14, padding: '14px', marginBottom: 8 }}>
          <div style={{ fontWeight: 800, fontSize: 12, color: '#1e3a8a' }}>Refer & Earn 🎁</div>
          <div style={{ fontSize: 11, color: c.gray600, marginTop: 3 }}>Earn ₹500 per referral!</div>
          <button style={{ marginTop: 8, background: c.primary, color: '#fff', border: 'none', borderRadius: 8, padding: '6px 14px', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>Refer Now</button>
        </div>
      </div>
    </aside>
  );
}

// ─── APP ROOT ─────────────────────────────────────────────────────────────────
export default function App() {
  const [active, setActive] = useState('Dashboard');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);

  // Try auto-login with stored token
  useEffect(() => {
    const token = localStorage.getItem('nba_token');
    if (token) {
      api.getProfile().then(p => setUser(p)).catch(() => {
        localStorage.removeItem('nba_token'); // expired token — clear it
      }).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  // Real-time Closed-Loop NBA Behavioral Event Tracking
  useEffect(() => {
    if (!user) return;
    if (active === 'Loans') {
      api.logEvent('LOAN_EXPLORED_HOME', { section: 'Loans' });
    } else if (active === 'Investments & FD') {
      api.logEvent('INVESTMENT_VIEWED', { section: 'Investments & FD' });
    } else if (active === 'Cards') {
      api.logEvent('CARD_EXPLORED', { section: 'Cards' });
    } else if (active !== 'Dashboard') {
      api.logEvent('PAGE_VIEW', { section: active });
    }
  }, [active, user]);

  function handleLogin(userData) { setUser(userData); }
  async function handleLogout() {
    try { await supabase.auth.signOut(); } catch {}
    localStorage.removeItem('nba_token');
    localStorage.removeItem('nba_user');
    setUser(null);
    setActive('Dashboard');
  }


  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  if (loading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: c.bg }}><Spinner /></div>;
  if (!user) return <LoginPage onLogin={handleLogin} />;

  const renderSection = () => {
    switch (active) {
      case 'Dashboard':           return <Dashboard user={user} setActive={setActive} onOpenNotifs={() => setShowNotifDrawer(true)} />;
      case 'Accounts':            return <AccountsSection user={user} setActive={setActive} />;
      case 'Send Money':          return <SendMoneySection user={user} setActive={setActive} />;
      case 'Pay Bills & Recharge':return <BillsSection user={user} setActive={setActive} />;
      case 'Loans':               return <LoansSection user={user} setActive={setActive} />;
      case 'Cards':               return <CardsSection user={user} setActive={setActive} />;
      case 'Investments & FD':    return <InvestmentsSection user={user} setActive={setActive} />;
      case 'Offers & Rewards':    return <OffersSection user={user} setActive={setActive} />;
      case 'Transactions':        return <TransactionsSection setActive={setActive} />;
      case 'Support':             return <SupportSection user={user} setActive={setActive} />;
      case 'Profile & Settings':  return <ProfileSection user={user} onLogout={handleLogout} setActive={setActive} />;
      default:                    return <Dashboard user={user} setActive={setActive} onOpenNotifs={() => setShowNotifDrawer(true)} />;
    }
  };

  return (
    <>
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; font-family: 'Inter', system-ui, -apple-system, sans-serif; }
        @keyframes spin { to { transform: rotate(360deg); } }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 4px; }
        button:hover { filter: brightness(0.97); }
      `}</style>
      <div style={{ display: 'flex', minHeight: '100vh', background: c.bg }}>
        <Sidebar active={active} setActive={setActive} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <header style={{ background: c.white, borderBottom: `1px solid ${c.border}`, padding: '13px 26px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 10, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
            <div>
              <div style={{ fontWeight: 900, fontSize: 20, color: c.gray900 }}>{greeting()}, {user?.name?.split(' ')[0]}! 👋</div>
              <div style={{ fontSize: 12, color: c.gray400, marginTop: 2 }}>Here's what's happening with your accounts.</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ position: 'relative' }}>
                <button 
                  onClick={() => setShowNotifDrawer(true)}
                  title="Notifications"
                  style={{ background: c.gray50, border: `1px solid ${c.border}`, borderRadius: 10, padding: '8px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                  <Icon d={IC.bell} size={18} color={c.gray700} />
                </button>
                <span style={{ position: 'absolute', top: -4, right: -4, background: c.red, color: '#fff', fontSize: 9, fontWeight: 800, width: 16, height: 16, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `2px solid ${c.white}`, pointerEvents: 'none' }}>3</span>
              </div>
              <button onClick={() => setActive('Profile & Settings')} style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'none', border: 'none', cursor: 'pointer', padding: '4px 8px', borderRadius: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: `linear-gradient(135deg,${c.primary},${c.purple})`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 14 }}>{(user?.name||'U')[0]}</div>
                <span style={{ fontWeight: 700, fontSize: 14, color: c.gray900 }}>{user?.name?.split(' ').slice(0,2).join(' ')}</span>
                <Icon d={IC.chevD} size={14} color={c.gray400} />
              </button>
            </div>
          </header>
          <main style={{ flex: 1, padding: '22px 26px', maxWidth: 1400, width: '100%', margin: '0 auto' }}>
            {renderSection()}
          </main>
          <footer style={{ background: c.white, borderTop: `1px solid ${c.border}`, padding: '12px 26px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: c.gray400 }}>© 2026 Next Best Banking · Secured by 256-bit SSL</span>
            <div style={{ display: 'flex', gap: 20 }}>
              {['Privacy Policy','Terms','Security','Contact Us'].map(l => (
                <button key={l} style={{ fontSize: 12, color: c.gray400, background: 'none', border: 'none', cursor: 'pointer' }}>{l}</button>
              ))}
            </div>
          </footer>
        </div>
      </div>
      {showNotifDrawer && (
        <NotificationCenter
          onClose={() => setShowNotifDrawer(false)}
          onClear={() => setShowNotifDrawer(false)}
          setActive={setActive}
        />
      )}
    </>
  );
}
