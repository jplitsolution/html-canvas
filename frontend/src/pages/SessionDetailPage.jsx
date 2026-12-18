import { memo, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Globe,
  Layers,
  ListFilter,
  Terminal,
  User,
} from 'lucide-react'
import AppShell from '../components/ui/AppShell'
import Button from '../components/ui/Button'
import { useVisitDetailQuery } from '../hooks/queries/useAnalyticsQueries'
import { categorizeTimelineItem, statusClass } from './sessionDetail/sessionEventHelpers'
import { ApiCallCard } from './sessionDetail/ApiCallCard'
import { TimelineItemCard } from './sessionDetail/TimelineItemCard'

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
  const [viewMode, setViewMode] = useState('flow')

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
        badgeColor: 'text-blue-700 bg-blue-50 border-blue-200',
        description: 'User clicked subscribe/continue, pack selected, or Priority Chain routed.',
        items: [],
      },
      {
        stepIndex: 3,
        stepKey: 'VERIFICATION',
        stepTitle: 'Step 3: OTP / PIN Verification & Billing Auth',
        badge: 'OTP',
        badgeColor: 'text-purple-700 bg-purple-50 border-purple-200',
        description: 'OTP generation, SMS delivery, PIN submission, and partner verification.',
        items: [],
      },
      {
        stepIndex: 4,
        stepKey: 'OUTCOME',
        stepTitle: 'Step 4: Activation, Billing & Postback',
        badge: 'COMPLETION',
        badgeColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        description: 'Subscription status confirmed, carrier billing callback, and vendor CPA postback.',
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
            if (window.history.length > 1) navigate(-1)
            else navigate('/analytics')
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
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Session detail</p>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            {visit?.clickId ? <span className="font-mono">{visit.clickId}</span> : <>Visit #{visitId}</>}
            {visit?.campaignName ? (
              <span className="text-slate-400 font-medium"> · {visit.campaignName}</span>
            ) : null}
          </h1>
          {visit?.clickId ? (
            <p className="text-xs text-slate-400 mt-1 font-mono">Visit #{visitId}</p>
          ) : null}
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <Activity className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-xs font-semibold text-slate-500">Loading session…</p>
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
            <div className="rounded-xl border border-slate-200 bg-white p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> Subscriber
                </span>
                <p className="font-mono font-semibold text-slate-800 mt-1">
                  {visit?.phone || visit?.phoneMasked || 'Anonymous'}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5" /> Geo &amp; Carrier
                </span>
                <p className="font-semibold text-slate-800 mt-1">
                  {visit?.country || '—'} / {visit?.operator || '—'}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Traffic origin
                </span>
                <p className="font-semibold text-slate-800 mt-1 truncate">
                  {visit?.vidRaw ? `Vendor: ${visit.vidRaw}` : 'Direct'}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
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
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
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
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    <Terminal className="w-3.5 h-3.5" /> Network IP
                  </span>
                  <p className="font-mono text-slate-700 mt-1">{visit.ipAddress}</p>
                </div>
              )}
              {visit?.clickId && (
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Click ID
                  </span>
                  <p className="font-mono text-blue-600 mt-1 break-all">{visit.clickId}</p>
                </div>
              )}
              {visit?.rcid && (
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">RCID</span>
                  <p className="font-mono text-slate-700 mt-1 break-all">{visit.rcid}</p>
                </div>
              )}
              {visit?.campid && (
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Campid</span>
                  <p className="font-mono text-slate-700 mt-1 break-all">{visit.campid}</p>
                </div>
              )}
              {visit?.trackingCampid && (
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Tracking ID
                  </span>
                  <p className="font-mono text-slate-700 mt-1 break-all">{visit.trackingCampid}</p>
                </div>
              )}
              {visit?.userAgent && (
                <div className="col-span-2 md:col-span-4">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    User Agent
                  </span>
                  <p className="text-slate-600 mt-1 break-all">{visit.userAgent}</p>
                </div>
              )}
            </div>

            {(detail?.pagePath || []).length > 0 ? (
              <section className="rounded-xl border border-slate-200 bg-white p-4">
                <h2 className="text-sm font-bold text-slate-900 mb-3">Funnel pages</h2>
                <div className="flex flex-wrap items-center gap-2">
                  {detail.pagePath.map((page, idx) => (
                    <div key={`${page}-${idx}`} className="flex items-center gap-2">
                      <span className="inline-flex px-2.5 py-1 rounded-lg text-xs font-bold border border-blue-100 bg-blue-50 text-blue-700">
                        {page}
                      </span>
                      {idx < detail.pagePath.length - 1 ? (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900">API calls</h2>
              {(detail?.apiCalls || []).length === 0 ? (
                <p className="text-xs text-slate-400 italic">No partner API calls logged for this visit.</p>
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
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Session flow &amp; execution logs</h2>
                  <p className="text-xs text-slate-500">
                    {viewMode === 'flow'
                      ? 'Events and partner API calls grouped by sequential flow step.'
                      : 'Flat chronological timeline of all session events and calls.'}
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setViewMode('flow')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                      viewMode === 'flow'
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Flow Steps View
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('timeline')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                      viewMode === 'timeline'
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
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
                    <p className="text-xs text-slate-400 italic">No flow events recorded.</p>
                  ) : (
                    flowSteps.map((step) => (
                      <div
                        key={step.stepKey}
                        className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                              {step.stepIndex}
                            </span>
                            <div>
                              <h3 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                                {step.stepTitle}
                                <span
                                  className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold border ${step.badgeColor}`}
                                >
                                  {step.badge}
                                </span>
                              </h3>
                              <p className="text-[11px] text-slate-500">{step.description}</p>
                            </div>
                          </div>
                          <span className="text-[11px] font-medium text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200">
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
                  <div className="absolute left-4 top-4 bottom-4 w-px bg-slate-200" />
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
              <Link to="/analytics" className="text-xs font-semibold text-blue-600 hover:underline">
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
