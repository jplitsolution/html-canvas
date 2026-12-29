import { apiClient, setAuthToken } from './client'

export async function register(credentials) {
  const result = await apiClient('/auth/register', {
    method: 'POST',
    body: credentials,
  })
  return result
}

export async function login(credentials) {
  const result = await apiClient('/auth/login', {
    method: 'POST',
    body: credentials,
  })
  if (result?.accessToken) {
    setAuthToken(result.accessToken)
  }
  return result
}

export async function logout() {
  try {
    await apiClient('/auth/logout', { method: 'POST' })
  } catch {
    // Cookie clear is best-effort; local token is always removed.
  }
  setAuthToken(null)
}

export const changePassword = async (data) => {
  const result = await apiClient('/auth/change-password', {
    method: 'POST',
    body: data,
  })
  return result
}

export async function getCurrentUser() {
  try {
    return await apiClient('/auth/me')
  } catch {
    setAuthToken(null)
    return null
  }
}
