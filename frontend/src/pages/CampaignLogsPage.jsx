import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, Download, FileSpreadsheet, RefreshCw } from 'lucide-react'
import AppShell from '../components/ui/AppShell'
import Button from '../components/ui/Button'
import { DEFAULT_TIMEZONE, formatChartLabel, getDateRangeForPreset } from '../utils/date'
import useStore from '../store/useStore'
import {
  downloadLogsExport,
  getAllCampaignLogAggregations,
  getCampaignLogAggregations,
  getLogsStatus,
  searchAllCampaignLogs,
  searchCampaignLogs,
} from '../services/api/logs'
import { isApiExposeCampaign, normalizeModeId } from '../components/flow/verificationModes'
import {
  COMPARE_PRESETS,
  FLOW_SPECS,
  MAX_COMPARE_EVENTS,
  PAGE_SIZE,
  STANDARD_EVENT_TYPES,
  eventLabel,
  isForeignFlowEvent,
  resolveInterval,
  seriesColor,
  statusLabel,
} from './campaignLogs/flowSpecs'
import { LogsFiltersPanel } from './campaignLogs/LogsFiltersPanel'
import { LogsChartsGrid } from './campaignLogs/LogsChartsGrid'
import { LogsClicksTable } from './campaignLogs/LogsClicksTable'

export { FLOW_SPECS, isForeignFlowEvent, eventLabel, statusLabel }

