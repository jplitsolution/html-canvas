import { apiClient } from './client.js';

export const vendorsApi = {
  list() {
    return apiClient('/vendors');
  },
  create(payload) {
    return apiClient('/vendors', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(id, payload) {
    return apiClient(`/vendors/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  remove(id) {
    return apiClient(`/vendors/${id}`, { method: 'DELETE' });
  },
  listForCampaign(campaignId) {
    return apiClient(`/vendors/campaign/${campaignId}`);
  },
  assignToCampaign(campaignId, payload) {
    return apiClient(`/vendors/campaign/${campaignId}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  removeFromCampaign(campaignId, vendorId) {
    return apiClient(`/vendors/campaign/${campaignId}/${vendorId}`, {
      method: 'DELETE',
    });
  },
};
