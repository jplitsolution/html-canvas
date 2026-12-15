import { apiClient } from './client.js';

export const postbacksApi = {
  list(limit = 50) {
    return apiClient(`/postbacks?limit=${limit}`);
  },
  fire(id, force = false) {
    return apiClient(`/postbacks/${id}/fire`, {
      method: 'POST',
      body: JSON.stringify({ force }),
    });
  },
};
