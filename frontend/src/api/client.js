const API_BASE = '/api';

async function handleResponse(res) {
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      detail = err.detail || err.message || detail;
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }
  return res.json();
}

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/health`);
  return handleResponse(res);
}

export async function fetchChannelAnalytics(query, { refresh = false, sessionId = null } = {}) {
  const params = new URLSearchParams({ query, refresh: String(refresh) });
  if (sessionId) params.set('session_id', sessionId);
  const res = await fetch(`${API_BASE}/analytics/channel?${params.toString()}`);
  return handleResponse(res);
}

export async function fetchDemoAnalytics(channel = 'techcraft') {
  const params = new URLSearchParams({ channel });
  const res = await fetch(`${API_BASE}/analytics/demo?${params.toString()}`);
  return handleResponse(res);
}

export async function compareChannels(channelA, channelB, { demo = false } = {}) {
  const params = new URLSearchParams({
    channel_a: channelA,
    channel_b: channelB,
    demo: String(demo),
  });
  const res = await fetch(`${API_BASE}/analytics/compare?${params.toString()}`);
  return handleResponse(res);
}

export async function fetchOAuthStatus(sessionId) {
  const params = new URLSearchParams();
  if (sessionId) params.set('session_id', sessionId);
  const res = await fetch(`${API_BASE}/oauth/status?${params.toString()}`);
  return handleResponse(res);
}

export async function startOAuthLogin() {
  const res = await fetch(`${API_BASE}/oauth/login`);
  return handleResponse(res);
}

export async function disconnectOAuth(sessionId) {
  const params = new URLSearchParams({ session_id: sessionId });
  const res = await fetch(`${API_BASE}/oauth/disconnect?${params.toString()}`, {
    method: 'POST',
  });
  return handleResponse(res);
}

export async function fetchPrivateAnalytics(sessionId, days = 28) {
  const params = new URLSearchParams({ days: String(days) });
  if (sessionId) params.set('session_id', sessionId);
  const res = await fetch(`${API_BASE}/analytics/private?${params.toString()}`);
  return handleResponse(res);
}

export function getReportDownloadUrl(type, query, demo = false) {
  const params = new URLSearchParams({ query, demo: String(demo) });
  return `${API_BASE}/reports/${type}?${params.toString()}`;
}
