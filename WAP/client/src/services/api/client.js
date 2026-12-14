const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export async function apiClient(path, options = {}) {
  const token = localStorage.getItem('wap_auth_token');
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(json?.message || `HTTP ${res.status}`);
  }
  return json?.data ?? json;
}
