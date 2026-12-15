import { apiClient, setAuthToken } from './client.js';

export const authApi = {
  async login(email, password) {
    const data = await apiClient('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data?.accessToken) setAuthToken(data.accessToken);
    return data;
  },
  async register(name, email, password) {
    const data = await apiClient('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    if (data?.accessToken) setAuthToken(data.accessToken);
    return data;
  },
  me() {
    return apiClient('/auth/me');
  },
  logout() {
    setAuthToken(null);
  },
};
