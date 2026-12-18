import { Link, useNavigate } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  ChevronRight,
  FolderKanban,
  Globe,
  Store,
} from 'lucide-react'
import { formatDate } from '../../utils/date'
import { DashboardTooltip } from './DashboardTooltip'
import { getEventTypeBadgeClass, getStatusBadgeClass } from './dashboardConstants'

export function DashboardChartsAndLists({
  loading,
  timeSeriesData,
  funnelBreakdown,
  totalVisits,
  buildAnalyticsUrl,
  markets,
  campaigns,
  vendors,
  recentLogs,
}) {
  const navigate = useNavigate()

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white/95 backdrop-blur-xs rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-border/80 bg-gradient-to-r from-slate-50/75 via-white to-white flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-4 bg-accent rounded-full" />
                <h2 className="text-sm font-bold text-fg">Visits by day</h2>
              </div>
              <p className="text-[11px] text-fg-muted mt-1">
                Same Visits KPI — today from raw tables, past days from dump
              </p>
            </div>
            <Link
              to="/postbacks/day-logs"
              className="text-xs font-semibold text-accent hover:underline flex items-center gap-1"
            >
              View Full Logs <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-5 flex-1 min-h-[300px]">
            {loading ? (
              <div className="h-[280px] flex items-center justify-center text-xs text-fg-muted animate-pulse">
                Loading trend data...
              </div>
            ) : timeSeriesData.length === 0 ? (
              <div className="h-[280px] flex flex-col items-center justify-center text-center p-6">
                <BarChart3 className="w-8 h-8 text-fg-muted/40 mb-2" />
                <p className="text-xs text-fg-muted">No traffic data recorded for this date range.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={timeSeriesData} margin={{ top: 10, right: 12, left: 0, bottom: 8 }}>
                  <defs>
                    <linearGradient id="trafficGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.5} />
                  <XAxis
                    dataKey="label"
                    interval="preserveStartEnd"
                    minTickGap={28}
                    height={36}
                    tickMargin={8}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: '#64748b' }}
                  />
                  <YAxis
                    width={36}
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: '#64748b' }}
                  />
                  <Tooltip content={<DashboardTooltip hourly={false} />} />
                  <Area
                    type="monotone"
                    dataKey="Visits"
                    name="Visits"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#trafficGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white/95 backdrop-blur-xs rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-border/80 bg-gradient-to-r from-slate-50/75 via-white to-white flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-4 bg-emerald-500 rounded-full" />
                <h2 className="text-sm font-bold text-fg">Funnel from stats</h2>
              </div>
              <p className="text-[11px] text-fg-muted mt-1">Today live · older days dumped</p>
            </div>
            <span className="text-[11px] text-fg-muted">Click to filter</span>
          </div>

          <div className="p-5 flex-1 space-y-3">
            {loading ? (
              <div className="h-[260px] flex items-center justify-center text-xs text-fg-muted animate-pulse">
                Loading events...
              </div>
            ) : funnelBreakdown.length === 0 ? (
              <div className="h-[260px] flex flex-col items-center justify-center text-center">
                <Activity className="w-8 h-8 text-fg-muted/40 mb-2" />
                <p className="text-xs text-fg-muted">No events logged in this window.</p>
              </div>
            ) : (
              funnelBreakdown.map((item) => {
                const percentage = totalVisits > 0 ? ((item.count / totalVisits) * 100).toFixed(1) : 0
                const color = item.color || '#64748b'
                return (
                  <Link
                    key={item.key}
                    to={buildAnalyticsUrl({ eventType: item.key })}
                    className="group block p-2.5 rounded-xl border border-transparent hover:border-border hover:bg-bg-subtle transition-all"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="flex items-center gap-2 text-fg truncate">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="font-mono text-fg-muted group-hover:text-accent transition-colors">
                        {item.count.toLocaleString()}
                        {item.key === 'VISIT' ? '' : ` (${percentage}% of visits)`}
                      </span>
                    </div>
                    <div className="w-full bg-bg-muted h-1.5 rounded-full mt-2 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(4, percentage))}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-accent" />
            <h2 className="text-base font-bold text-fg">Active Markets</h2>
          </div>
          <Link to="/markets" className="text-xs font-semibold text-accent hover:underline flex items-center gap-1">
            View All Markets <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {markets.length === 0 ? (
            <div className="col-span-full bg-white/95 backdrop-blur-xs p-6 rounded-2xl border border-slate-200/90 shadow-sm text-center text-xs text-fg-muted">
              No markets configured yet.
            </div>
          ) : (
            markets.map((market) => {
              const activeCamps = (market.operators || []).reduce(
                (acc, op) => acc + (op.campaigns || []).filter((c) => c.active).length,
                0,
              )
              const totalCamps = (market.operators || []).reduce(
                (acc, op) => acc + (op.campaigns || []).length,
                0,
              )
              const firstOpCode = market.operators?.[0]?.code || ''
              return (
                <Link
                  key={`${market.countryCode}-${firstOpCode}`}
                  to={`/markets/${market.countryCode}/${firstOpCode}`}
                  className="group bg-white/95 backdrop-blur-xs p-4 rounded-2xl border border-slate-200/90 shadow-sm hover:border-accent/45 hover:-translate-y-1 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{market.flagEmoji || '🌐'}</span>
                        <h3 className="text-sm font-bold text-fg group-hover:text-accent transition-colors">
                          {market.countryName} ({market.countryCode})
                        </h3>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-fg-muted group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>
                    <p className="text-xs text-fg-muted mt-2">
                      Operators: {market.operators?.map((o) => o.name).join(', ') || '—'}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
                    <span className="text-fg-muted">Campaigns</span>
                    <span className="font-semibold text-fg">
                      {activeCamps} Active / {totalCamps} Total
                    </span>
                  </div>
                </Link>
              )
            })
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white/95 backdrop-blur-xs rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-border/80 bg-gradient-to-r from-slate-50/75 via-white to-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-accent" />
              <h2 className="text-sm font-bold text-fg">Top Campaigns</h2>
            </div>
            <Link to="/markets" className="text-xs font-semibold text-accent hover:underline flex items-center gap-1">
              Manage Campaigns <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="p-4 flex-1 space-y-2">
            {campaigns.length === 0 ? (
              <div className="p-6 text-center text-xs text-fg-muted">No campaigns created yet.</div>
            ) : (
              campaigns.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  to={`/markets/${c.countryCode || 'IN'}/${c.operatorCode || 'ALL'}/campaigns/${c.id}`}
                  className="group flex items-center justify-between p-3 rounded-xl border border-transparent hover:border-border hover:bg-bg-subtle transition-all"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-xs font-bold text-fg truncate group-hover:text-accent transition-colors">
                      {c.name}
                    </p>
                    <p className="text-[11px] text-fg-muted truncate mt-0.5">
                      {c.country} / {c.operator} &bull; ID: {c.trackingId || c.id}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded-md border ${
                        c.active
                          ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                          : 'bg-slate-500/10 text-slate-500 border-slate-500/20'
                      }`}
                    >
                      {c.active ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-fg-muted group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="bg-white/95 backdrop-blur-xs rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-border/80 bg-gradient-to-r from-slate-50/75 via-white to-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-accent" />
              <h2 className="text-sm font-bold text-fg">Active Vendors & Postbacks</h2>
            </div>
            <Link to="/vendors" className="text-xs font-semibold text-accent hover:underline flex items-center gap-1">
              View Vendors <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="p-4 flex-1 space-y-2">
            {vendors.length === 0 ? (
              <div className="p-6 text-center text-xs text-fg-muted">No vendors registered yet.</div>
            ) : (
              vendors.slice(0, 5).map((v) => (
                <Link
                  key={v.id}
                  to="/vendors"
                  className="group flex items-center justify-between p-3 rounded-xl border border-transparent hover:border-border hover:bg-bg-subtle transition-all"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-xs font-bold text-fg truncate group-hover:text-accent transition-colors">
                      {v.name} ({v.code})
                    </p>
                    <p className="text-[11px] text-fg-muted truncate mt-0.5">
                      Postback URL: {v.postbackUrl ? 'Configured' : 'Not Configured'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-blue-500/10 text-blue-600 border border-blue-500/20">
                      {v.active ? 'Active' : 'Disabled'}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-fg-muted group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-white/95 backdrop-blur-xs rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-border/80 bg-gradient-to-r from-slate-50/75 via-white to-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-accent" />
            <h2 className="text-sm font-bold text-fg">Live Sessions Stream</h2>
          </div>
          <Link to={buildAnalyticsUrl()} className="text-xs font-semibold text-accent hover:underline flex items-center gap-1">
            View All Logs <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-bg-subtle border-b border-border text-fg-muted font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3">Visit ID</th>
                <th className="px-5 py-3">Country / Op</th>
                <th className="px-5 py-3">Latest Event</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-fg-muted">
                    No recent session logs recorded.
                  </td>
                </tr>
              ) : (
                recentLogs.map((log) => (
                  <tr
                    key={log.visitId}
                    onClick={() => navigate(`/analytics/visits/${log.visitId}`)}
                    className="hover:bg-bg-subtle/70 cursor-pointer transition-colors group"
                  >
                    <td className="px-5 py-3 font-mono font-bold text-fg group-hover:text-accent">
                      #{log.visitId}
                    </td>
                    <td className="px-5 py-3 text-fg-muted">
                      {log.country || '—'} / {log.operator || '—'}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-md border ${getEventTypeBadgeClass(log.eventType)}`}
                      >
                        {log.eventType || 'VISIT'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-md border ${getStatusBadgeClass(log.status)}`}
                      >
                        {log.status || 'ACTIVE'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-fg-muted">{formatDate(log.timestamp)}</td>
                    <td className="px-5 py-3 text-right">
                      <span className="text-accent font-semibold flex items-center justify-end gap-1 group-hover:underline">
                        Inspect <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
