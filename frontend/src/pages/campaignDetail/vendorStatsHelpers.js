import { clampPayoutPercent } from '../../services/api/otp'

export const VENDOR_DATE_PRESETS = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'week', label: 'Last 7 Days' },
  { id: 'month', label: 'Last 30 Days' },
  { id: 'custom', label: 'Custom' },
]

export function relativeUrl(url) {
  if (!url || typeof window === 'undefined') return url
  return url.replace(window.location.origin, '')
}

/**
 * API expose funnel, counts only. We never hold the money, so there are no
 * advertiser / publisher / profit amount columns here.
 */
export const PIN_COLUMNS = [
  { key: 'pinRequest', label: 'Pin Request', hint: 'PIN send API calls received' },
  { key: 'pinSendSuccess', label: 'Pin_Send Success', hint: 'PIN sent by the operator' },
  { key: 'uniquePinSend', label: 'Unique Pin_Send', hint: 'Distinct MSISDN with a PIN sent', tint: 'bg-accent-muted/40' },
  { key: 'pinValRequest', label: 'Pin_Val Request', hint: 'PIN validate API calls received' },
  {
    key: 'uniquePinValRequest',
    label: 'Unique Pin_Val Request',
    hint: 'Distinct MSISDN attempting validation',
    tint: 'bg-accent-muted/40',
  },
  { key: 'pinValSuccess', label: 'Pin_Val Success', hint: 'PIN validated by the operator' },
  {
    key: 'failedVerify',
    label: 'Failed Pin_Val',
    hint: 'PIN validations failed with reason breakdown',
    tint: 'bg-danger-muted/30',
  },
  { key: 'uniquePinVal', label: 'Unique Pin_Val', hint: 'Distinct MSISDN validated', tint: 'bg-accent-muted/40' },
  {
    key: 'sendConversion',
    label: 'Send Conversion',
    hint: 'Validations forwarded to the vendor after the payout cut',
    tint: 'bg-success-muted/50',
  },
]

export function sumPinColumns(rows) {
  const totals = Object.fromEntries(PIN_COLUMNS.map((col) => [col.key, 0]))
  const failedVerifyBreakdown = {}
  const failedBreakdown = {}
  for (const row of rows) {
    for (const col of PIN_COLUMNS) totals[col.key] += Number(row?.[col.key]) || 0
    const vbd = row?.failedVerifyBreakdown || row?.failedBreakdown || {}
    for (const [reason, count] of Object.entries(vbd)) {
      failedVerifyBreakdown[reason] = (failedVerifyBreakdown[reason] || 0) + (Number(count) || 0)
    }
    const fbd = row?.failedBreakdown || {}
    for (const [reason, count] of Object.entries(fbd)) {
      failedBreakdown[reason] = (failedBreakdown[reason] || 0) + (Number(count) || 0)
    }
  }
  const cr = (num) => (totals.pinRequest > 0 ? (num / totals.pinRequest) * 100 : 0)
  return {
    ...totals,
    failedVerifyBreakdown,
    failedBreakdown,
    advCrPercent: cr(totals.pinValSuccess),
    pubCrPercent: cr(totals.sendConversion),
  }
}

export function serializeTrackings(list) {
  return (list || [])
    .map((t) => ({
      vendorId: Number(t.vendorId ?? t.vendor?.id),
      affiliateId: null,
      active: t.active !== false,
      payoutPercent: clampPayoutPercent(t.payoutPercent ?? 100),
      allowedCallbackStatuses:
        typeof t.allowedCallbackStatuses === 'string'
          ? t.allowedCallbackStatuses.trim() || null
          : t.allowedCallbackStatuses || null,
      cappingEnabled: Boolean(t.cappingEnabled),
      cappingMetric: String(t.cappingMetric || '').toLowerCase() === 'clicks' ? 'clicks' : 'conversions',
      cappingLimit: t.cappingLimit != null && t.cappingLimit !== '' ? parseInt(t.cappingLimit, 10) : null,
      cappingAction: String(t.cappingAction || '').toLowerCase() === 'fallback' ? 'fallback' : 'stop',
      cappingInterval: ['daily', 'weekly', 'monthly', 'total'].includes(
        String(t.cappingInterval || '').toLowerCase(),
      )
        ? String(t.cappingInterval).toLowerCase()
        : 'daily',
      fallbackCampaignId:
        t.fallbackCampaignId != null && t.fallbackCampaignId !== '' ? parseInt(t.fallbackCampaignId, 10) : null,
    }))
    .filter((t) => t.vendorId)
}
