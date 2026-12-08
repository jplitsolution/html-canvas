import { apiClient } from './client'

export async function getAlertSettings() {
  return apiClient('/alerts/settings')
}

export async function updateAlertSettings(payload) {
  return apiClient('/alerts/settings', { method: 'PUT', body: payload })
}

export async function sendTestAlert() {
  return apiClient('/alerts/test', { method: 'POST' })
}
