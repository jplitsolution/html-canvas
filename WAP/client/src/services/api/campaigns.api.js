import { apiClient } from './client.js';

export const campaignsApi = {
  list() {
    return apiClient('/campaigns');
  },
  get(id) {
    return apiClient(`/campaigns/${id}`);
  },
  create(payload) {
    return apiClient('/campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(id, payload) {
    return apiClient(`/campaigns/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  remove(id) {
    return apiClient(`/campaigns/${id}`, { method: 'DELETE' });
  },
  applyDefaults(id, verificationMode) {
    return apiClient(`/campaigns/${id}/apply-defaults`, {
      method: 'POST',
      body: JSON.stringify({ verificationMode }),
    });
  },
  getPage(id, pageType) {
    return apiClient(`/campaigns/${id}/pages/${pageType}`);
  },
  savePage(id, pageType, payload) {
    return apiClient(`/campaigns/${id}/pages/${pageType}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  getFlow(id) {
    return apiClient(`/campaigns/${id}/flow`);
  },
  saveFlow(id, payload) {
    return apiClient(`/campaigns/${id}/flow`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
  getApiConfig(id) {
    return apiClient(`/campaigns/${id}/api-config`);
  },
  saveApiConfig(id, payload) {
    return apiClient(`/campaigns/${id}/api-config`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};
