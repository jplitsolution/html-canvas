import { memo, useCallback, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Activity,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  Globe,
  KeyRound,
  MousePointerClick,
  Phone,
  Terminal,
  User,
  XCircle,
  Code2,
  Copy,
  Check,
  GitFork,
  Layers,
  ListFilter,
  Workflow,
  ArrowRight,
} from 'lucide-react'
import AppShell from '../components/ui/AppShell'
import Button from '../components/ui/Button'
import { useVisitDetailQuery } from '../hooks/queries/useAnalyticsQueries'
import { formatDate } from '../utils/date'
import {
  GLOBAL_CALLBACK_STATUSES,
  vendorFireSkipCopy,
} from '../components/partners/AllowedCallbackStatusesField'

function isActiveStatusLabel(status) {
  const s = String(status || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
  return s === 'active' || s === 'active_subscriber' || s === 'activesubscriber'
}

function getEventIcon(eventType, status) {
  const t = String(eventType || '').toUpperCase()
  if (t === 'CHECKSUB_30M') {
    const s = String(status || '').toUpperCase()
    if (isActiveStatusLabel(status) || s.includes('SUCCESS')) {
      return <CheckCircle2 className="w-4 h-4 text-emerald-600" />
    }
    return <Activity className="w-4 h-4 text-amber-600" />
  }
  if (t.startsWith('API_')) return <Code2 className="w-4 h-4 text-sky-600" />
  if (t.includes('SUBSCRIBED') || t.includes('SUCCESS')) {
    return <CheckCircle2 className="w-4 h-4 text-emerald-500" />
  }
  if (t.includes('FAILED') || t.includes('LIMIT') || t.includes('BRUTE') || t.includes('BLOCKED')) {
    return <XCircle className="w-4 h-4 text-rose-500" />
  }
  if (t.includes('OTP_VERIFY') || t.includes('OTP_EXPOSE_VERIFY')) return <KeyRound className="w-4 h-4 text-violet-500" />
  if (
    t.includes('OTP_SEND') ||
    t.includes('OTP_EXPOSE_SEND') ||
    t.includes('OTP_VIEW') ||
    t.includes('OTP_SHOWN')
  ) {
    return <Phone className="w-4 h-4 text-amber-500" />
  }
  if (t.includes('CLICK') || t.includes('CG_REDIRECT')) return <MousePointerClick className="w-4 h-4 text-indigo-500" />
  if (t.includes('VISIT')) return <Compass className="w-4 h-4 text-blue-500" />
  if (t.includes('VIEW') || t.includes('SHOWN')) return <Eye className="w-4 h-4 text-gray-500" />
  return <Clock className="w-4 h-4 text-gray-400" />
}

function statusClass(status) {
  const s = String(status || '').toUpperCase()
  if (isActiveStatusLabel(status) || s.includes('SUCCESS') || s.includes('SUBSCRIBED') || s === 'SENT') {
    return 'text-emerald-700 bg-emerald-50 border-emerald-200'
  }
  if (s === 'NEW' || s === 'INACTIVE' || s === 'PENDING' || s === 'GRACE' || s.includes('PARKING') || s === 'HELD') {
    return 'text-amber-700 bg-amber-50 border-amber-200'
  }
  if (s.includes('FAILED') || s.includes('BLOCKED') || s.includes('UNSUB') || s.includes('SUSPEND') || s.includes('UNKNOWN')) {
    return 'text-rose-700 bg-rose-50 border-rose-200'
  }
  return 'text-gray-600 bg-gray-50 border-gray-200'
}

function eventPack(metadata) {
  if (!metadata || typeof metadata !== 'object') return ''
  const raw = metadata.pack || metadata.planId
  return String(raw || '').trim().toLowerCase()
}

function parseJsonish(value) {
  if (value == null || value === '') return null
  if (typeof value === 'object') return value
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

function billingSkipFromPayload(payload) {
  if (!payload || typeof payload !== 'object') return null
  if (payload.vendorFired !== false) return null
  const received =
    payload.receivedStatus || payload.operatorStatus || payload.status
  if (!received) return null
  return vendorFireSkipCopy(
    received,
    payload.allowedStatuses || GLOBAL_CALLBACK_STATUSES,
  )
}

function eventChip(metadata, key) {
  if (!metadata || typeof metadata !== 'object') return ''
  return String(metadata[key] || '').trim()
}

function eventDescription(eventType) {
  switch (eventType) {
    case 'VISIT':
      return 'Visitor landed on the campaign URL.'
    case 'HOME_VIEW':
      return 'Home page displayed to user.'
    case 'SUBSCRIBE_CLICK':
      return 'User clicked a subscribe / banner button.'
    case 'CG_REDIRECT':
      return 'User redirected to the operator CG page with click_id.'
    case 'CONFIRM_CLICK':
      return 'User confirmed a pack and hit the billing subscribe API.'
    case 'OTP_VIEW':
      return 'OTP page displayed.'
    case 'OTP_SEND':
      return 'OTP dispatched to subscriber device.'
    case 'OTP_VERIFY':
      return 'User submitted OTP for verification.'
    case 'SUBSCRIBE_SUCCESS':
      return 'Subscription confirmed or already subscribed.'
    case 'SUBSCRIBE_FAILED':
      return 'Subscription failed or rejected by partner gateway.'
    case 'API_CHECKSUB':
      return 'Partner subscription status check (checksub).'
    case 'API_DELAYED_CHECKSUB':
      return '30-minute checksub — the partner API this audit actually called.'
    case 'CHECKSUB_30M':
      return '30-minute post-conversion operator checksub audit.'
    case 'API_PRIORITY':
      return 'Priority Chain API check (page actions).'
    case 'API_SUBSCRIBE':
      return 'Partner subscribe / billing API call.'
    case 'API_BLOCKLIST':
      return 'Partner blocklist check.'
    case 'API_RESOLVE_MSISDN':
      return 'Partner MSISDN resolve call.'
    case 'API_HE_TOKEN':
      return 'HE token exchange.'
    case 'API_HE_MSISDN':
      return 'HE masked MSISDN fetch.'
    case 'API_HE_RESOLVE':
      return 'HE custom MSISDN resolve.'
    case 'API_HE_REDIRECT':
      return 'HE success/fail redirect decision.'
    case 'API_CG_REDIRECT':
      return 'CG redirect URL issued (HOME CTA or landing).'
    case 'API_BILLING_CALLBACK':
      return 'Billing / operator callback received on our endpoint.'
    case 'API_VENDOR_POSTBACK':
      return 'Outbound vendor / affiliate CPA postback we fired.'
    case 'API_OTP_SEND':
      return 'Outbound partner OTP send API call.'
    case 'API_OTP_VERIFY':
      return 'Outbound partner OTP verify API call.'
    case 'API_OTP_EXPOSE_SEND_IN':
      return 'Inbound OTP expose send request (mediator).'
    case 'API_OTP_EXPOSE_VERIFY_IN':
      return 'Inbound OTP expose verify request (mediator).'
    case 'API_DCB_CONFIG':
      return 'Outbound Universe DCB public config fetch.'
    case 'API_DCB_SUBSCRIPTIONS':
      return 'Outbound Universe DCB subscriptions / status check.'
    case 'API_DCB_PINCODE':
      return 'Outbound Universe DCB PIN request to the operator.'
    case 'API_DCB_CONFIRM':
      return 'Outbound Universe DCB PIN confirm to the operator.'
    case 'API_DCB_EXPOSE_CONFIG_IN':
      return 'Inbound DCB expose pack list (vendor hit).'
    case 'API_DCB_EXPOSE_PINCODE_IN':
      return 'Inbound DCB expose PIN request (vendor hit).'
    case 'API_DCB_EXPOSE_CONFIRM_IN':
      return 'Inbound DCB expose PIN confirm (vendor hit).'
    case 'API_DCB_EXPOSE_STATUS_IN':
      return 'Inbound DCB expose status poll (vendor hit).'
    case 'API_ORANGE_BF_CHECKSUB':
      return 'Orange BF subscriber status check (checksub).'
    case 'API_ORANGE_BF_OTP_SEND':
      return 'Orange BF SMS OTP generate & dispatch call.'
    case 'API_ORANGE_BF_OTP_VERIFY':
      return 'Orange BF OTP validate & verify call.'
    case 'API_ORANGE_BF_UNSUB':
      return 'Orange BF subscriber unsubscribe request.'
    case 'API_ORANGE_BF_SYNC':
      return 'Orange BF subscription engine sync.'
    case 'API_ORANGE_BF_EXPOSE_CHECK_IN':
      return 'Inbound Orange BF vendor CheckSub request.'
    case 'API_ORANGE_BF_EXPOSE_SEND_IN':
      return 'Inbound Orange BF vendor OTP Send request.'
    case 'API_ORANGE_BF_EXPOSE_VERIFY_IN':
      return 'Inbound Orange BF vendor OTP Verify request.'
    case 'API_ORANGE_BF_EXPOSE_UNSUB_IN':
      return 'Inbound Orange BF vendor Unsubscribe request.'
    case 'API_ASIACELL_GET_JS':
      return 'Asiacell Beecell Anti-Fraud JS session fetch.'
    case 'API_ASIACELL_SEND_PIN':
      return 'Asiacell Beecell SMS PIN dispatch call.'
    case 'API_ASIACELL_VERIFY_PIN':
      return 'Asiacell Beecell PIN verification call.'
    case 'API_ASIACELL_USER_INFO':
      return 'Asiacell Beecell live subscriber /info status check.'
    case 'API_ASIACELL_EXPOSE_JS_IN':
      return 'Inbound Asiacell vendor Get JS request.'
    case 'API_ASIACELL_EXPOSE_SEND_IN':
      return 'Inbound Asiacell vendor Send PIN request.'
    case 'API_ASIACELL_EXPOSE_VERIFY_IN':
      return 'Inbound Asiacell vendor Verify PIN request.'
    case 'API_ASIACELL_EXPOSE_INFO_IN':
      return 'Inbound Asiacell vendor Subscriber Info request.'
    case 'CALLBACK_RECEIVED':
      return 'Billing / operator callback received.'
    case 'POSTBACK_PENDING':
      return 'Vendor CPA postback queued, waiting for billing confirmation.'
    case 'POSTBACK_SENT':
      return 'Vendor / affiliate postback fired successfully.'
    case 'POSTBACK_FAILED':
      return 'Vendor / affiliate postback failed or returned an error.'
    default:
      return null
  }
}

function getRequestPayload(call) {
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
    } catch {}
  }
  return null
}

