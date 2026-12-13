import { apiClient } from './api/client'

const buildQuery = (params = {}) => {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      qs.set(k, String(v))
    }
  }
  const str = qs.toString()
  return str ? `?${str}` : ''
}

export async function getAsiacellJs({ campaignId, visitId } = {}) {
  return apiClient(
    `/flow/asiacell/js${buildQuery({ campaignId, visitId })}`,
    { method: 'GET', timeout: 25000 },
  )
}

export async function sendAsiacellPin({
  campaignId,
  visitId,
  msisdn,
  trackerRequestId,
  antiFrauduniqId,
} = {}) {
  return apiClient('/flow/asiacell/send-pin', {
    method: 'POST',
    body: {
      campaignId,
      visitId,
      msisdn,
      trackerRequestId,
      // Pass raw antiFrauduniqId unchanged — do NOT trim spaces
      antiFrauduniqId,
    },
    timeout: 25000,
  })
}

export async function verifyAsiacellPin({
  campaignId,
  visitId,
  msisdn,
  pin,
  pinRequestId,
} = {}) {
  return apiClient('/flow/asiacell/verify-pin', {
    method: 'POST',
    body: {
      campaignId,
      visitId,
      msisdn,
      pin,
      pinRequestId,
    },
    timeout: 25000,
  })
}

export async function getAsiacellInfo({ campaignId, visitId, msisdn } = {}) {
  return apiClient(
    `/flow/asiacell/info${buildQuery({ campaignId, visitId, msisdn })}`,
    { method: 'GET', timeout: 20000 },
  )
}

const SCRIPT_ELEMENT_ID = 'asiacell-beecell-antifraud-js'

/**
 * Safely execute Beecell's Anti-Fraud JS in the browser DOM.
 * Handles null/empty script gracefully.
 */
export function executeProviderScript(scriptText) {
  if (typeof document === 'undefined') return false
  if (!scriptText || typeof scriptText !== 'string' || !scriptText.trim()) {
    return false
  }
  const existing = document.getElementById(SCRIPT_ELEMENT_ID)
  if (existing) existing.remove()

  const el = document.createElement('script')
  el.id = SCRIPT_ELEMENT_ID
  el.type = 'text/javascript'
  el.text = scriptText
  document.head.appendChild(el)
  return true
}
