import { apiClient } from './client.js';

export const templatesApi = {
  listPrebuilt() {
    return apiClient('/templates/prebuilt');
  },
  listUser() {
    return apiClient('/templates/user');
  },
  get(id) {
    return apiClient(`/templates/${id}`);
  },
  create(payload) {
    return apiClient('/templates', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  remove(id) {
    return apiClient(`/templates/${id}`, { method: 'DELETE' });
  },
  uploadImage(file) {
    const form = new FormData();
    form.append('file', file);
    return apiClient('/uploads', { method: 'POST', body: form });
  },
};
