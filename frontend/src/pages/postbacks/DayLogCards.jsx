import { Link } from 'react-router-dom'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { formatDate } from '../../utils/date'
import { PostbackStatusFlag } from './PostbackPrimitives'

export function NumberCard({ row, expanded, onToggle }) {
  const fireFail = row.vendorFireStatus === 'failed'
  return (
    <div className="border-b border-slate-100 last:border-0">
      <button
        type="button"
        onClick={onToggle}
        className="w-full text-left px-5 py-3.5 hover:bg-blue-50/35 flex flex-wrap items-start gap-3 cursor-pointer"
      >
        {expanded ? (
          <ChevronDown className="w-4 h-4 text-slate-400 mt-1 shrink-0" />
        ) : (
          <ChevronRight className="w-4 h-4 text-slate-400 mt-1 shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold text-slate-900">
              {row.msisdn || '(no MSISDN)'}
            </span>
            <PostbackStatusFlag
              label="Number"
              yes={Boolean(row.msisdnReceived ?? row.msisdn)}
              extra={row.msisdn || 'no MSISDN on callback'}
            />
            {row.outcome === 'he_fail_cg' ? (
              <PostbackStatusFlag label="CG redirect" yes fail extra={row.cgUrl || 'fail URL'} />
            ) : row.outcome === 'callback_unmatched' ? (
              <PostbackStatusFlag label="Unmatched" fail extra={row.unmatchedReason || 'not in system'} />
            ) : (
              <>
                <PostbackStatusFlag label="Queued" yes={row.queued} extra={row.status || ''} />
                <PostbackStatusFlag label="Received" yes={row.billingReceived} extra="billing /callback" />
                <PostbackStatusFlag
                  label="Fired"
                  yes={row.vendorFired && !fireFail}
                  fail={fireFail}
                  extra={row.vendorFireStatus}
                />
              </>
            )}
          </div>
          <p className="mt-1.5 text-xs text-slate-600">{row.outcomeLabel}</p>
        </div>
        <div className="text-[11px] text-slate-400 whitespace-nowrap">
          {row.outcome === 'he_fail_cg'
            ? row.visitId
              ? `visit #${row.visitId}`
              : 'HE fail'
            : row.vendorName || '—'}
        </div>
      </button>
      {expanded ? (
        <div className="px-5 pb-4 pl-12 space-y-3">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-400">Status row</dt>
              <dd className="font-mono text-xs">
                {row.postbackId ? `#${row.postbackId}` : 'none'} · {row.status || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-400">Queued at</dt>
              <dd>{formatDate(row.queuedAt)}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-400">Callback received</dt>
              <dd>
                {row.billingReceived
                  ? `${formatDate(row.billingReceivedAt)}${row.billingHttp != null ? ` · HTTP ${row.billingHttp}` : ''}`
                  : 'Not received'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-400">Vendor fire</dt>
              <dd>
                {row.vendorFired
                  ? `${row.vendorFireStatus} · ${formatDate(row.vendorFiredAt)}${row.vendorHttp != null ? ` · HTTP ${row.vendorHttp}` : ''}`
                  : 'Not fired'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-400">click_id / rcid</dt>
              <dd className="font-mono text-xs break-all">
                {row.clickId || '—'} / {row.rcid || '—'}
              </dd>
            </div>
            {row.cgUrl || row.redirectedToCg ? (
              <div className="sm:col-span-2">
                <dt className="text-[11px] uppercase tracking-wide text-slate-400">CG / fail URL</dt>
                <dd className="font-mono text-xs break-all">{row.cgUrl || '—'}</dd>
              </div>
            ) : null}
            {row.heError ? (
              <div className="sm:col-span-2">
                <dt className="text-[11px] uppercase tracking-wide text-slate-400">HE error</dt>
                <dd className="text-xs text-rose-600 whitespace-pre-wrap">{row.heError}</dd>
              </div>
            ) : null}
            {row.unmatchedReason ? (
              <div className="sm:col-span-2">
                <dt className="text-[11px] uppercase tracking-wide text-slate-400">Unmatched reason</dt>
                <dd className="text-xs text-rose-600">{row.unmatchedReason}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-400">Visit</dt>
              <dd>
                {row.visitId ? (
                  <Link to={`/analytics/visits/${row.visitId}`} className="text-blue-600 hover:underline">
                    #{row.visitId}
                  </Link>
                ) : (
                  '—'
                )}
                {row.postbackId ? (
                  <>
                    {' · '}
                    <Link to={`/postbacks/${row.postbackId}`} className="text-blue-600 hover:underline">
                      postback #{row.postbackId}
                    </Link>
                  </>
                ) : null}
              </dd>
            </div>
          </dl>
          {row.vendorUrl ? (
            <p className="text-[11px] font-mono text-slate-600 break-all">URL: {row.vendorUrl}</p>
          ) : null}
          {row.vendorError ? (
            <p className="text-xs text-rose-600 whitespace-pre-wrap">{row.vendorError}</p>
          ) : null}
          {row.timeline?.length ? (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1.5">
                Timeline (logs)
              </p>
              <ul className="space-y-1">
                {row.timeline.map((ev, idx) => (
                  <li
                    key={`${ev.type}-${idx}-${ev.at}`}
                    className="text-xs border border-slate-100 rounded-lg px-3 py-1.5 flex flex-wrap gap-x-3 gap-y-0.5"
                  >
                    <span className="text-slate-400 whitespace-nowrap">{formatDate(ev.at)}</span>
                    <span className="font-mono font-medium text-blue-700">{ev.type}</span>
                    <span className={ev.ok === false ? 'text-rose-600' : 'text-slate-600'}>{ev.detail}</span>
                    {ev.url ? <span className="font-mono text-slate-400 break-all w-full"> {ev.url}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs text-slate-400">No api_call_logs / visit_events on this date.</p>
          )}
        </div>
      ) : null}
    </div>
  )
}

export function HitRow({ hit }) {
  const fail = !hit.ok || hit.unmatched
  return (
    <div className="px-5 py-3 border-b border-slate-100 last:border-0 flex flex-wrap items-start gap-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-slate-500 whitespace-nowrap">{formatDate(hit.at)}</span>
          <span className="font-mono text-sm font-semibold text-slate-900">
            {hit.callType === 'vendor_postback' ? 'Vendor fire' : 'Billing callback'}
          </span>
          <PostbackStatusFlag
            label={hit.statusLabel || (fail ? 'FAIL' : 'OK')}
            yes={hit.ok && !hit.unmatched}
            fail={fail}
          />
          <PostbackStatusFlag
            label="Number"
            yes={Boolean(hit.msisdnReceived)}
            extra={hit.msisdn || 'no MSISDN'}
          />
        </div>
        <p className="mt-1.5 text-xs text-slate-600">
          {hit.msisdn ? (
            <span className="font-mono font-medium text-slate-800">{hit.msisdn}</span>
          ) : (
            <span className="text-amber-700">Number not received</span>
          )}
          {hit.clickId ? <span className="font-mono text-slate-500"> · click {hit.clickId}</span> : null}
          {hit.visitId ? (
            <>
              {' · '}
              <Link to={`/analytics/visits/${hit.visitId}`} className="text-blue-600 hover:underline">
                visit #{hit.visitId}
              </Link>
            </>
          ) : null}
          {hit.http != null ? <span className="text-slate-400"> · HTTP {hit.http}</span> : null}
        </p>
        {hit.reason ? <p className="mt-1 text-xs text-rose-600">{hit.reason}</p> : null}
        {hit.url ? <p className="mt-1 font-mono text-[11px] text-slate-400 break-all">{hit.url}</p> : null}
      </div>
    </div>
  )
}

export function StatsTable({ rows, groupBy, totals, onDrill }) {
  const showDate = groupBy === 'date'
  const showCampaign = groupBy === 'campaign' || groupBy === 'campaign_vendor'
  const showVendor = groupBy === 'vendor' || groupBy === 'campaign_vendor'
  const cols = [
    showDate ? { key: 'date', label: 'Date' } : null,
    showCampaign ? { key: 'campaign', label: 'Campaign' } : null,
    showVendor ? { key: 'vendor', label: 'Vendor' } : null,
    { key: 'visits', label: 'Visits' },
    { key: 'heFailCg', label: 'HE→CG' },
    { key: 'postbacksQueued', label: 'Queued' },
    { key: 'billingReceived', label: 'Billing' },
    { key: 'vendorSent', label: 'Sent' },
    { key: 'vendorFailed', label: 'Failed' },
    { key: 'unmatchedCallbacks', label: 'Unmatched' },
  ].filter(Boolean)

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
      <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-800">Breakdown</h3>
        <p className="text-[11px] text-slate-400">Click a row to open matching hits / numbers</p>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-[11px] uppercase tracking-wide text-slate-400 bg-slate-50/80">
              {cols.map((col) => (
                <th key={col.key} className="text-left font-semibold px-4 py-2 whitespace-nowrap">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(rows || []).map((row) => (
              <tr
                key={row.key}
                className="border-t border-slate-100 hover:bg-blue-50/35 cursor-pointer"
                onClick={() => onDrill(row)}
              >
                {showDate ? (
                  <td className="px-4 py-2 font-medium text-slate-800 whitespace-nowrap">{row.statDate}</td>
                ) : null}
                {showCampaign ? <td className="px-4 py-2 text-slate-700">{row.campaignName || '—'}</td> : null}
                {showVendor ? (
                  <td className="px-4 py-2 text-slate-700">
                    {row.vendorName || '—'}
                    {row.vendorCode ? (
                      <span className="text-slate-400 font-mono text-[11px]"> · {row.vendorCode}</span>
                    ) : null}
                  </td>
                ) : null}
                <td className="px-4 py-2 tabular-nums">{row.visits || 0}</td>
                <td className="px-4 py-2 tabular-nums">{row.heFailCg || 0}</td>
                <td className="px-4 py-2 tabular-nums">{row.postbacksQueued || 0}</td>
                <td className="px-4 py-2 tabular-nums">{row.billingReceived || 0}</td>
                <td className="px-4 py-2 tabular-nums text-emerald-700">{row.vendorSent || 0}</td>
                <td className="px-4 py-2 tabular-nums text-rose-700">{row.vendorFailed || 0}</td>
                <td className="px-4 py-2 tabular-nums">{row.unmatchedCallbacks || 0}</td>
              </tr>
            ))}
            {totals && rows?.length ? (
              <tr className="border-t border-slate-200 bg-slate-50/80 font-semibold">
                <td className="px-4 py-2" colSpan={Math.max(1, cols.length - 7)}>
                  Total
                </td>
                <td className="px-4 py-2 tabular-nums">{totals.visits || 0}</td>
                <td className="px-4 py-2 tabular-nums">{totals.heFailCg || 0}</td>
                <td className="px-4 py-2 tabular-nums">{totals.postbacksQueued || 0}</td>
                <td className="px-4 py-2 tabular-nums">{totals.billingReceived || 0}</td>
                <td className="px-4 py-2 tabular-nums">{totals.vendorSent || 0}</td>
                <td className="px-4 py-2 tabular-nums">{totals.vendorFailed || 0}</td>
                <td className="px-4 py-2 tabular-nums">{totals.unmatchedCallbacks || 0}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {!rows?.length ? (
        <p className="px-5 py-6 text-sm text-slate-500 text-center">
          No rolled-up stats for this range yet. Totals appear after traffic, or on the next refresh.
        </p>
      ) : null}
    </div>
  )
}
