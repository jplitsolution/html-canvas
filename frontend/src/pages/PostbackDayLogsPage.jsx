import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileDown,
  FileText,
  HardDrive,
  Phone,
  RefreshCw,
  Search,
  Send,
  XCircle,
} from 'lucide-react'
import AppShell from '../components/ui/AppShell'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import {
  DEFAULT_TIMEZONE,
  formatChartLabel,
  formatDate,
  getDateRangeForPreset,
} from '../utils/date'
import { exportPostbackDayReport, getPostbackDayReport, getPostbackStats } from '../services/api/partners'
import useStore from '../store/useStore'
import {
  DAY_LOGS_PAGE_SIZE,
  DAY_LOG_FILTERS,
  DAY_LOG_FILTER_IDS,
  DAY_LOG_GROUP_BY,
  DAY_LOG_VIEWS,
  HIT_FILTERS,
  HIT_FILTER_IDS,
  groupByDate,
  rowKeyOf,
  ymdOf,
} from './postbacks/postbackHelpers'
import { PostbackKpiCard } from './postbacks/PostbackPrimitives'
import { HitRow, NumberCard, StatsTable } from './postbacks/DayLogCards'
import { DayLogsFiltersBar } from './postbacks/DayLogsFiltersBar'

function PostbackDayLogsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const timezone = useStore((s) => s.timezone) || DEFAULT_TIMEZONE
  const campaigns = useStore((s) => s.campaigns) || []
  const vendors = useStore((s) => s.vendors) || []
  const fetchCampaigns = useStore((s) => s.fetchCampaigns)
  const fetchVendors = useStore((s) => s.fetchVendors)
  const addToast = useStore((s) => s.addToast)

  const [datePreset, setDatePreset] = useState(() => searchParams.get('preset') || 'today')
  const [customRange, setCustomRange] = useState(() => {
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    if (from && to) return { from, to }
    return getDateRangeForPreset('today', timezone)
  })
  const dateRange =
    datePreset === 'custom' ? customRange : getDateRangeForPreset(datePreset, timezone)

  const [data, setData] = useState(null)
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [q, setQ] = useState(() => searchParams.get('q') || '')
  const [searchDraft, setSearchDraft] = useState(() => searchParams.get('q') || '')
  const [filter, setFilter] = useState(() => {
    const f = searchParams.get('filter')
    return DAY_LOG_FILTER_IDS.has(f) ? f : 'all'
  })
  const [hitFilter, setHitFilter] = useState(() => {
    const f = searchParams.get('hitFilter')
    return HIT_FILTER_IDS.has(f) ? f : 'all'
  })
  const [view, setView] = useState(() => {
    const v = searchParams.get('view')
    if (v === 'hits' || v === 'numbers') return v
    const f = searchParams.get('filter')
    return DAY_LOG_FILTER_IDS.has(f) && f !== 'all' ? 'numbers' : 'hits'
  })
  const [country] = useState(() => searchParams.get('country') || '')
  const [operator] = useState(() => searchParams.get('operator') || '')
  const [campaignId, setCampaignId] = useState(() => searchParams.get('campaignId') || '')
  const [vendorId, setVendorId] = useState(() => searchParams.get('vendorId') || '')
  const [groupBy, setGroupBy] = useState(() => {
    const g = searchParams.get('groupBy')
    return DAY_LOG_GROUP_BY.some((x) => x.id === g) ? g : 'date'
  })
  const [page, setPage] = useState(() => Math.max(1, parseInt(searchParams.get('page'), 10) || 1))
  const [expanded, setExpanded] = useState(() => new Set())
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    fetchCampaigns().catch(() => {})
    fetchVendors().catch(() => {})
  }, [fetchCampaigns, fetchVendors])

  const reportParams = useMemo(
    () => ({
      from: dateRange.from,
      to: dateRange.to,
      timezone,
      country: country || undefined,
      operator: operator || undefined,
      campaignId: campaignId || undefined,
      vendorId: vendorId || undefined,
      outcome: filter,
      hitType: hitFilter,
      q: q || undefined,
      view,
      page,
      limit: DAY_LOGS_PAGE_SIZE,
    }),
    [
      dateRange.from,
      dateRange.to,
      timezone,
      country,
      operator,
      campaignId,
      vendorId,
      filter,
      hitFilter,
      q,
      view,
      page,
    ],
  )

  const load = useCallback(
    async ({ writeFile = false } = {}) => {
      if (!dateRange.from || !dateRange.to) return
      setLoading(true)
      setError('')
      try {
        const [statsRes, res] = await Promise.all([
          getPostbackStats({
            from: dateRange.from,
            to: dateRange.to,
            timezone,
            country: country || undefined,
            operator: operator || undefined,
            campaignId: campaignId || undefined,
            vendorId: vendorId || undefined,
            groupBy,
          }),
          getPostbackDayReport({ ...reportParams, writeFile }),
        ])
        setStats(statsRes)
        setData(res)
        setExpanded(new Set())
      } catch (err) {
        setError(err?.message || 'Failed to load day logs')
      } finally {
        setLoading(false)
      }
    },
    [dateRange.from, dateRange.to, timezone, country, operator, campaignId, vendorId, groupBy, reportParams],
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      void load()
    }, 0)
    return () => clearTimeout(timer)
  }, [load])

  const patchParams = (mutate) => {
    const next = new URLSearchParams(searchParams)
    mutate(next)
    setSearchParams(next)
  }

  const applyDatePreset = (preset) => {
    setDatePreset(preset)
    setPage(1)
    if (preset === 'custom') {
      setCustomRange({ from: dateRange.from, to: dateRange.to })
      patchParams((next) => {
        next.set('preset', preset)
        next.set('page', '1')
        if (dateRange.from) next.set('from', dateRange.from)
        if (dateRange.to) next.set('to', dateRange.to)
      })
      return
    }
    const range = getDateRangeForPreset(preset, timezone)
    setCustomRange(range)
    patchParams((next) => {
      next.set('preset', preset)
      next.set('page', '1')
      next.set('from', range.from)
      next.set('to', range.to)
    })
  }

  const updateDateField = (key, value) => {
    setDatePreset('custom')
    setPage(1)
    setCustomRange((current) => ({ ...current, [key]: value }))
    patchParams((next) => {
      next.set('preset', 'custom')
      next.set('page', '1')
      const from = key === 'from' ? value : customRange.from
      const to = key === 'to' ? value : customRange.to
      if (from) next.set('from', from)
      if (to) next.set('to', to)
    })
  }

  const applyFilter = (id) => {
    setFilter(id)
    setPage(1)
    patchParams((next) => {
      next.set('page', '1')
      if (!id || id === 'all') next.delete('filter')
      else next.set('filter', id)
    })
  }

  const applyHitFilter = (id) => {
    setHitFilter(id)
    setPage(1)
    patchParams((next) => {
      next.set('page', '1')
      if (!id || id === 'all') next.delete('hitFilter')
      else next.set('hitFilter', id)
    })
  }

  const applyView = (id) => {
    setView(id)
    setPage(1)
    patchParams((next) => {
      next.set('view', id)
      next.set('page', '1')
    })
  }

  const applyCampaign = (id) => {
    setCampaignId(id)
    setPage(1)
    patchParams((next) => {
      next.set('page', '1')
      if (id) next.set('campaignId', id)
      else next.delete('campaignId')
    })
  }

  const applyVendor = (id) => {
    setVendorId(id)
    setPage(1)
    patchParams((next) => {
      next.set('page', '1')
      if (id) next.set('vendorId', id)
      else next.delete('vendorId')
    })
  }

  const applyGroupBy = (id) => {
    setGroupBy(id)
    patchParams((next) => next.set('groupBy', id))
  }

  const applySearch = (value) => {
    const nextQ = value.trim()
    setQ(nextQ)
    setPage(1)
    patchParams((next) => {
      next.set('page', '1')
      if (nextQ) next.set('q', nextQ)
      else next.delete('q')
    })
  }

  const drillStatsRow = (row) => {
    setPage(1)
    if (row.statDate) {
      setDatePreset('custom')
      setCustomRange({ from: row.statDate, to: row.statDate })
    }
    if (row.campaignId) setCampaignId(String(row.campaignId))
    if (row.vendorId) setVendorId(String(row.vendorId))
    setView('hits')
    patchParams((next) => {
      next.set('view', 'hits')
      next.set('page', '1')
      if (row.statDate) {
        next.set('preset', 'custom')
        next.set('from', row.statDate)
        next.set('to', row.statDate)
      }
      if (row.campaignId) next.set('campaignId', String(row.campaignId))
      if (row.vendorId) next.set('vendorId', String(row.vendorId))
    })
  }

  const exportLogs = async (format) => {
    if (!dateRange.from || !dateRange.to) return
    setExporting(true)
    try {
      const result = await exportPostbackDayReport({ ...reportParams, format })
      addToast(`Exported ${result.filename}`, 'success')
    } catch (err) {
      addToast(err?.message || 'Failed to export logs', 'error')
    } finally {
      setExporting(false)
    }
  }

  const dataNumbers = data?.numbers
  const dataHits = data?.hits
  const numbers = dataNumbers || []
  const hits = dataHits || []

  const numberGroups = useMemo(
    () =>
      groupByDate(dataNumbers || [], timezone, (row) =>
        ymdOf(row.queuedAt || row.billingReceivedAt || row.heRedirectedAt || row.vendorFiredAt, timezone),
      ),
    [dataNumbers, timezone],
  )

  const hitGroups = useMemo(
    () => groupByDate(dataHits || [], timezone, (row) => row.date || ymdOf(row.at, timezone)),
    [dataHits, timezone],
  )

  const summary = data?.summary
  const file = data?.file
  const totalRows = data?.total || 0
  const totalPages = Math.max(1, data?.totalPages || 1)

  const goToPage = (nextPage) => {
    const safe = Math.min(totalPages, Math.max(1, nextPage))
    setPage(safe)
    patchParams((next) => next.set('page', String(safe)))
  }

  return (
    <AppShell
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate('/postbacks')}>
            <ArrowLeft className="w-4 h-4" />
            Postbacks
          </Button>
          <Button variant="outline" size="sm" onClick={() => load({ writeFile: true })} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Rewrite on server
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportLogs('csv')}
            disabled={exporting || loading}
          >
            <FileDown className={`w-4 h-4 ${exporting ? 'animate-pulse' : ''}`} />
            {exporting ? 'Exporting…' : 'Export CSV'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportLogs('txt')}
            disabled={exporting || loading}
          >
            <FileText className="w-4 h-4" />
            Export TXT
          </Button>
        </div>
      }
    >
      <div className="page-container space-y-6">
        <div className="page-header">
          <h1 className="page-header-title">Postback day logs</h1>
          <p className="page-header-description">
            Today is live from visits/postbacks; older days come from the daily dump (fast, survives archive).
            Apply campaign / vendor / outcome filters, then drill to every hit or every MSISDN.
            Elasticsearch stays optional for funnel log search — it is not the report store.
          </p>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-sm px-4 py-3">
            {error}
          </div>
        ) : null}

        <DayLogsFiltersBar
          datePreset={datePreset}
          applyDatePreset={applyDatePreset}
          dateRange={dateRange}
          updateDateField={updateDateField}
          timezone={timezone}
          generatedAt={data?.generatedAt}
          campaignId={campaignId}
          applyCampaign={applyCampaign}
          campaigns={campaigns}
          vendorId={vendorId}
          applyVendor={applyVendor}
          vendors={vendors}
          groupBy={groupBy}
          applyGroupBy={applyGroupBy}
          exporting={exporting}
          loading={loading}
          exportLogs={exportLogs}
        />

        {file ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-4 flex items-start gap-3">
            <HardDrive className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-emerald-900">Log file written on server</p>
              <p className="mt-1 font-mono text-xs text-emerald-900 break-all">{file.absolutePath}</p>
              <p className="mt-1 text-[11px] text-emerald-800">
                {file.filename}
                {file.bytes != null ? ` · ${file.bytes} bytes` : ''}
                {file.writtenAt ? ` · ${formatDate(file.writtenAt)}` : ''}
                {' · overwrite same range on Rewrite'}
              </p>
              <p className="mt-1 text-[11px] text-emerald-800">
                Live hits also append to{' '}
                <span className="font-mono">postback-hits-YYYY-MM-DD.txt</span> in the same folder (every
                callback / vendor fire, pass or fail).
              </p>
            </div>
          </div>
        ) : null}

        {data?.fileError ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-sm px-4 py-3">
            Server file write failed: {data.fileError}
          </div>
        ) : null}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 gap-3">
          <PostbackKpiCard
            label="Visits"
            value={stats?.totals?.visits}
            hint="Rolled-up daily stats"
            icon={Clock}
            fallback={0}
          />
          <button type="button" className="text-left" onClick={() => applyView('hits')}>
            <PostbackKpiCard
              label="Hits"
              value={summary?.hitCount}
              hint="Every callback + fire"
              icon={FileText}
              fallback={0}
            />
          </button>
          <PostbackKpiCard label="Callback hits" value={summary?.billingHits} icon={CheckCircle2} fallback={0} />
          <button
            type="button"
            className="text-left"
            onClick={() => {
              applyView('hits')
              applyHitFilter('unmatched')
            }}
          >
            <PostbackKpiCard
              label="Unmatched"
              value={summary?.unmatched ?? summary?.callbackUnmatched}
              hint="click_id / msisdn not in system"
              fallback={0}
            />
          </button>
          <button
            type="button"
            className="text-left"
            onClick={() => {
              applyView('hits')
              applyHitFilter('with_msisdn')
            }}
          >
            <PostbackKpiCard label="Number received" value={summary?.withMsisdn} icon={Phone} fallback={0} />
          </button>
          <button
            type="button"
            className="text-left"
            onClick={() => {
              applyView('hits')
              applyHitFilter('without_msisdn')
            }}
          >
            <PostbackKpiCard label="Number missing" value={summary?.withoutMsisdn} fallback={0} />
          </button>
          <PostbackKpiCard label="Vendor sent" value={summary?.vendorSent} icon={Send} fallback={0} />
          <PostbackKpiCard
            label="Fire failed"
            value={summary?.hitFailed ?? summary?.vendorFailed}
            icon={XCircle}
            fallback={0}
          />
          <button
            type="button"
            className="text-left"
            onClick={() => {
              applyView('numbers')
              applyFilter('he_fail_cg')
            }}
          >
            <PostbackKpiCard
              label="No MSISDN → CG"
              value={summary?.heFailCg}
              hint="HE resolve failed, sent to CG"
              icon={XCircle}
              fallback={0}
            />
          </button>
        </div>

        <StatsTable
          rows={stats?.rows || []}
          groupBy={stats?.groupBy || groupBy}
          totals={stats?.totals}
          onDrill={drillStatsRow}
        />

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-3 shadow-xs">
          <div className="flex flex-wrap gap-1.5">
            {DAY_LOG_VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => applyView(v.id)}
                className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                  view === v.id
                    ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                    : 'bg-slate-50/60 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
          <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(view === 'hits' ? HIT_FILTERS : DAY_LOG_FILTERS).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => (view === 'hits' ? applyHitFilter(f.id) : applyFilter(f.id))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    (view === 'hits' ? hitFilter : filter) === f.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative flex gap-2">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                className="pl-8 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white w-full sm:w-64"
                placeholder="msisdn / click / rcid — Enter"
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applySearch(searchDraft)
                }}
              />
              <Button variant="outline" size="sm" onClick={() => applySearch(searchDraft)}>
                Search
              </Button>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">Building day log…</div>
          ) : view === 'hits' && !hits.length ? (
            <EmptyState
              icon={FileText}
              title="No callback / postback hits for this date"
              description="Every operator /callback and every vendor fire (pass or fail) shows up here, including when the number was not received."
            />
          ) : view === 'numbers' && !numbers.length ? (
            <EmptyState
              icon={FileText}
              title={
                filter === 'he_fail_cg'
                  ? 'No HE fail → CG redirects'
                  : filter === 'callback_unmatched'
                    ? 'No unmatched callbacks'
                    : 'No postback logs for this date'
              }
              description={
                filter === 'he_fail_cg'
                  ? 'When token/resolve does not return a number and we send the user to the CG page, those visits show up here.'
                  : 'When a number is queued, billed, fired, unmatched, or HE-fail redirected to CG, it will show up here.'
              }
            />
          ) : view === 'hits' ? (
            hitGroups.map((group) => (
              <div key={group.date}>
                <div className="px-5 py-2 bg-slate-50/80 border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {formatChartLabel(group.date)} · {group.rows.length} hit
                  {group.rows.length === 1 ? '' : 's'}
                </div>
                {group.rows.map((hit, idx) => (
                  <HitRow key={`${hit.id || hit.at}-${idx}`} hit={hit} />
                ))}
              </div>
            ))
          ) : (
            numberGroups.map((group) => (
              <div key={group.date}>
                {numberGroups.length > 1 ? (
                  <div className="px-5 py-2 bg-slate-50/80 border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {formatChartLabel(group.date)} · {group.rows.length}
                  </div>
                ) : null}
                {group.rows.map((row) => {
                  const key = rowKeyOf(row)
                  return (
                    <NumberCard
                      key={key}
                      row={row}
                      expanded={expanded.has(key)}
                      onToggle={() => {
                        setExpanded((prev) => {
                          const next = new Set(prev)
                          if (next.has(key)) next.delete(key)
                          else next.add(key)
                          return next
                        })
                      }}
                    />
                  )
                })}
              </div>
            ))
          )}
        </div>

        {totalRows > 0 ? (
          <div className="flex items-center justify-between text-sm text-slate-600">
            <p>
              {totalRows} {view === 'hits' ? 'hits' : 'numbers'}
              {totalPages > 1 ? ` · page ${page} of ${totalPages}` : ''}
            </p>
            {totalPages > 1 ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || loading}
                  onClick={() => goToPage(page - 1)}
                >
                  <ChevronLeft className="w-4 h-4" />
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages || loading}
                  onClick={() => goToPage(page + 1)}
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {data?.rangeClamped ? (
          <p className="text-xs text-amber-700">
            Range limited to 93 days from the start date. Pick a shorter custom range if needed.
          </p>
        ) : null}
        {data?.truncated ? (
          <p className="text-xs text-amber-700">
            File truncated at 1500 numbers. Narrow the date range if you need a smaller slice.
          </p>
        ) : null}
      </div>
    </AppShell>
  )
}

export default memo(PostbackDayLogsPage)