function JsonBlock({ value, label, fallbackText }) {
  const [copied, setCopied] = useState(false)

  const text = useMemo(() => {
    if (value == null || value === '') return null
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value)
        return JSON.stringify(parsed, null, 2)
      } catch {
        return value
      }
    }
    return JSON.stringify(value, null, 2)
  }, [value])

  const handleCopy = useCallback(() => {
    if (!text) return
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [text])

  if (!text) {
    if (!fallbackText) return null
    return (
      <div className="mt-2">
        {label && (
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
            {label}
          </p>
        )}
        <p className="text-xs text-gray-400 italic bg-gray-50 border border-gray-100 rounded-lg p-2.5">
          {fallbackText}
        </p>
      </div>
    )
  }

  return (
    <div className="mt-2 relative group">
      <div className="flex items-center justify-between mb-1">
        {label && (
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
            {label}
          </p>
        )}
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-[10px] font-medium text-gray-400 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 px-2 py-0.5 rounded transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-600" />
              <span className="text-emerald-600">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="text-[11px] font-mono leading-relaxed bg-gray-950 text-gray-100 rounded-lg p-3 overflow-x-auto max-h-80 whitespace-pre-wrap break-all shadow-inner border border-gray-800">
        {text}
      </pre>
    </div>
  )
}

