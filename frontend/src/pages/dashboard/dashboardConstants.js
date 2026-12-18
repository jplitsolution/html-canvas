export const DASHBOARD_DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'week', label: 'Last 7 Days' },
  { id: 'month', label: 'Last 30 Days' },
  { id: 'custom', label: 'Custom' },
]

export const EVENT_COLOR_MAP = {
  VISIT: '#3b82f6',
  OTP_SEND: '#f59e0b',
  OTP_VERIFY: '#8b5cf6',
  SUBSCRIBE_SUCCESS: '#059669',
  SUBSCRIBE_FAILED: '#ef4444',
}

export const FUNNEL_FROM_STATS = [
  { key: 'VISIT', label: 'Visits', field: 'visits', color: EVENT_COLOR_MAP.VISIT },
  { key: 'OTP_SEND', label: 'OTP sent', field: 'otpSend', color: EVENT_COLOR_MAP.OTP_SEND },
  { key: 'OTP_VERIFY', label: 'OTP verified', field: 'otpVerify', color: EVENT_COLOR_MAP.OTP_VERIFY },
  {
    key: 'SUBSCRIBE_SUCCESS',
    label: 'Subscribe success',
    field: 'subscribeSuccess',
    color: EVENT_COLOR_MAP.SUBSCRIBE_SUCCESS,
  },
  {
    key: 'SUBSCRIBE_FAILED',
    label: 'Subscribe failed',
    field: 'subscribeFailed',
    color: EVENT_COLOR_MAP.SUBSCRIBE_FAILED,
  },
]

export function operatorBarColor(status) {
  const s = String(status || '').toLowerCase()
  if (
    s === 'active' ||
    s === 'active_subscriber' ||
    s === 'activesubscriber' ||
    s === 'success' ||
    s === 'ok' ||
    s === 'subscribed' ||
    s === 'true' ||
    s === '1'
  ) {
    return '#10b981'
  }
  if (s === 'grace' || s === 'parking' || s === 'low_balance' || s === 'pending') {
    return '#f59e0b'
  }
  if (s.includes('unsub') || s === 'cancel' || s === 'cancelled' || s === 'inactive') {
    return '#64748b'
  }
  if (s === 'failed' || s === 'false' || s === 'error' || s === 'unmatched') {
    return '#ef4444'
  }
  return '#2563eb'
}

export function getEventTypeBadgeClass(eventType) {
  const t = String(eventType).toUpperCase()
  if (t.includes('SUCCESS') || t.includes('VERIFIED')) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200/60'
  }
  if (t.includes('FAIL') || t.includes('BLOCKED') || t.includes('ERROR')) {
    return 'bg-rose-50 text-rose-700 border-rose-200/60'
  }
  if (t.includes('OTP') || t.includes('PENDING')) {
    return 'bg-amber-50 text-amber-700 border-amber-200/60'
  }
  if (t.includes('CLICK')) {
    return 'bg-blue-50 text-blue-700 border-blue-200/60'
  }
  return 'bg-slate-50 text-slate-700 border-slate-200/60'
}

export function getOperatorStatusBadgeClass(status) {
  const s = String(status || '').toLowerCase()
  if (
    s === 'active' ||
    s === 'active_subscriber' ||
    s === 'activesubscriber' ||
    s === 'success' ||
    s === 'ok' ||
    s === 'subscribed' ||
    s === 'true' ||
    s === '1'
  ) {
    return 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20'
  }
  if (s === 'grace' || s === 'parking' || s === 'low_balance' || s === 'pending') {
    return 'bg-amber-500/10 text-amber-700 border-amber-500/20'
  }
  if (s.includes('unsub') || s === 'cancel' || s === 'cancelled' || s === 'inactive') {
    return 'bg-slate-500/10 text-slate-600 border-slate-500/20'
  }
  if (s === 'failed' || s === 'false' || s === 'error' || s === 'unmatched') {
    return 'bg-rose-500/10 text-rose-700 border-rose-500/20'
  }
  return 'bg-blue-500/10 text-blue-700 border-blue-500/20'
}

export function getStatusBadgeClass(status) {
  const s = String(status).toUpperCase()
  if (s === 'ACTIVE' || s.includes('SUCCESS') || s.includes('SUBSCRIBED')) {
    return 'bg-emerald-50 text-emerald-600 border-emerald-200'
  }
  if (s === 'PENDING' || s === 'INACTIVE' || s === 'NEW') {
    return 'bg-amber-50 text-amber-600 border-amber-200'
  }
  if (s.includes('FAILED') || s.includes('BLOCKED')) {
    return 'bg-rose-50 text-rose-600 border-rose-200'
  }
  return 'bg-slate-50 text-slate-600 border-slate-200'
}