function CampaignLogsPage() {
  const navigate = useNavigate()
  const addToast = useStore((s) => s.addToast)
  const campaigns = useStore((s) => s.campaigns)
  const fetchCampaigns = useStore((s) => s.fetchCampaigns)
  const vendors = useStore((s) => s.vendors)
  const fetchVendors = useStore((s) => s.fetchVendors)
  const timezone = DEFAULT_TIMEZONE
  const [searchParams] = useSearchParams()
  const paramCampaignId = searchParams.get('campaignId')
  const paramPreset = searchParams.get('preset')
  const paramFrom = searchParams.get('from')
  const paramTo = searchParams.get('to')
  const paramEventType = searchParams.get('eventType')
  const paramVendorId = searchParams.get('vendorId')

  const cachedState = useMemo(() => {
    try {
      const raw = sessionStorage.getItem('tc_campaign_logs_filter_state')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }, [])

  const [selectedId, setSelectedId] = useState(() => {
    if (paramCampaignId) return Number(paramCampaignId)
    if (cachedState?.selectedId != null && cachedState.selectedId !== '') return cachedState.selectedId
    return ''
  })
  const [esEnabled, setEsEnabled] = useState(true)

  const openVisitDetail = useCallback(
    (visitId) => {
      if (!visitId) return
      navigate(`/analytics/visits/${visitId}`)
    },
    [navigate],
  )

  const [datePreset, setDatePreset] = useState(() => {
    if (paramPreset) return paramPreset
    if (paramFrom && paramTo) return 'custom'
    if (cachedState?.datePreset) return cachedState.datePreset
    return 'today'
  })
  const [compareEvents, setCompareEvents] = useState(() => {
    if (
      cachedState?.compareEvents &&
      Array.isArray(cachedState.compareEvents) &&
      cachedState.compareEvents.length > 0
    ) {
      return cachedState.compareEvents
    }
    return ['VISIT', 'CONFIRM_VIEW', 'OTP_VERIFY', 'SUBSCRIBE_SUCCESS']
  })
  const [filters, setFilters] = useState(() => {
    const hasParam = paramPreset || paramFrom || paramTo || paramEventType || paramVendorId
    if (hasParam) {
      const range = getDateRangeForPreset(paramPreset || 'today', timezone)
      return {
        eventType: paramEventType || '',
        status: '',
        vendorId: paramVendorId || '',
        clickId: '',
        q: '',
        from: paramFrom || range.from,
        to: paramTo || range.to,
      }
    }
    if (cachedState?.filters) {
      return cachedState.filters
    }
    const range = getDateRangeForPreset('today', timezone)
    return {
      eventType: '',
      status: '',
      vendorId: '',
      clickId: '',
      q: '',
      from: range.from,
      to: range.to,
    }
  })
  const [page, setPage] = useState(() => {
    if (cachedState?.page && Number(cachedState.page) > 0) {
      return Number(cachedState.page)
    }
    return 1
  })

  // Persist filter state across visit detail view & navigation
  useEffect(() => {
    if (!selectedId) return
    try {
      sessionStorage.setItem(
        'tc_campaign_logs_filter_state',
        JSON.stringify({ selectedId, datePreset, compareEvents, filters, page }),
      )
    } catch {
      /* ignore session storage quota error */
    }
  }, [selectedId, datePreset, compareEvents, filters, page])

  const [aggs, setAggs] = useState(null)
  const [logs, setLogs] = useState({ items: [], total: 0, page: 1, size: PAGE_SIZE })
  const [loading, setLoading] = useState(false)
  const [exportingFormat, setExportingFormat] = useState(null)
  const [debouncedQ, setDebouncedQ] = useState(() => filters.q || '')
  const [chartEventCategory, setChartEventCategory] = useState('funnel')
  const fetchRequestIdRef = useRef(0)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(filters.q || '')
    }, 350)
    return () => clearTimeout(timer)
  }, [filters.q])

  const handleExport = useCallback(
    async (format = 'csv') => {
      if (!selectedId || exportingFormat) return
      if (datePreset === 'custom') {
        if (!filters.from || !filters.to) {
          addToast('Please select both From Date and To Date before exporting', 'error')
          return
        }
        if (filters.from > filters.to) {
          addToast('From Date cannot be after To Date', 'error')
          return
        }
      }
      setExportingFormat(format)
      try {
        const exportParams = { ...filters, timezone, view: 'sessions' }
        if (datePreset === 'all') {
          delete exportParams.from
          delete exportParams.to
        }
        await downloadLogsExport(selectedId, exportParams, format)
        addToast(`Campaign logs exported successfully (${format.toUpperCase()})`, 'success')
      } catch (err) {
        addToast(err.message || 'Failed to export logs', 'error')
      } finally {
        setExportingFormat(null)
      }
    },
    [selectedId, filters, datePreset, timezone, exportingFormat, addToast],
  )

  const chartInterval = resolveInterval(datePreset, filters.from, filters.to)
  const isHourly = chartInterval === 'hour'

  const selectedCampaign = useMemo(() => {
    if (!selectedId || selectedId === 'all') return null
    return campaigns.find((item) => String(item.id) === String(selectedId)) || null
  }, [campaigns, selectedId])

  const flowType = useMemo(() => {
    if (!selectedCampaign) return null
    return normalizeModeId(selectedCampaign.verificationMode)
  }, [selectedCampaign])

  const currentFlowSpec = useMemo(() => {
    if (!flowType) return null
    return FLOW_SPECS[flowType] || null
  }, [flowType])

  const activePresets = useMemo(() => {
    if (currentFlowSpec?.presets) return currentFlowSpec.presets
    return COMPARE_PRESETS
  }, [currentFlowSpec])

  const hasHoldStatusOptions = useMemo(() => {
    if (!selectedCampaign) return true
    if (isApiExposeCampaign(selectedCampaign) || flowType === 'ORANGE_BF') return true
    return Number(aggs?.otpStats?.held) > 0
  }, [selectedCampaign, flowType, aggs?.otpStats?.held])

  // Synchronize compare events and active filter when switching campaigns/flow
  useEffect(() => {
    if (!currentFlowSpec) return
    const allowed = new Set([...currentFlowSpec.funnelEvents, ...currentFlowSpec.apiEvents])
    const hasInvalid = compareEvents.some((ev) => !allowed.has(ev))
    const allowedStatuses = new Set(currentFlowSpec.statuses || [])
    if (hasHoldStatusOptions) {
      allowedStatuses.add('SUCCESS_SENT')
      allowedStatuses.add('HELD')
    }
    const timer = setTimeout(() => {
      if (hasInvalid && currentFlowSpec.defaultCompare) {
        setCompareEvents(currentFlowSpec.defaultCompare)
      }
      if (filters.eventType && !allowed.has(filters.eventType)) {
        setFilters((f) => ({ ...f, eventType: '' }))
      }
      if (filters.status && currentFlowSpec.statuses && !allowedStatuses.has(filters.status)) {
        setFilters((f) => ({ ...f, status: '' }))
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [currentFlowSpec, hasHoldStatusOptions, compareEvents, filters.eventType, filters.status])

  const getCampaignLabel = useCallback(
    (campaignId) => {
      if (!campaignId) return '—'
      const c = campaigns.find((item) => String(item.id) === String(campaignId))
      if (!c) return `Campaign #${campaignId}`
      return `${c.trackingId || `${c.country} / ${c.operator}`} — ${c.name}`
    },
    [campaigns],
  )

  const getVendorLabel = useCallback(
    (vendorId) => {
      if (!vendorId || vendorId === 'null') return 'Unknown'
      const v = vendors.find((item) => String(item.id) === String(vendorId))
      return v ? `${v.name} (${v.code})` : `Vendor #${vendorId}`
    },
    [vendors],
  )

  useEffect(() => {
    getLogsStatus()
      .then((res) => setEsEnabled(Boolean(res?.enabled)))
      .catch(() => setEsEnabled(false))
    fetchCampaigns()
      .then(() => {
        if (paramCampaignId) {
          setSelectedId(Number(paramCampaignId))
        } else if (cachedState?.selectedId != null && cachedState.selectedId !== '') {
          setSelectedId(cachedState.selectedId)
        } else {
          setSelectedId((prev) => prev || 'all')
        }
      })
      .catch(() => {})
    fetchVendors().catch(() => {})
  }, [addToast, paramCampaignId, cachedState, fetchCampaigns, fetchVendors])

  // Keep Today/Week/Month ranges aligned when profile timezone changes
  useEffect(() => {
    if (datePreset === 'custom' || datePreset === 'all' || !timezone) return
    const range = getDateRangeForPreset(datePreset, timezone)
    const timer = setTimeout(() => {
      setFilters((f) => {
        if (f.from === range.from && f.to === range.to) return f
        return { ...f, from: range.from, to: range.to }
      })
    }, 0)
    return () => clearTimeout(timer)
  }, [timezone, datePreset])

  const effectiveFilters = useMemo(() => ({ ...filters, q: debouncedQ }), [filters, debouncedQ])

  const fetchData = useCallback(async () => {
    if (!selectedId) return
    const reqId = ++fetchRequestIdRef.current
    setLoading(true)
    try {
      const interval = resolveInterval(datePreset, effectiveFilters.from, effectiveFilters.to)
      const aggParams = {
        ...effectiveFilters,
        interval,
        timezone,
        compareEvents: compareEvents.join(','),
      }
      const params = { ...effectiveFilters, page, size: PAGE_SIZE, timezone, view: 'sessions' }
      if (datePreset === 'all') {
        delete aggParams.from
        delete aggParams.to
        delete params.from
        delete params.to
      }
      const isAll = selectedId === 'all'
      const [aggRes, logRes] = await Promise.all([
        isAll ? getAllCampaignLogAggregations(aggParams) : getCampaignLogAggregations(selectedId, aggParams),
        isAll ? searchAllCampaignLogs(params) : searchCampaignLogs(selectedId, params),
      ])
      if (reqId !== fetchRequestIdRef.current) return
      setAggs(aggRes)
      setLogs(logRes)
    } catch (err) {
      if (reqId !== fetchRequestIdRef.current) return
      addToast(err.message || 'Failed to load logs', 'error')
    } finally {
      if (reqId === fetchRequestIdRef.current) {
        setLoading(false)
      }
    }
  }, [selectedId, effectiveFilters, page, addToast, datePreset, timezone, compareEvents])

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchData()
    }, 0)
    return () => clearTimeout(timer)
  }, [fetchData])

  const totalEvents = useMemo(
    () => (aggs?.byEventType || []).reduce((sum, b) => sum + b.count, 0),
    [aggs],
  )

  const otpStats = aggs?.otpStats || {
    requested: 0,
    verifiedLive: 0,
    verifiedVendor: 0,
    held: 0,
    liveConvPercent: 0,
    vendorConvPercent: 0,
    holdPercent: 0,
  }

  const eventTypeOptions = useMemo(() => {
    if (currentFlowSpec) {
      const allowed = new Set([...currentFlowSpec.funnelEvents, ...currentFlowSpec.apiEvents])
      if (aggs?.byEventType) {
        aggs.byEventType.forEach((item) => {
          if (item.key && !isForeignFlowEvent(item.key, flowType)) {
            allowed.add(item.key)
          }
        })
      }
      if (filters.eventType) {
        allowed.add(filters.eventType)
      }
      return Array.from(allowed)
    }

    const set = new Set(STANDARD_EVENT_TYPES)
    if (aggs?.byEventType) {
      aggs.byEventType.forEach((item) => {
        if (item.key) set.add(item.key)
      })
    }
    if (filters.eventType && !set.has(filters.eventType)) {
      set.add(filters.eventType)
    }
    return Array.from(set).sort()
  }, [aggs, filters.eventType, currentFlowSpec, flowType])

  const statusOptions = useMemo(() => {
    const base = currentFlowSpec?.statuses
      ? [...currentFlowSpec.statuses]
      : [
          'VISIT',
          'HOME_SHOWN',
          'CONFIRM_SHOWN',
          'OTP_SHOWN',
          'SUBSCRIBED',
          'SUCCESS',
          'FAILED',
          'BLOCKED',
          'ACTIVE',
          'PENDING',
        ]
    const set = new Set()
    for (const st of base) {
      set.add(st)
      if (st === 'SUCCESS' && hasHoldStatusOptions) {
        set.add('SUCCESS_SENT')
        set.add('HELD')
      }
    }
    if (hasHoldStatusOptions) {
      set.add('SUCCESS')
      set.add('SUCCESS_SENT')
      set.add('HELD')
    }
    if (aggs?.byStatus) {
      aggs.byStatus.forEach((item) => {
        if (item.key && item.count > 0) set.add(item.key)
      })
    }
    if (filters.status && !set.has(filters.status)) {
      set.add(filters.status)
    }
    return Array.from(set)
  }, [currentFlowSpec, hasHoldStatusOptions, aggs, filters.status])

  const eventsByTypeData = useMemo(() => {
    const raw = aggs?.byEventType || []
    if (!currentFlowSpec) return raw

    if (chartEventCategory === 'funnel') {
      const funnelSet = new Set(currentFlowSpec.funnelEvents)
      return raw.filter((item) => funnelSet.has(item.key) && item.count > 0)
    }

    const allowed = new Set([...currentFlowSpec.funnelEvents, ...currentFlowSpec.apiEvents])
    return raw.filter(
      (item) => (allowed.has(item.key) || !isForeignFlowEvent(item.key, flowType)) && item.count > 0,
    )
  }, [aggs, currentFlowSpec, flowType, chartEventCategory])

  const statusDistributionData = useMemo(() => {
    const raw = aggs?.byStatus || []
    if (!currentFlowSpec) return raw.filter((item) => item.count > 0)
    const allowed = new Set(currentFlowSpec.statuses)
    return raw.filter((item) => allowed.has(item.key) && item.count > 0)
  }, [aggs, currentFlowSpec])

  const totalPages = Math.max(1, Math.ceil((logs.total || 0) / PAGE_SIZE))

  const timeSeriesData = useMemo(() => {
    const series = aggs?.timeSeries || []
    return series.map((row) => ({
      ...row,
      label: formatChartLabel(row.key, { hourly: isHourly, timezone: DEFAULT_TIMEZONE }),
    }))
  }, [aggs, isHourly])

  const funnelCompareData = useMemo(() => {
    const series = aggs?.timeSeriesByEvent || []
    return series.map((row) => ({
      ...row,
      label: formatChartLabel(row.key, { hourly: isHourly, timezone: DEFAULT_TIMEZONE }),
    }))
  }, [aggs, isHourly])

  const selectedSeries = useMemo(
    () =>
      compareEvents.map((key, index) => ({
        key,
        label: eventLabel(key, flowType),
        color: seriesColor(index),
      })),
    [compareEvents, flowType],
  )

  const funnelTotals = aggs?.funnelTotals || {}
  const funnelBarData = selectedSeries.map((s) => ({
    key: s.label,
    count: Number(funnelTotals[s.key]) || 0,
    fill: s.color,
  }))
  const firstCount = Number(funnelTotals[compareEvents[0]]) || 0
  const lastCount = Number(funnelTotals[compareEvents[compareEvents.length - 1]]) || 0
  const compareRatio =
    compareEvents.length >= 2 && firstCount > 0 ? `${((lastCount / firstCount) * 100).toFixed(1)}%` : '—'
  const compareRatioHint =
    compareEvents.length >= 2
      ? `${eventLabel(compareEvents[compareEvents.length - 1], flowType)} ÷ ${eventLabel(compareEvents[0], flowType)}`
      : 'Pick 2 events'

  const toggleCompareEvent = (type) => {
    setCompareEvents((prev) => {
      if (prev.includes(type)) {
        if (prev.length <= 1) return prev
        return prev.filter((key) => key !== type)
      }
      if (prev.length >= MAX_COMPARE_EVENTS) {
        addToast(`Pick up to ${MAX_COMPARE_EVENTS} events`, 'warning')
        return prev
      }
      return [...prev, type]
    })
  }

  const updateFilter = (key, value) => {
    setPage(1)
    if (key === 'from' || key === 'to') setDatePreset('custom')
    setFilters((f) => {
      const next = { ...f, [key]: value }
      if (key === 'from' && value && next.to && value > next.to) {
        next.to = value
      } else if (key === 'to' && value && next.from && value < next.from) {
        next.from = value
      }
      return next
    })
  }

  const applyDatePreset = (preset) => {
    setDatePreset(preset)
    setPage(1)
    if (preset === 'custom') {
      const todayRange = getDateRangeForPreset('today', timezone)
      setFilters((f) => ({
        ...f,
        from: f.from || todayRange.from,
        to: f.to || todayRange.to,
      }))
      return
    }
    const range = getDateRangeForPreset(preset, timezone)
    setFilters((f) => ({ ...f, from: range.from, to: range.to }))
  }

  return (
    <AppShell>
      <div className="w-full px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              Campaign Logs
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              One row per click ID. Open a row for funnel pages, events, and API timeline.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <div className="inline-flex rounded-xl shadow-2xs border border-slate-200 bg-white overflow-hidden p-0.5">
              <button
                type="button"
                onClick={() => handleExport('csv')}
                disabled={loading || Boolean(exportingFormat)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-blue-600 hover:bg-blue-50/60 rounded-lg transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                title="Export all filtered clicks without pagination as CSV"
              >
                <Download
                  className={`w-3.5 h-3.5 ${exportingFormat === 'csv' ? 'animate-bounce text-blue-600' : 'text-slate-500'}`}
                />
                {exportingFormat === 'csv' ? 'Exporting...' : 'Export CSV'}
              </button>
              <div className="w-[1px] bg-slate-200 my-1" />
              <button
                type="button"
                onClick={() => handleExport('xlsx')}
                disabled={loading || Boolean(exportingFormat)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-600 hover:bg-emerald-50/60 rounded-lg transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                title="Export all filtered clicks without pagination as Excel (.xlsx)"
              >
                <FileSpreadsheet
                  className={`w-3.5 h-3.5 ${exportingFormat === 'xlsx' ? 'animate-bounce text-emerald-600' : 'text-slate-500'}`}
                />
                {exportingFormat === 'xlsx' ? 'Exporting...' : 'Excel'}
              </button>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchData}
              disabled={loading}
              className="flex items-center gap-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-2xs font-semibold px-4 py-2 rounded-xl"
            >
              <RefreshCw className={`w-4 h-4 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {!esEnabled && (
          <div className="mb-6 rounded-2xl border border-amber-200/70 bg-amber-50/60 px-5 py-4 text-sm text-amber-800 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Elasticsearch not configured</p>
              <p className="text-xs text-amber-700 mt-0.5">
                Set <code className="font-mono bg-amber-100/60 px-1 py-0.5 rounded text-amber-900">ELASTICSEARCH_NODE</code> to enable search. Falling back to SQL Database logs mode.
              </p>
            </div>
          </div>
        )}

        <LogsFiltersPanel
          datePreset={datePreset}
          applyDatePreset={applyDatePreset}
          filters={filters}
          updateFilter={updateFilter}
          isHourly={isHourly}
          timezone={timezone}
          selectedId={selectedId}
          onSelectCampaign={(value) => {
            setPage(1)
            setSelectedId(value)
          }}
          campaigns={campaigns}
          currentFlowSpec={currentFlowSpec}
          flowType={flowType}
          eventTypeOptions={eventTypeOptions}
          statusOptions={statusOptions}
          hasHoldStatusOptions={hasHoldStatusOptions}
          vendors={vendors}
        />

        <LogsChartsGrid
          datePreset={datePreset}
          isHourly={isHourly}
          activePresets={activePresets}
          compareEvents={compareEvents}
          setCompareEvents={setCompareEvents}
          selectedSeries={selectedSeries}
          toggleCompareEvent={toggleCompareEvent}
          eventTypeOptions={eventTypeOptions}
          flowType={flowType}
          funnelTotals={funnelTotals}
          compareRatio={compareRatio}
          compareRatioHint={compareRatioHint}
          funnelCompareData={funnelCompareData}
          funnelBarData={funnelBarData}
          totalEvents={totalEvents}
          logsTotal={logs.total || 0}
          aggs={aggs}
          selectedId={selectedId}
          otpStats={otpStats}
          timeSeriesData={timeSeriesData}
          currentFlowSpec={currentFlowSpec}
          chartEventCategory={chartEventCategory}
          setChartEventCategory={setChartEventCategory}
          eventsByTypeData={eventsByTypeData}
          statusDistributionData={statusDistributionData}
          getVendorLabel={getVendorLabel}
        />

        <LogsClicksTable
          logs={logs}
          loading={loading}
          exportingFormat={exportingFormat}
          handleExport={handleExport}
          selectedId={selectedId}
          page={page}
          totalPages={totalPages}
          setPage={setPage}
          openVisitDetail={openVisitDetail}
          getCampaignLabel={getCampaignLabel}
          getVendorLabel={getVendorLabel}
        />
      </div>
    </AppShell>
  )
}

export default memo(CampaignLogsPage)
