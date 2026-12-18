import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  FolderKanban,
  Globe,
  Store,
  TrendingUp,
} from 'lucide-react'
import { getOperatorStatusBadgeClass, operatorBarColor } from './dashboardConstants'
import { CardVectorAccent } from '../../components/ui/WorkspaceBackdrop'

export function DashboardKpiSection({
  loading,
  totalVisits,
  totalConversions,
  conversionRate,
  filteredMarketsCount,
  activeCampaignsCount,
  filteredCampaignsCount,
  vendorsCount,
  callbacksReceived,
  operatorStatusBreakdown,
  postbackStats,
  totalPostbacks,
  buildAnalyticsUrl,
  buildPostbacksUrl,
}) {
  const analyticsHref = buildAnalyticsUrl()
  const kpiCards = [
    {
      label: 'Visits',
      to: '/postbacks/day-logs',
      value: totalVisits.toLocaleString(),
      hint: 'Today live · older days from dump',
      icon: BarChart3,
      tone: 'blue',
      topBar: 'from-blue-600 to-sky-400',
      iconBg: 'bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/15',
      hoverBorder: 'hover:border-blue-400/50',
      arrowClass: 'text-accent',
    },
    {
      label: 'Conversions',
      to: analyticsHref,
      value: totalConversions.toLocaleString(),
      hint: 'Per-flow total (CG callback, OTP payout, subscribe)',
      icon: CheckCircle2,
      tone: 'emerald',
      topBar: 'from-emerald-500 to-teal-400',
      iconBg: 'bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/15',
      hoverBorder: 'hover:border-emerald-400/50',
      arrowClass: 'text-emerald-500',
    },
    {
      label: 'Conv. Rate',
      to: analyticsHref,
      value: conversionRate,
      hint: 'Success ÷ visits',
      icon: TrendingUp,
      tone: 'purple',
      topBar: 'from-violet-600 to-purple-400',
      iconBg: 'bg-purple-500/10 text-purple-600 ring-1 ring-purple-500/15',
      hoverBorder: 'hover:border-purple-400/50',
      arrowClass: 'text-purple-500',
    },
    {
      label: 'Active Markets',
      to: '/markets',
      value: filteredMarketsCount,
      hint: 'Countries / Operators',
      icon: Globe,
      tone: 'amber',
      topBar: 'from-amber-500 to-orange-400',
      iconBg: 'bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/15',
      hoverBorder: 'hover:border-amber-400/50',
      arrowClass: 'text-amber-500',
    },
    {
      label: 'Campaigns',
      to: '/markets',
      value: `${activeCampaignsCount} / ${filteredCampaignsCount}`,
      hint: 'Active / Total',
      icon: FolderKanban,
      tone: 'sky',
      topBar: 'from-sky-500 to-cyan-400',
      iconBg: 'bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/15',
      hoverBorder: 'hover:border-sky-400/50',
      arrowClass: 'text-sky-500',
    },
    {
      label: 'Vendors',
      to: '/vendors',
      value: `${vendorsCount} Vendors`,
      hint: 'Partners (postbacks below)',
      icon: Store,
      tone: 'blue',
      topBar: 'from-blue-600 to-cyan-500',
      iconBg: 'bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/15',
      hoverBorder: 'hover:border-blue-400/50',
      arrowClass: 'text-blue-500',
    },
  ]

  const queueCards = [
    { label: 'Created', value: postbackStats?.postbacksCreated ?? totalPostbacks, hint: 'All queue rows', status: 'all' },
    { label: 'Pending', value: postbackStats?.pending ?? 0, hint: 'Waiting on operator', status: 'pending' },
    { label: 'Matched', value: postbackStats?.received ?? 0, hint: 'Callback matched, not fired', status: 'received' },
    { label: 'Sent to vendor', value: postbackStats?.sent ?? 0, hint: 'CPA URL fired', status: 'sent' },
    { label: 'Failed', value: postbackStats?.failed ?? 0, hint: 'Vendor fire error', status: 'failed' },
    { label: 'Skipped', value: postbackStats?.skipped ?? 0, hint: 'Not fired', status: 'skipped' },
  ]

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((card) => {
          const CardIcon = card.icon
          return (
            <Link
              key={card.label}
              to={card.to}
              className={`group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-xs p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${card.hoverBorder}`}
            >
              <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${card.topBar} opacity-85`} />
              <CardVectorAccent tone={card.tone} />
              <div className="relative flex items-center justify-between">
                <span className="text-[11px] font-semibold text-fg-muted uppercase tracking-wider">
                  {card.label}
                </span>
                <div className={`p-2 rounded-xl ${card.iconBg} group-hover:scale-110 transition-transform`}>
                  <CardIcon className="w-4 h-4" />
                </div>
              </div>
              <div className="relative mt-3">
                <p className="text-2xl font-black text-fg tracking-tight">
                  {loading ? '...' : card.value}
                </p>
                <p className="text-[11px] text-fg-muted mt-1 flex items-center justify-between">
                  <span>{card.hint}</span>
                  <ArrowUpRight
                    className={`w-3.5 h-3.5 ${card.arrowClass} opacity-0 group-hover:opacity-100 transition-opacity`}
                  />
                </p>
              </div>
            </Link>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="group relative bg-white/95 backdrop-blur-xs rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <CardVectorAccent tone="emerald" />
          <div className="p-5 border-b border-border/80 bg-gradient-to-r from-slate-50/75 via-white to-white flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-4 bg-emerald-500 rounded-full" />
                <h2 className="text-sm font-bold text-fg">Operator HTTP callbacks</h2>
              </div>
              <p className="text-[11px] text-fg-muted mt-1">
                Telco webhook hits in this date range — not visit-log CALLBACK_RECEIVED rows
              </p>
            </div>
            <Link
              to={buildPostbacksUrl()}
              className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 shrink-0"
            >
              Open postbacks <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="p-5">
            <p className="text-2xl font-black text-fg tracking-tight">
              {loading ? '...' : callbacksReceived.toLocaleString()}
            </p>
            <p className="text-[11px] text-fg-muted mt-1 mb-4">
              Mix of operator statuses (active, grace, parking, …)
            </p>
            {loading ? (
              <p className="text-xs text-fg-muted animate-pulse">Loading callback mix…</p>
            ) : operatorStatusBreakdown.length === 0 ? (
              <p className="text-xs text-fg-muted">No operator callbacks in this window.</p>
            ) : (
              <div className="space-y-2.5">
                {operatorStatusBreakdown.map((row) => {
                  const pct =
                    callbacksReceived > 0 ? ((Number(row.count) / callbacksReceived) * 100).toFixed(1) : 0
                  const barColor = operatorBarColor(row.status)
                  return (
                    <Link
                      key={row.status}
                      to={buildPostbacksUrl({ operatorStatus: row.status })}
                      className="block group"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold gap-2">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] uppercase tracking-wide ${getOperatorStatusBadgeClass(row.status)}`}
                        >
                          {row.status}
                        </span>
                        <span className="font-mono text-fg-muted group-hover:text-accent">
                          {Number(row.count).toLocaleString()} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-bg-muted h-1.5 rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, Math.max(4, pct))}%`,
                            backgroundColor: barColor,
                          }}
                        />
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="group relative bg-white/95 backdrop-blur-xs rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <CardVectorAccent tone="blue" />
          <div className="p-5 border-b border-border/80 bg-gradient-to-r from-slate-50/75 via-white to-white flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-4 bg-blue-600 rounded-full" />
                <h2 className="text-sm font-bold text-fg">Vendor fire queue</h2>
              </div>
              <p className="text-[11px] text-fg-muted mt-1">
                Each conversion row has one status. Created is the total; the rest do not add up with HTTP callbacks.
              </p>
            </div>
            <Link
              to={buildPostbacksUrl()}
              className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 shrink-0"
            >
              View queue <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {queueCards.map((card) => (
              <Link
                key={card.label}
                to={card.status === 'all' ? buildPostbacksUrl() : buildPostbacksUrl({ status: card.status })}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 hover:bg-white hover:border-accent/45 hover:shadow-xs transition-all"
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
                  {card.label}
                </p>
                <p className="text-xl font-black text-fg mt-1 tabular-nums">
                  {loading ? '…' : Number(card.value || 0).toLocaleString()}
                </p>
                <p className="text-[10px] text-fg-muted mt-1">{card.hint}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
