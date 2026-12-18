import {
  GLOBAL_CALLBACK_STATUSES,
  vendorFireSkipCopy,
} from '../../components/partners/AllowedCallbackStatusesField'

export function isActiveStatusLabel(status) {
  const s = String(status || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
  return s === 'active' || s === 'active_subscriber' || s === 'activesubscriber'
}

export function statusClass(status) {
  const s = String(status || '').toUpperCase()
  if (isActiveStatusLabel(status) || s.includes('SUCCESS') || s.includes('SUBSCRIBED') || s === 'SENT') {
    return 'text-emerald-700 bg-emerald-50 border-emerald-200'
  }
  if (s === 'NEW' || s === 'INACTIVE' || s === 'PENDING' || s === 'GRACE' || s.includes('PARKING') || s === 'HELD') {
    return 'text-amber-700 bg-amber-50 border-amber-200'
  }
  if (
    s.includes('FAILED') ||
    s.includes('BLOCKED') ||
    s.includes('UNSUB') ||
    s.includes('SUSPEND') ||
    s.includes('UNKNOWN')
  ) {
    return 'text-rose-700 bg-rose-50 border-rose-200'
  }
  return 'text-slate-600 bg-slate-50 border-slate-200'
}

export function eventPack(metadata) {
  if (!metadata || typeof metadata !== 'object') return ''
  const raw = metadata.pack || metadata.planId
  return String(raw || '').trim().toLowerCase()
}

export function parseJsonish(value) {
  if (value == null || value === '') return null
  if (typeof value === 'object') return value
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

export function billingSkipFromPayload(payload) {
  if (!payload || typeof payload !== 'object') return null
  if (payload.vendorFired !== false) return null
  const received = payload.receivedStatus || payload.operatorStatus || payload.status
  if (!received) return null
  return vendorFireSkipCopy(received, payload.allowedStatuses || GLOBAL_CALLBACK_STATUSES)
}

export function eventChip(metadata, key) {
  if (!metadata || typeof metadata !== 'object') return ''
  return String(metadata[key] || '').trim()
}

const EVENT_DESCRIPTIONS = {
  VISIT: 'Visitor landed on the campaign URL.',
  HOME_VIEW: 'Home page displayed to user.',
  SUBSCRIBE_CLICK: 'User clicked a subscribe / banner button.',
  CG_REDIRECT: 'User redirected to the operator CG page with click_id.',
  CONFIRM_CLICK: 'User confirmed a pack and hit the billing subscribe API.',
  OTP_VIEW: 'OTP page displayed.',
  OTP_SEND: 'OTP dispatched to subscriber device.',
  OTP_VERIFY: 'User submitted OTP for verification.',
  SUBSCRIBE_SUCCESS: 'Subscription confirmed or already subscribed.',
  SUBSCRIBE_FAILED: 'Subscription failed or rejected by partner gateway.',
  API_CHECKSUB: 'Partner subscription status check (checksub).',
  API_DELAYED_CHECKSUB: '30-minute checksub — the partner API this audit actually called.',
  CHECKSUB_30M: '30-minute post-conversion operator checksub audit.',
  API_PRIORITY: 'Priority Chain API check (page actions).',
  API_SUBSCRIBE: 'Partner subscribe / billing API call.',
  API_BLOCKLIST: 'Partner blocklist check.',
  API_RESOLVE_MSISDN: 'Partner MSISDN resolve call.',
  API_HE_TOKEN: 'HE token exchange.',
  API_HE_MSISDN: 'HE masked MSISDN fetch.',
  API_HE_RESOLVE: 'HE custom MSISDN resolve.',
  API_HE_REDIRECT: 'HE success/fail redirect decision.',
  API_CG_REDIRECT: 'CG redirect URL issued (HOME CTA or landing).',
  API_BILLING_CALLBACK: 'Billing / operator callback received on our endpoint.',
  API_VENDOR_POSTBACK: 'Outbound vendor / affiliate CPA postback we fired.',
  API_OTP_SEND: 'Outbound partner OTP send API call.',
  API_OTP_VERIFY: 'Outbound partner OTP verify API call.',
  API_OTP_EXPOSE_SEND_IN: 'Inbound OTP expose send request (mediator).',
  API_OTP_EXPOSE_VERIFY_IN: 'Inbound OTP expose verify request (mediator).',
  API_DCB_CONFIG: 'Outbound Universe DCB public config fetch.',
  API_DCB_SUBSCRIPTIONS: 'Outbound Universe DCB subscriptions / status check.',
  API_DCB_PINCODE: 'Outbound Universe DCB PIN request to the operator.',
  API_DCB_CONFIRM: 'Outbound Universe DCB PIN confirm to the operator.',
  API_DCB_EXPOSE_CONFIG_IN: 'Inbound DCB expose pack list (vendor hit).',
  API_DCB_EXPOSE_PINCODE_IN: 'Inbound DCB expose PIN request (vendor hit).',
  API_DCB_EXPOSE_CONFIRM_IN: 'Inbound DCB expose PIN confirm (vendor hit).',
  API_DCB_EXPOSE_STATUS_IN: 'Inbound DCB expose status poll (vendor hit).',
  API_ORANGE_BF_CHECKSUB: 'Orange BF subscriber status check (checksub).',
  API_ORANGE_BF_OTP_SEND: 'Orange BF SMS OTP generate & dispatch call.',
  API_ORANGE_BF_OTP_VERIFY: 'Orange BF OTP validate & verify call.',
  API_ORANGE_BF_UNSUB: 'Orange BF subscriber unsubscribe request.',
  API_ORANGE_BF_SYNC: 'Orange BF subscription engine sync.',
  API_ORANGE_BF_EXPOSE_CHECK_IN: 'Inbound Orange BF vendor CheckSub request.',
  API_ORANGE_BF_EXPOSE_SEND_IN: 'Inbound Orange BF vendor OTP Send request.',
  API_ORANGE_BF_EXPOSE_VERIFY_IN: 'Inbound Orange BF vendor OTP Verify request.',
  API_ORANGE_BF_EXPOSE_UNSUB_IN: 'Inbound Orange BF vendor Unsubscribe request.',
  API_ASIACELL_GET_JS: 'Asiacell Beecell Anti-Fraud JS session fetch.',
  API_ASIACELL_SEND_PIN: 'Asiacell Beecell SMS PIN dispatch call.',
  API_ASIACELL_VERIFY_PIN: 'Asiacell Beecell PIN verification call.',
  API_ASIACELL_USER_INFO: 'Asiacell Beecell live subscriber /info status check.',
  API_ASIACELL_EXPOSE_JS_IN: 'Inbound Asiacell vendor Get JS request.',
  API_ASIACELL_EXPOSE_SEND_IN: 'Inbound Asiacell vendor Send PIN request.',
  API_ASIACELL_EXPOSE_VERIFY_IN: 'Inbound Asiacell vendor Verify PIN request.',
  API_ASIACELL_EXPOSE_INFO_IN: 'Inbound Asiacell vendor Subscriber Info request.',
  CALLBACK_RECEIVED: 'Billing / operator callback received.',
  POSTBACK_PENDING: 'Vendor CPA postback queued, waiting for billing confirmation.',
  POSTBACK_SENT: 'Vendor / affiliate postback fired successfully.',
  POSTBACK_FAILED: 'Vendor / affiliate postback failed or returned an error.',
}

export function eventDescription(eventType) {
  return EVENT_DESCRIPTIONS[eventType] || null
}

export function getRequestPayload(call) {
  if (!call) return null
  if (call.requestBody != null && call.requestBody !== '') {
    return call.requestBody
  }
  if (call.requestUrl && call.requestUrl.includes('?')) {
    try {
      const qIndex = call.requestUrl.indexOf('?')
      const search = call.requestUrl.slice(qIndex + 1)
      const params = Object.fromEntries(new URLSearchParams(search).entries())
      if (Object.keys(params).length > 0) return params
    } catch {
      /* ignore malformed URL */
    }
  }
  return null
}

export function categorizeTimelineItem(item, apiCall) {
  const type = String(item.eventType || '').toUpperCase()
  const callType = String(apiCall?.callType || '').toLowerCase()

  if (callType.includes('asiacell') && (callType.includes('get_js') || callType.includes('_js'))) {
    return {
      stepIndex: 1,
      stepKey: 'LANDING',
      stepTitle: 'Step 1: Landing & Anti-Fraud JS',
      badge: 'HOME',
      badgeColor: 'text-sky-700 bg-sky-50 border-sky-200',
    }
  }

  if (callType.includes('asiacell') && (callType.includes('send') || callType.includes('verify'))) {
    return {
      stepIndex: 3,
      stepKey: 'VERIFICATION',
      stepTitle: 'Step 3: OTP / PIN Verification & Billing Auth',
      badge: 'OTP',
      badgeColor: 'text-purple-700 bg-purple-50 border-purple-200',
    }
  }

  if (type === 'CHECKSUB_30M' || callType === 'delayed_checksub') {
    return {
      stepIndex: 4,
      stepKey: 'OUTCOME',
      stepTitle: 'Step 4: Activation, Billing & Postback',
      badge: 'COMPLETION',
      badgeColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    }
  }

  if (
    type === 'VISIT' ||
    type === 'HOME_VIEW' ||
    type.includes('RESOLVE_MSISDN') ||
    type.includes('API_HE_') ||
    (type.includes('CHECKSUB') && type !== 'CHECKSUB_30M') ||
    callType === 'checksub' ||
    callType.includes('he_') ||
    callType.includes('resolve')
  ) {
    return {
      stepIndex: 1,
      stepKey: 'LANDING',
      stepTitle: 'Step 1: Landing & Identification',
      badge: 'HOME',
      badgeColor: 'text-sky-700 bg-sky-50 border-sky-200',
    }
  }

  if (
    type === 'SUBSCRIBE_CLICK' ||
    type.includes('PRIORITY') ||
    callType === 'priority' ||
    type.includes('BLOCKLIST')
  ) {
    return {
      stepIndex: 2,
      stepKey: 'PLAN_SELECTION',
      stepTitle: 'Step 2: Plan Selection & Priority Check',
      badge: 'CONFIRM / STEP 2',
      badgeColor: 'text-blue-700 bg-blue-50 border-blue-200',
    }
  }

  if (
    type.includes('OTP') ||
    type.includes('PIN') ||
    type.includes('DCB') ||
    type.includes('CONFIRM_CLICK') ||
    callType.includes('otp') ||
    callType.includes('dcb') ||
    callType.includes('pincode') ||
    callType === 'asiacell_get_js' ||
    callType === 'asiacell_send_pin' ||
    callType === 'asiacell_verify_pin' ||
    callType.startsWith('asiacell_expose_js') ||
    callType.startsWith('asiacell_expose_send') ||
    callType.startsWith('asiacell_expose_verify')
  ) {
    return {
      stepIndex: 3,
      stepKey: 'VERIFICATION',
      stepTitle: 'Step 3: OTP / PIN Verification & Billing Auth',
      badge: 'OTP',
      badgeColor: 'text-purple-700 bg-purple-50 border-purple-200',
    }
  }

  return {
    stepIndex: 4,
    stepKey: 'OUTCOME',
    stepTitle: 'Step 4: Subscription Outcome & Postback',
    badge: 'THANKYOU / BILLING',
    badgeColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  }
}
