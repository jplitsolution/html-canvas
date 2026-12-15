import { apiClient } from './client.js';

export const otpApi = {
  send(payload) {
    return apiClient('/otp/send', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  verify(payload) {
    return apiClient('/otp/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
