import { DEFAULT_TIMEZONE, getDatePartsInTimezone } from '../../utils/date'

export const POSTBACKS_PAGE_SIZE = 25
export const DAY_LOGS_PAGE_SIZE = 50

export function parseListParam(raw) {
  return [
    ...new Set(
      String(raw || '')
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part && part.toLowerCase() !== 'all'),
    ),
  ]
}

export function operatorStatusBadge(status) {
  const s = String(status || '').toLowerCase()
  const base = 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium'
  if (
    s === 'active' ||
    s === 'active_subscriber' ||
    s === 'activesubscriber' ||
    s === 'success' ||
    s === 'subscribed'
  ) {
    return `${base} bg-emerald-50 text-emerald-700`
  }
  if (s === 'grace' || s === 'parking') return `${base} bg-amber-50 text-amber-800`
  if (s.includes('unsub') || s === 'cancel' || s === 'cancelled') {
    return `${base} bg-slate-100 text-slate-600`
  }
  if (!s) return `${base} bg-slate-100 text-slate-400`
  return `${base} bg-blue-50 text-blue-700`
}

export function statusBadge(status) {
  const s = String(status || '').toLowerCase()
  const base = 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium'
  if (s === 'sent') return `${base} bg-emerald-50 text-emerald-700`
  if (s === 'received') return `${base} bg-sky-50 text-sky-700`
  if (s === 'pending') return `${base} bg-amber-50 text-amber-700`
  if (s === 'failed') return `${base} bg-rose-50 text-rose-700`
  if (s === 'skipped') return `${base} bg-slate-100 text-slate-600`
  return `${base} bg-slate-100 text-slate-700`
}

export const DAY_LOG_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'complete', label: 'Complete (recv + fired)' },
  { id: 'waiting_callback', label: 'Waiting callback' },
  { id: 'fire_failed', label: 'Fire failed' },
  { id: 'he_fail_cg', label: 'No MSISDN → CG' },
  { id: 'callback_unmatched', label: 'Unmatched callback' },
  { id: 'callback_no_row', label: 'Callback, no queue' },
  { id: 'not_queued', label: 'Not queued' },
]

export const HIT_FILTERS = [
  { id: 'all', label: 'All hits' },
  { id: 'billing_callback', label: 'Billing callback' },
  { id: 'vendor_postback', label: 'Vendor fire' },
  { id: 'ok', label: 'Passed' },
  { id: 'failed', label: 'Failed' },
  { id: 'unmatched', label: 'Unmatched' },
  { id: 'with_msisdn', label: 'Number received' },
  { id: 'without_msisdn', label: 'Number missing' },
]

export const DAY_LOG_FILTER_IDS = new Set(DAY_LOG_FILTERS.map((f) => f.id))
export const HIT_FILTER_IDS = new Set(HIT_FILTERS.map((f) => f.id))

export const DAY_LOG_VIEWS = [
  { id: 'hits', label: 'Every hit (datewise)' },
  { id: 'numbers', label: 'By number' },
]

export const DAY_LOG_GROUP_BY = [
  { id: 'date', label: 'By day' },
  { id: 'campaign', label: 'By campaign' },
  { id: 'vendor', label: 'By vendor' },
  { id: 'campaign_vendor', label: 'Campaign × vendor' },
]

export function ymdOf(value, timezone) {
  if (!value) return 'unknown'
  try {
    return getDatePartsInTimezone(timezone || DEFAULT_TIMEZONE, new Date(value))
  } catch {
    return String(value).slice(0, 10) || 'unknown'
  }
}

export function groupByDate(rows, timezone, pickAt) {
  const groups = []
  const map = new Map()
  for (const row of rows) {
    const day = pickAt(row) || 'unknown'
    if (!map.has(day)) {
      const group = { date: day, rows: [] }
      map.set(day, group)
      groups.push(group)
    }
    map.get(day).rows.push(row)
  }
  return groups
}

export function rowKeyOf(row) {
  return row.rowKey || row.msisdn || (row.visitId ? `visit:${row.visitId}` : `click:${row.clickId || ''}`)
}