function ApiCallCard({ call, defaultOpen }) {
  const [open, setOpen] = useState(Boolean(defaultOpen))
  const [copiedUrl, setCopiedUrl] = useState(false)
  const summary = call.summary || {}

  const handleCopyUrl = useCallback(() => {
    if (!call.requestUrl) return
    navigator.clipboard.writeText(call.requestUrl)
    setCopiedUrl(true)
    setTimeout(() => setCopiedUrl(false), 2000)
  }, [call.requestUrl])

  const httpStatus = call.responseStatus
  const isHttpOk = httpStatus != null && httpStatus >= 200 && httpStatus < 300

  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-gray-50/80 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          {open ? (
            <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
          )}
          <span className="text-xs font-black uppercase tracking-wide text-gray-800">
            {call.eventType?.replace(/_/g, ' ')}
          </span>
          {call.statusLabel && (
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${statusClass(call.statusLabel)}`}
            >
              {call.statusLabel}
            </span>
          )}
          {httpStatus != null && (
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${
                isHttpOk
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              HTTP {httpStatus}
            </span>
          )}
        </div>
        <span className="text-[11px] font-mono text-gray-400 shrink-0">
          {call.createdAt ? formatDate(call.createdAt) : '—'}
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 border-t border-gray-100 space-y-4 pt-3">
          {(call.callType === 'checksub' ||
            call.callType === 'priority' ||
            call.callType === 'subscribe' ||
            String(call.callType || '').startsWith('orange_bf') ||
            String(call.callType || '').startsWith('asiacell_')) && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-gray-50/70 p-3 rounded-lg border border-gray-100">
              {call.callType === 'priority' && summary.priority != null && (
                <div>
                  <p className="text-[10px] font-bold uppercase text-gray-400">priority</p>
                  <p className="text-xs font-semibold text-gray-800 mt-0.5">
                    #{summary.priority}
                    {summary.pageType ? ` · ${summary.pageType}` : ''}
                  </p>
                </div>
              )}
              {call.callType === 'subscribe' && summary.pack ? (
                <div>
                  <p className="text-[10px] font-bold uppercase text-gray-400">pack</p>
                  <p className="text-xs font-semibold text-gray-800 mt-0.5">
                    {summary.pack}
                  </p>
                </div>
              ) : null}
              <div>
                <p className="text-[10px] font-bold uppercase text-gray-400">currentStatus</p>
                <p className="text-xs font-semibold text-gray-800 mt-0.5">
                  {summary.currentStatus || '—'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase text-gray-400">subscriptionStatus</p>
                <p className="text-xs font-semibold text-gray-800 mt-0.5">
                  {summary.subscriptionStatus || '—'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase text-gray-400">serviceId</p>
                <p className="text-xs font-semibold text-gray-800 mt-0.5">
                  {summary.serviceId || '—'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase text-gray-400">responseCode</p>
                <p className="text-xs font-semibold text-gray-800 mt-0.5">
                  {summary.responseCode != null
                    ? String(summary.responseCode)
                    : httpStatus != null
                      ? String(httpStatus)
                      : '—'}
                </p>
              </div>
            </div>
          )}

          {String(call.callType || '').startsWith('asiacell') && summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-gray-50/70 p-3 rounded-lg border border-gray-100">
              <div>
                <p className="text-[10px] font-bold uppercase text-gray-400">operator</p>
                <p className="text-xs font-semibold text-gray-800 mt-0.5">
                  {summary.status || (summary.success === false ? 'FAILED' : 'SUCCESS')}
                </p>
              </div>
              {summary.pinRequestId ? (
                <div>
                  <p className="text-[10px] font-bold uppercase text-gray-400">pinRequestId</p>
                  <p className="text-xs font-semibold text-gray-800 mt-0.5 break-all">
                    {summary.pinRequestId}
                  </p>
                </div>
              ) : null}
              {summary.trackerRequestId ? (
                <div>
                  <p className="text-[10px] font-bold uppercase text-gray-400">trackerRequestId</p>
                  <p className="text-xs font-semibold text-gray-800 mt-0.5 break-all">
                    {summary.trackerRequestId}
                  </p>
                </div>
              ) : null}
              {summary.message ? (
                <div className="col-span-2">
                  <p className="text-[10px] font-bold uppercase text-gray-400">message</p>
                  <p className="text-xs font-semibold text-gray-800 mt-0.5">{summary.message}</p>
                </div>
              ) : null}
            </div>
          )}

          {summary.responseMessage && (
            <p className="text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-md p-2">
              {summary.responseMessage}
            </p>
          )}

          {call.errorMessage && (
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-rose-50/80 border border-rose-200 text-rose-800 text-xs">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="font-bold">Error: </span>
                <span>{call.errorMessage}</span>
              </div>
            </div>
          )}

          {/* Request Section */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/40 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800">
                  REQ
                </span>
                <span className="text-xs font-bold text-gray-800">Request</span>
              </div>
              {call.msisdn && (
                <span className="text-[11px] font-mono text-gray-600 bg-white border border-gray-200 px-2 py-0.5 rounded">
                  MSISDN: <span className="font-semibold text-gray-900">{call.msisdn}</span>
                </span>
              )}
            </div>

            {call.requestUrl && (
              <div className="mb-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold uppercase text-gray-400">Request URL</span>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex items-center gap-1 text-[10px] text-gray-400 hover:text-gray-700 bg-white border border-gray-200 px-1.5 py-0.5 rounded"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-600">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy URL</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] font-mono text-indigo-800 break-all bg-white rounded-md p-2 border border-indigo-100 select-all">
                  {call.requestUrl}
                </p>
              </div>
            )}

            <JsonBlock
              value={getRequestPayload(call)}
              label="Request Body / Parameters"
              fallbackText={
                call.requestUrl
                  ? 'No body payload or parameters recorded'
                  : 'No request payload recorded'
              }
            />
          </div>

          {/* Response Section */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/40 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    isHttpOk
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  RES
                </span>
                <span className="text-xs font-bold text-gray-800">Response</span>
              </div>
              {httpStatus != null && (
                <span
                  className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${
                    isHttpOk
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  HTTP {httpStatus}
                </span>
              )}
            </div>

            <JsonBlock
              value={call.responseBody}
              label="Response Body"
              fallbackText={
                call.errorMessage
                  ? `No response body received (${call.errorMessage})`
                  : 'No response body recorded'
              }
            />
          </div>
        </div>
      )}
    </div>
  )
}

function categorizeTimelineItem(item, apiCall) {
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

  if (
    callType.includes('asiacell') &&
    (callType.includes('send') || callType.includes('verify'))
  ) {
    return {
      stepIndex: 3,
      stepKey: 'VERIFICATION',
      stepTitle: 'Step 3: OTP / PIN Verification & Billing Auth',
      badge: 'OTP',
      badgeColor: 'text-purple-700 bg-purple-50 border-purple-200',
    }
  }

  // 30m Checksub audit belongs to Step 4 (Outcome / Final verification)
  if (type === 'CHECKSUB_30M' || callType === 'delayed_checksub') {
    return {
      stepIndex: 4,
      stepKey: 'OUTCOME',
      stepTitle: 'Step 4: Activation, Billing & Postback',
      badge: 'COMPLETION',
      badgeColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    }
  }

  // Step 1: Landing & MSISDN Detection / Identification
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

  // Step 2: Funnel Transition / Pack Selection / Priority Check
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
      badgeColor: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    }
  }

  // Step 3: OTP / PIN Verification & Billing Auth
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

  // Step 4: Outcome, Billing Callback & Postback
  return {
    stepIndex: 4,
    stepKey: 'OUTCOME',
    stepTitle: 'Step 4: Subscription Outcome & Postback',
    badge: 'THANKYOU / BILLING',
    badgeColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  }
}

function TimelineItemCard({ item, apiById, visit }) {
  const apiCall = item.kind === 'api' ? apiById.get(item.apiCallId) : null
  const label =
    item.kind === 'api'
      ? apiCall?.statusLabel || item.metadata?.statusLabel
      : item.eventType === 'CHECKSUB_30M'
        ? item.metadata?.status || (item.metadata?.success ? 'ACTIVE' : 'FAILED')
        : item.metadata?.held
          ? 'HELD'
          : item.metadata?.status || item.metadata?.operatorStatus || visit?.visitStatus
  const desc = eventDescription(item.eventType)
  const pack = eventPack(item.metadata)
  const billingBody = parseJsonish(apiCall?.requestBody)
  const skipCopy =
    billingSkipFromPayload(item.metadata) ||
    billingSkipFromPayload(billingBody) ||
    (item.eventType === 'CALLBACK_RECEIVED'
      ? billingSkipFromPayload(
          parseJsonish(
            apiCall?.requestBody,
          ),
        )
      : null)
  const rawInfo = item.kind === 'event' ? item.metadata?.info : ''
  const hideFiringInfo =
    String(rawInfo).includes('firing vendor postback') && skipCopy
  const eventInfo = skipCopy || (hideFiringInfo ? '' : rawInfo)
  const serviceId = eventChip(item.metadata, 'serviceId')
  const subServiceId = eventChip(item.metadata, 'subServiceId')

  return (
    <div className="relative pl-7">
      <div className="absolute left-0 top-0.5 w-6 h-6 rounded-full border bg-white flex items-center justify-center shadow-xs">
        {getEventIcon(item.eventType, label)}
      </div>
      <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-2xs hover:border-gray-300 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase tracking-wide text-gray-800">
              {(item.eventType || '—').replace(/_/g, ' ')}
            </span>
            {label && (
              <span
                className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold border ${statusClass(label)}`}
              >
                {label}
              </span>
            )}
            {pack && (
              <span className="inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold border text-indigo-700 bg-indigo-50 border-indigo-200">
                {pack}
              </span>
            )}
            {serviceId && (
              <span className="inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold border text-slate-700 bg-slate-50 border-slate-200">
                {serviceId}
              </span>
            )}
            {subServiceId && (
              <span className="inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold border text-violet-700 bg-violet-50 border-violet-200">
                {subServiceId}
              </span>
            )}
          </div>
          <span className="text-[11px] font-mono text-gray-400 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {item.createdAt ? formatDate(item.createdAt) : '—'}
          </span>
        </div>
        {desc && <p className="text-xs text-gray-500 mt-1.5">{desc}</p>}
        {item.eventType === 'CHECKSUB_30M' && (
          <div className="mt-2 p-3 rounded-lg bg-gray-50 border border-gray-200 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gray-800">30-Minute Post-Conversion Operator Audit</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${statusClass(item.metadata?.status)}`}>
                {isActiveStatusLabel(item.metadata?.status) ? '✓ ACTIVE (BILLED)' : item.metadata?.status || (item.metadata?.success ? 'ACTIVE' : 'NON-ACTIVE')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-600 font-mono mt-1 pt-1 border-t border-gray-200">
              <div>Phone: <span className="font-semibold text-gray-800">{item.metadata?.phone || visit?.phone || '—'}</span></div>
              <div>Source: <span className="font-semibold text-gray-800">{item.metadata?.source || 'checksub'}</span></div>
            </div>
            {(item.metadata?.url || item.metadata?.method) && (
              <p className="text-[11px] font-mono text-sky-700 break-all">
                {[item.metadata.method, item.metadata.url].filter(Boolean).join(' ')}
                {item.metadata.httpStatus != null ? ` · HTTP ${item.metadata.httpStatus}` : ''}
              </p>
            )}
            <p className="text-[11px] mt-1">
              {item.metadata?.success || isActiveStatusLabel(item.metadata?.status)
                ? <span className="text-emerald-700 font-medium">✓ Subscriber is actively billed and confirmed with operator.</span>
                : <span className="text-amber-800 font-medium">⚠ Operator returned non-active state ({item.metadata?.status || 'unsubscribed'}). Vendor CPA quality audit flagged.</span>}
            </p>
            {item.metadata?.requestBody != null && (
              <JsonBlock label="Request" value={item.metadata.requestBody} />
            )}
            {item.metadata?.responseBody != null && (
              <JsonBlock label="Response" value={item.metadata.responseBody} />
            )}
            {item.metadata?.errorMessage && (
              <p className="text-[11px] text-rose-700">{item.metadata.errorMessage}</p>
            )}
          </div>
        )}
        {(apiCall?.callType === 'checksub' || apiCall?.callType === 'delayed_checksub' || apiCall?.callType === 'priority') &&
          apiCall.summary && (
            <p className="text-xs text-gray-700 mt-1.5 font-medium">
              {apiCall.callType === 'priority' &&
                apiCall.summary.priority != null && (
                  <>priority=#{apiCall.summary.priority} · </>
                )}
              currentStatus={apiCall.summary.currentStatus || '—'}
              {' · '}
              subscriptionStatus={apiCall.summary.subscriptionStatus || '—'}
            </p>
          )}
        {item.kind === 'event' && eventInfo && (
          <p
            className={`text-xs mt-1 ${
              skipCopy ? 'text-amber-800 font-medium' : 'text-gray-600'
            }`}
          >
            {eventInfo}
          </p>
        )}
        {skipCopy && item.kind === 'api' && (
          <p className="text-xs text-amber-800 font-medium mt-1.5 bg-amber-50 border border-amber-100 rounded-md px-2 py-1.5">
            {skipCopy}
          </p>
        )}
        {item.kind === 'event' &&
          item.metadata?.vendorFired === false &&
          (item.metadata.allowedStatuses || item.metadata.receivedStatus) && (
            <p className="text-[11px] font-mono text-amber-900 bg-amber-50 border border-amber-100 rounded-md px-2 py-1.5 mt-1.5">
              allowed: {item.metadata.allowedStatuses || '—'}
              {' · '}
              received: {item.metadata.receivedStatus || item.metadata.status || '—'}
            </p>
          )}
        {item.kind === 'event' && item.eventType !== 'CHECKSUB_30M' && item.metadata?.url && (
          <p className="text-[11px] font-mono text-sky-700 mt-1 break-all">
            {item.metadata.url}
            {item.metadata.httpStatus != null
              ? ` · HTTP ${item.metadata.httpStatus}`
              : ''}
          </p>
        )}
        {item.kind === 'event' && item.eventType !== 'CHECKSUB_30M' && item.metadata?.responseBody != null && (
          <JsonBlock label="Response" value={item.metadata.responseBody} />
        )}
        {item.kind === 'api' && apiCall?.requestUrl && (
          <p className="text-[11px] font-mono text-sky-700 mt-1 break-all">
            {apiCall.requestUrl}
            {apiCall.responseStatus != null
              ? ` · HTTP ${apiCall.responseStatus}`
              : ''}
          </p>
        )}
        {item.kind === 'api' && getRequestPayload(apiCall) != null && (
          <JsonBlock
            label="Request"
            value={
              skipCopy && billingBody
                ? {
                    ...billingBody,
                    reason: skipCopy,
                    matchPath:
                      billingBody.matchPath ||
                      (String(billingBody.reason || '').includes('click_id') ||
                      String(billingBody.reason || '').includes('msisdn')
                        ? billingBody.reason
                        : undefined),
                  }
                : getRequestPayload(apiCall)
            }
          />
        )}
        {item.kind === 'api' && apiCall?.responseBody != null && (
          <JsonBlock label="Response" value={apiCall.responseBody} />
        )}
        {item.kind === 'api' && apiCall?.errorMessage && (
          <p className="mt-2 text-xs text-rose-700 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">
            {apiCall.errorMessage}
          </p>
        )}
        {item.kind === 'event' &&
          (item.metadata?.inboundUrl || item.metadata?.partnerUrl) && (
            <div className="mt-1 space-y-1">
              {item.metadata.inboundUrl && (
                <p className="text-[11px] font-mono text-sky-700 break-all">
                  in: {item.metadata.inboundUrl}
                </p>
              )}
              {item.metadata.partnerUrl && (
                <p className="text-[11px] font-mono text-indigo-700 break-all">
                  partner: {item.metadata.partnerUrl}
                </p>
              )}
            </div>
          )}
      </div>
    </div>
  )
}

function SessionDetailPage() {
  const { visitId } = useParams()
  const navigate = useNavigate()
  const {
    data: detail = null,
    isLoading: loading,
    error: queryError,
    refetch: load,
  } = useVisitDetailQuery(visitId)
  const error = queryError?.message || null
  const [viewMode, setViewMode] = useState('flow') // 'flow' | 'timeline'

  const visit = detail?.visit
  const apiById = useMemo(() => {
    const map = new Map()
    for (const c of detail?.apiCalls || []) map.set(c.id, c)
    return map
  }, [detail?.apiCalls])

  const flowSteps = useMemo(() => {
    const rawTimeline = detail?.timeline || []
    const groups = [
      {
        stepIndex: 1,
        stepKey: 'LANDING',
        stepTitle: 'Step 1: Landing & Identity Check',
        badge: 'HOME',
        badgeColor: 'text-sky-700 bg-sky-50 border-sky-200',
        description:
          'Visitor arrival, Header Enrichment (HE), MSISDN resolution, or subscriber status check.',
        items: [],
      },
      {
        stepIndex: 2,
        stepKey: 'PLAN_SELECTION',
        stepTitle: 'Step 2: User Action & Funnel Transition',
        badge: 'CONFIRM / STEP 2',
        badgeColor: 'text-indigo-700 bg-indigo-50 border-indigo-200',
        description:
          'User clicked subscribe/continue, pack selected, or Priority Chain routed.',
        items: [],
      },
      {
        stepIndex: 3,
        stepKey: 'VERIFICATION',
        stepTitle: 'Step 3: OTP / PIN Verification & Billing Auth',
        badge: 'OTP',
        badgeColor: 'text-purple-700 bg-purple-50 border-purple-200',
        description:
          'OTP generation, SMS delivery, PIN submission, and partner verification.',
        items: [],
      },
      {
        stepIndex: 4,
        stepKey: 'OUTCOME',
        stepTitle: 'Step 4: Activation, Billing & Postback',
        badge: 'COMPLETION',
        badgeColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        description:
          'Subscription status confirmed, carrier billing callback, and vendor CPA postback.',
        items: [],
      },
    ]

    for (const item of rawTimeline) {
      const apiCall = item.kind === 'api' ? apiById.get(item.apiCallId) : null
      const { stepIndex } = categorizeTimelineItem(item, apiCall)
      const group = groups[stepIndex - 1]
      if (group) group.items.push(item)
    }

    return groups.filter((g) => g.items.length > 0)
  }, [detail?.timeline, apiById])

  return (
    <AppShell
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            if (window.history.length > 1) {
              navigate(-1)
            } else {
              navigate('/analytics')
            }
          }}
          className="flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to logs
        </Button>
      }
    >
      <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
            Session detail
          </p>
          <h1 className="text-xl font-bold text-gray-900 mt-1">
            {visit?.clickId ? (
              <span className="font-mono">{visit.clickId}</span>
            ) : (
              <>Visit #{visitId}</>
            )}
            {visit?.campaignName ? (
              <span className="text-gray-400 font-medium"> · {visit.campaignName}</span>
            ) : null}
          </h1>
          {visit?.clickId ? (
            <p className="text-xs text-gray-400 mt-1 font-mono">Visit #{visitId}</p>
          ) : null}
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <Activity className="w-8 h-8 text-indigo-500 animate-spin" />
            <p className="text-xs font-semibold text-gray-500">Loading session…</p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-2 text-sm text-rose-800">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-semibold">{error}</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={load}>
                Retry
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="rounded-xl border border-gray-200 bg-white p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> Subscriber
                </span>
                <p className="font-mono font-semibold text-gray-800 mt-1">
                  {visit?.phone || visit?.phoneMasked || 'Anonymous'}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5" /> Geo &amp; Carrier
                </span>
                <p className="font-semibold text-gray-800 mt-1">
                  {visit?.country || '—'} / {visit?.operator || '—'}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  Traffic origin
                </span>
                <p className="font-semibold text-gray-800 mt-1 truncate">
                  {visit?.vidRaw ? `Vendor: ${visit.vidRaw}` : 'Direct'}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  Status
                </span>
                <p className="mt-1">
                  <span
                    className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold border ${statusClass(visit?.visitStatus)}`}
                  >
                    {visit?.visitStatus || '—'}
                  </span>
                </p>
              </div>
              {visit?.checksubStatus && (
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    30m CheckSub
                  </span>
                  <p className="mt-1">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold border ${statusClass(visit.checksubStatus)}`}
                    >
                      {visit.checksubStatus === 'ACTIVE' ? '✓ ACTIVE' : visit.checksubStatus}
                    </span>
                  </p>
                </div>
              )}
              {visit?.ipAddress && (
                <div className="col-span-2">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                    <Terminal className="w-3.5 h-3.5" /> Network IP
                  </span>
                  <p className="font-mono text-gray-700 mt-1">{visit.ipAddress}</p>
                </div>
              )}
              {visit?.clickId && (
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Click ID
                  </span>
                  <p className="font-mono text-indigo-600 mt-1 break-all">{visit.clickId}</p>
                </div>
              )}
              {visit?.rcid && (
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    RCID
                  </span>
                  <p className="font-mono text-gray-700 mt-1 break-all">{visit.rcid}</p>
                </div>
              )}
              {visit?.campid && (
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Campid
                  </span>
                  <p className="font-mono text-gray-700 mt-1 break-all">{visit.campid}</p>
                </div>
              )}
              {visit?.trackingCampid && (
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Tracking ID
                  </span>
                  <p className="font-mono text-gray-700 mt-1 break-all">{visit.trackingCampid}</p>
                </div>
              )}
              {visit?.userAgent && (
                <div className="col-span-2 md:col-span-4">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    User Agent
                  </span>
                  <p className="text-gray-600 mt-1 break-all">{visit.userAgent}</p>
                </div>
              )}
            </div>

            {(detail?.pagePath || []).length > 0 ? (
              <section className="rounded-xl border border-gray-200 bg-white p-4">
                <h2 className="text-sm font-bold text-gray-900 mb-3">Funnel pages</h2>
                <div className="flex flex-wrap items-center gap-2">
                  {detail.pagePath.map((page, idx) => (
                    <div key={`${page}-${idx}`} className="flex items-center gap-2">
                      <span className="inline-flex px-2.5 py-1 rounded-lg text-xs font-bold border border-indigo-100 bg-indigo-50 text-indigo-700">
                        {page}
                      </span>
                      {idx < detail.pagePath.length - 1 ? (
                        <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="space-y-3">
              <h2 className="text-sm font-bold text-gray-900">API calls</h2>
              {(detail?.apiCalls || []).length === 0 ? (
                <p className="text-xs text-gray-400 italic">No partner API calls logged for this visit.</p>
              ) : (
                <div className="space-y-3">
                  {detail.apiCalls.map((call, idx) => (
                    <ApiCallCard
                      key={call.id}
                      call={call}
                      defaultOpen={
                        call.callType === 'checksub' ||
                        call.callType === 'priority' ||
                        call.callType === 'vendor_postback' ||
                        call.callType === 'billing_callback' ||
                        String(call.callType || '').startsWith('asiacell_') ||
                        idx === 0
                      }
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-gray-900">Session flow &amp; execution logs</h2>
                  <p className="text-xs text-gray-500">
                    {viewMode === 'flow'
                      ? 'Events and partner API calls grouped by sequential flow step.'
                      : 'Flat chronological timeline of all session events and calls.'}
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-gray-200 p-0.5 bg-gray-100 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setViewMode('flow')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
                      viewMode === 'flow'
                        ? 'bg-white text-indigo-700 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Flow Steps View
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('timeline')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
                      viewMode === 'timeline'
                        ? 'bg-white text-indigo-700 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <ListFilter className="w-3.5 h-3.5" />
                    Timeline View
                  </button>
                </div>
              </div>

              {viewMode === 'flow' ? (
                <div className="space-y-6">
                  {flowSteps.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">No flow events recorded.</p>
                  ) : (
                    flowSteps.map((step) => (
                      <div
                        key={step.stepKey}
                        className="rounded-2xl border border-gray-200 bg-gray-50/50 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200/80 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                              {step.stepIndex}
                            </span>
                            <div>
                              <h3 className="text-xs font-bold text-gray-900 flex items-center gap-2">
                                {step.stepTitle}
                                <span
                                  className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold border ${step.badgeColor}`}
                                >
                                  {step.badge}
                                </span>
                              </h3>
                              <p className="text-[11px] text-gray-500">{step.description}</p>
                            </div>
                          </div>
                          <span className="text-[11px] font-medium text-gray-500 bg-white px-2 py-0.5 rounded-md border border-gray-200">
                            {step.items.length} {step.items.length === 1 ? 'event' : 'events'}
                          </span>
                        </div>

                        <div className="space-y-3 pt-1">
                          {step.items.map((item) => (
                            <TimelineItemCard
                              key={`${item.id}-${item.eventType}`}
                              item={item}
                              apiById={apiById}
                              visit={visit}
                            />
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="relative pl-8 py-2">
                  <div className="absolute left-4 top-4 bottom-4 w-px bg-gray-200" />
                  <div className="space-y-4">
                    {(detail?.timeline || []).map((item) => (
                      <TimelineItemCard
                        key={`${item.id}-${item.eventType}`}
                        item={item}
                        apiById={apiById}
                        visit={visit}
                      />
                    ))}
                  </div>
                </div>
              )}
            </section>

            <div className="pt-2">
              <Link
                to="/analytics"
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                ← Back to Campaign Logs
              </Link>
            </div>
          </>
        )}
      </div>
    </AppShell>
  )
}

export default memo(SessionDetailPage)
