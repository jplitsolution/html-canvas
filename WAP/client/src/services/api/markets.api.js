import { apiClient } from './client.js';

export const marketsApi = {
  list() {
    return apiClient('/markets');
  },
  create(payload) {
    return apiClient('/markets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  get(countryCode, operatorCode) {
    return apiClient(`/markets/${countryCode}/${operatorCode}`);
  },
  update(countryCode, operatorCode, payload) {
    return apiClient(`/markets/${countryCode}/${operatorCode}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  toggleAlert(countryCode, operatorCode, enabled) {
    return apiClient(`/markets/${countryCode}/${operatorCode}/alert-toggle`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
    });
  },
  listCampaigns(countryCode, operatorCode) {
    return apiClient(`/markets/${countryCode}/${operatorCode}/campaigns`);
  },
  createCampaign(countryCode, operatorCode, payload) {
    return apiClient(`/markets/${countryCode}/${operatorCode}/campaigns`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
