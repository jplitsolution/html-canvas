const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export function getAuthToken() {
  return localStorage.getItem('wap_auth_token') || '';
}

export function setAuthToken(token) {
  if (token) localStorage.setItem('wap_auth_token', token);
  else localStorage.removeItem('wap_auth_token');
}

export async function apiClient(path, options = {}) {
  const token = getAuthToken();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs || 15000);

  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      if (res.status === 401 && token) {
        setAuthToken(null);
      }
      throw new Error(json?.message || `HTTP ${res.status}`);
    }
    return json?.data ?? json;
  } finally {
    clearTimeout(timeoutId);
  }
}
