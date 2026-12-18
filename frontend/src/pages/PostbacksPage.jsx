import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Clock, FileDown, Inbox, Phone, RefreshCw, Send, XCircle } from 'lucide-react'
import AppShell from '../components/ui/AppShell'
import Button from '../components/ui/Button'
import { DEFAULT_TIMEZONE, getDateRangeForPreset } from '../utils/date'
import {
  exportPostbackDayReport,
  firePostback,
  getPostbackSummary,
  listPostbacks,
  listPostbackStatusOptions,
  runChecksubNow,
} from '../services/api/partners'
import { listMarkets } from '../services/api/markets'
import useStore from '../store/useStore'
import {
  POSTBACKS_PAGE_SIZE,
  operatorStatusBadge,
  parseListParam,
} from './postbacks/postbackHelpers'
import { PostbackKpiCard } from './postbacks/PostbackPrimitives'
import { PostbacksFiltersBar } from './postbacks/PostbacksFiltersBar'
import { PostbacksTableCard } from './postbacks/PostbacksTableCard'

function PostbacksPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const timezone = useStore((s) => s.timezone) || DEFAULT_TIMEZONE
  const campaigns = useStore((s) => s.campaigns)
  const fetchCampaigns = useStore((s) => s.fetchCampaigns)
  const vendors = useStore((s) => s.vendors)
  const fetchVendors = useStore((s) => s.fetchVendors)
  const addToast = useStore((s) => s.addToast)

  const [markets, setMarkets] = useState([])
  const [statusOptions, setStatusOptions] = useState({ statuses: [], checksub: [] })
  const [summary, setSummary] = useState(null)
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [statuses, setStatuses] = useState(() => parseListParam(searchParams.get('status')))
  const [checksubStatuses, setChecksubStatuses] = useState(() =>
    parseListParam(searchParams.get('checksubStatus')),
  )
  const [operatorStatus, setOperatorStatus] = useState(
    () => String(searchParams.get('operatorStatus') || '').trim().toLowerCase(),
  )
  const [country, setCountry] = useState(() => searchParams.get('country') || '')
  const [operator, setOperator] = useState(() => searchParams.get('operator') || '')
  const [campaignId, setCampaignId] = useState(
    () => searchParams.get('campaignId') || searchParams.get('offer') || '',
  )
  const [vendorId, setVendorId] = useState(() => searchParams.get('vendorId') || '')
  const [q, setQ] = useState('')
  const [searchDraft, setSearchDraft] = useState('')
  const [campid, setCampid] = useState(() => searchParams.get('campid') || '')
  const [campidDraft, setCampidDraft] = useState(() => searchParams.get('campid') || '')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [datePreset, setDatePreset] = useState(() =>
    searchParams.get('from') || searchParams.get('to') ? 'custom' : 'today',
  )
  const [dateRange, setDateRange] = useState(() => {
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    if (from || to) return { from: from || '', to: to || '' }
    return getDateRangeForPreset('today', timezone)
  })
  const [exporting, setExporting] = useState(false)
  const [firingId, setFiringId] = useState(null)
  const [checksubingId, setChecksubingId] = useState(null)

  useEffect(() => {
    fetchCampaigns().catch(() => {})
    fetchVendors().catch(() => {})
    listMarkets()
      .then((rows) => setMarkets(Array.isArray(rows) ? rows : []))
      .catch(() => {})
    listPostbackStatusOptions()
      .then((rows) => setStatusOptions(rows || { statuses: [], checksub: [] }))
      .catch(() => {})
  }, [fetchCampaigns, fetchVendors])

  const loadRequestIdRef = useRef(0)

  const load = useCallback(async () => {
    const reqId = ++loadRequestIdRef.current
    setLoading(true)
    setError('')
    try {
      const rangeParams = {
        from: dateRange.from || undefined,
        to: dateRange.to || undefined,
        timezone,
      }
      const [sum, list] = await Promise.all([
        getPostbackSummary({
          ...rangeParams,
          country: country || undefined,
          operator: operator || undefined,
          campaignId: campaignId || undefined,
          vendorId: vendorId || undefined,
        }),
        listPostbacks({
          page,
          limit: POSTBACKS_PAGE_SIZE,
          status: statuses,
          checksubStatus: checksubStatuses,
          operatorStatus: operatorStatus || undefined,
          q,
          campid: campid || undefined,
          vendorId: vendorId || undefined,
          campaignId: campaignId || undefined,
          country: country || undefined,
          operator: operator || undefined,
          ...rangeParams,
        }),
      ])
      if (reqId !== loadRequestIdRef.current) return
      setSummary(sum)
      setItems(list?.items || [])
      setTotal(list?.total || 0)
    } catch (err) {
      if (reqId !== loadRequestIdRef.current) return
      setError(err?.message || 'Failed to load postbacks')
    } finally {
      if (reqId === loadRequestIdRef.current) setLoading(false)
    }
  }, [
    page,
    statuses,
    checksubStatuses,
    operatorStatus,
    q,
    campid,
    vendorId,
    campaignId,
    country,
    operator,
    dateRange.from,
    dateRange.to,
    timezone,
  ])

  useEffect(() => {
    const timer = setTimeout(() => {
      void load()
    }, 0)
    return () => clearTimeout(timer)
  }, [load])

  useEffect(() => {
    if (datePreset === 'custom' || !timezone) return undefined
    const range = getDateRangeForPreset(datePreset, timezone)
    const timer = setTimeout(() => {
      setDateRange((current) => {
        if (current.from === range.from && current.to === range.to) return current
        return range
      })
    }, 0)
    return () => clearTimeout(timer)
  }, [timezone, datePreset])

  const applyDatePreset = (preset) => {
    setDatePreset(preset)
    setPage(1)
    if (preset === 'custom') return
    setDateRange(getDateRangeForPreset(preset, timezone))
  }

  const updateDateField = (key, value) => {
    setDatePreset('custom')
    setPage(1)
    setDateRange((current) => ({ ...current, [key]: value }))
  }

  const logsQuery = (extra = {}) => {
    const params = new URLSearchParams()
    params.set('preset', datePreset)
    if (dateRange.from) params.set('from', dateRange.from)
    if (dateRange.to) params.set('to', dateRange.to)
    if (country) params.set('country', country)
    if (operator) params.set('operator', operator)
    if (campaignId) params.set('campaignId', campaignId)
    if (vendorId) params.set('vendorId', vendorId)
    if (extra.filter) params.set('filter', extra.filter)
    return `/postbacks/day-logs?${params.toString()}`
  }

  const exportLogs = async () => {
    if (!dateRange.from || !dateRange.to) return
    setExporting(true)
    try {
      const result = await exportPostbackDayReport({
        from: dateRange.from,
        to: dateRange.to,
        timezone,
        campaignId: campaignId || undefined,
        vendorId: vendorId || undefined,
        country: country || undefined,
        operator: operator || undefined,
        status: statuses.length ? statuses : undefined,
        checksubStatus: checksubStatuses.length ? checksubStatuses : undefined,
        operatorStatus: operatorStatus || undefined,
        campid: campid || undefined,
        q: q || undefined,
        format: 'csv',
      })
      addToast(`Exported ${result.filename} (also saved on server)`, 'success')
    } catch (err) {
      addToast(err?.message || 'Failed to export logs', 'error')
    } finally {
      setExporting(false)
    }
  }

  const fireVendorPostback = async (row, e) => {
    e.stopPropagation()
    if (!row?.id || firingId) return
    const alreadySent = String(row.status || '').toLowerCase() === 'sent'
    const label = row.msisdn || `#${row.id}`
    const ok = window.confirm(
      alreadySent
        ? `Postback for ${label} was already sent. Fire it again?`
        : `Fire vendor postback for ${label}?`,
    )
    if (!ok) return
    setFiringId(row.id)
    try {
      const result = await firePostback(row.id, { force: alreadySent })
      if (result?.skipped || result?.vendorSkipped) {
        addToast(result.reason || 'Postback was not sent', 'error')
      } else if (result?.success === false) {
        addToast(result.error || result.errorMessage || 'Vendor postback failed', 'error')
      } else {
        addToast(`Fired postback for ${label}`, 'success')
      }
      await load()
    } catch (err) {
      addToast(err?.message || 'Failed to fire postback', 'error')
    } finally {
      setFiringId(null)
    }
  }

  const handleRunChecksubNow = async (row, e) => {
    e.stopPropagation()
    if (!row?.id || checksubingId) return
    setChecksubingId(row.id)
    try {
      const result = await runChecksubNow(row.id)
      if (result?.error) {
        addToast(result.error || 'Checksub failed', 'error')
      } else {
        const outcome = result?.outcome || result?.delayed_checksub_outcome || '—'
        addToast(`Checksub done: ${outcome}`, 'success')
      }
      await load()
    } catch (err) {
      addToast(err?.message || 'Checksub failed', 'error')
    } finally {
      setChecksubingId(null)
    }
  }

  const writeSearch = (mutate) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      mutate(next)
      return next
    })
  }

  const availableCountries = useMemo(() => {
    const map = new Map()
    markets.forEach((m) => {
      const code = String(m.countryCode || '').trim().toUpperCase()
      if (code && !map.has(code)) map.set(code, { code, name: m.countryName || code })
    })
    campaigns.forEach((c) => {
      const code = String(c.countryCode || c.country || '').trim().toUpperCase()
      if (code && !map.has(code)) map.set(code, { code, name: c.country || code })
    })
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [markets, campaigns])

  const availableOperators = useMemo(() => {
    const map = new Map()
    const targetCountry = country ? country.toUpperCase() : null
    markets.forEach((m) => {
      const cCode = String(m.countryCode || '').trim().toUpperCase()
      if (targetCountry && cCode !== targetCountry) return
      const opCode = String(m.operatorCode || '').trim().toLowerCase()
      if (opCode && !map.has(opCode)) {
        map.set(opCode, { code: opCode, name: m.operatorName || opCode.toUpperCase() })
      }
    })
    campaigns.forEach((c) => {
      const cCode = String(c.countryCode || c.country || '').trim().toUpperCase()
      if (targetCountry && cCode !== targetCountry) return
      const opCode = String(c.operatorCode || c.operator || '').trim().toLowerCase()
      if (opCode && !map.has(opCode)) {
        map.set(opCode, { code: opCode, name: (c.operator || opCode).toUpperCase() })
      }
    })
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [markets, campaigns, country])

  const filteredCampaigns = useMemo(() => {
    const targetCountry = country ? country.toUpperCase() : null
    const targetOp = operator ? operator.toLowerCase() : null
    return campaigns.filter((c) => {
      if (targetCountry) {
        const cCode = String(c.countryCode || c.country || '').trim().toUpperCase()
        if (cCode !== targetCountry) return false
      }
      if (targetOp) {
        const opCode = String(c.operatorCode || c.operator || '').trim().toLowerCase()
        if (opCode !== targetOp) return false
      }
      return true
    })
  }, [campaigns, country, operator])

  const handleCountryChange = (nextCountry) => {
    setCountry(nextCountry)
    setPage(1)
    let nextOperator = operator
    let nextCampaign = campaignId
    if (operator) {
      const targetCountry = nextCountry ? nextCountry.toUpperCase() : null
      const opStillValid =
        markets.some((m) => {
          const match = !targetCountry || String(m.countryCode || '').trim().toUpperCase() === targetCountry
          return match && String(m.operatorCode || '').trim().toLowerCase() === operator.toLowerCase()
        }) ||
        campaigns.some((c) => {
          const cCode = String(c.countryCode || c.country || '').trim().toUpperCase()
          const match = !targetCountry || cCode === targetCountry
          return match && String(c.operatorCode || c.operator || '').trim().toLowerCase() === operator.toLowerCase()
        })
      if (!opStillValid) {
        nextOperator = ''
        nextCampaign = ''
        setOperator('')
        setCampaignId('')
      }
    }
    if (nextCampaign) {
      const still = campaigns.some((c) => {
        if (String(c.id) !== String(nextCampaign)) return false
        if (!nextCountry) return true
        return String(c.countryCode || c.country || '').trim().toUpperCase() === nextCountry.toUpperCase()
      })
      if (!still) {
        nextCampaign = ''
        setCampaignId('')
      }
    }
    writeSearch((next) => {
      if (nextCountry) next.set('country', nextCountry)
      else next.delete('country')
      if (nextOperator) next.set('operator', nextOperator)
      else next.delete('operator')
      if (nextCampaign) next.set('campaignId', nextCampaign)
      else {
        next.delete('campaignId')
        next.delete('offer')
      }
    })
  }

  const handleOperatorChange = (nextOperator) => {
    setOperator(nextOperator)
    setPage(1)
    let nextCampaign = campaignId
    if (campaignId) {
      const still = campaigns.some((c) => {
        if (String(c.id) !== String(campaignId)) return false
        if (!nextOperator) return true
        return String(c.operatorCode || c.operator || '').trim().toLowerCase() === nextOperator.toLowerCase()
      })
      if (!still) {
        nextCampaign = ''
        setCampaignId('')
      }
    }
    writeSearch((next) => {
      if (nextOperator) next.set('operator', nextOperator)
      else next.delete('operator')
      if (nextCampaign) next.set('campaignId', nextCampaign)
      else {
        next.delete('campaignId')
        next.delete('offer')
      }
    })
  }

  const campaignOptions = useMemo(
    () =>
      filteredCampaigns.map((c) => ({
        value: String(c.id),
        label: `${c.name} (${c.id})`,
        sublabel: [
          c.trackingId ? `ID: ${c.trackingId}` : '',
          c.country && c.operator ? `${c.country} / ${c.operator}` : '',
        ]
          .filter(Boolean)
          .join(' · '),
        searchKey: `${c.name} ${c.id} ${c.trackingId || ''} ${c.country || ''} ${c.operator || ''}`,
      })),
    [filteredCampaigns],
  )

  const postbackStatusOptions = useMemo(() => {
    const map = new Map()
    ;(statusOptions.statuses || []).forEach((row) => {
      map.set(String(row.value), {
        value: String(row.value),
        label: row.label || row.value,
        sublabel: row.count != null ? `${Number(row.count).toLocaleString()} rows` : '',
      })
    })
    statuses.forEach((value) => {
      if (!map.has(value)) map.set(value, { value, label: value })
    })
    return Array.from(map.values())
  }, [statusOptions.statuses, statuses])

  const checksubStatusOptions = useMemo(() => {
    const map = new Map()
    ;(statusOptions.checksub || []).forEach((row) => {
      map.set(String(row.value), {
        value: String(row.value),
        label: row.label || row.value,
        sublabel: [
          row.group === 'job' ? 'Check job' : '30m result',
          row.count != null ? `${Number(row.count).toLocaleString()} rows` : '',
        ]
          .filter(Boolean)
          .join(' · '),
      })
    })
    checksubStatuses.forEach((value) => {
      if (!map.has(value)) map.set(value, { value, label: value })
    })
    return Array.from(map.values())
  }, [statusOptions.checksub, checksubStatuses])

  const vendorBySummary = summary?.byVendor
  const vendorOptions = useMemo(() => {
    const map = new Map()
    vendors.forEach((v) => {
      map.set(String(v.id), {
        value: String(v.id),
        label: `${v.name} (${v.id})`,
        sublabel: v.code ? `Code: ${v.code}` : '',
        searchKey: `${v.name} ${v.id} ${v.code || ''}`,
      })
    })
    if (vendorBySummary) {
      vendorBySummary.forEach((v) => {
        if (v.vendorId && !map.has(String(v.vendorId))) {
          map.set(String(v.vendorId), {
            value: String(v.vendorId),
            label: `${v.vendorName || 'Vendor'} (${v.vendorId})`,
            sublabel: v.vendorCode ? `Code: ${v.vendorCode}` : '',
            searchKey: `${v.vendorName || ''} ${v.vendorId} ${v.vendorCode || ''}`,
          })
        }
      })
    }
    return Array.from(map.values())
  }, [vendors, vendorBySummary])

  const handleResetFilters = () => {
    setCampaignId('')
    setVendorId('')
    setCountry('')
    setOperator('')
    setOperatorStatus('')
    setStatuses([])
    setChecksubStatuses([])
    setQ('')
    setSearchDraft('')
    setCampid('')
    setCampidDraft('')
    applyDatePreset('today')
    setSearchParams({})
  }

  const totalPages = Math.max(1, Math.ceil(total / POSTBACKS_PAGE_SIZE))

  return (
    <AppShell
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={exportLogs}
            disabled={exporting || !dateRange.from || !dateRange.to}
          >
            <FileDown className={`w-4 h-4 ${exporting ? 'animate-pulse' : ''}`} />
            {exporting ? 'Exporting…' : 'Export logs'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate(logsQuery())}>
            View logs
          </Button>
          <Button variant="outline" size="sm" onClick={() => load()} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </>
      }
    >
      <div className="page-container space-y-6">
        <div className="page-header">
          <h1 className="page-header-title">Postbacks</h1>
          <p className="page-header-description">
            MSISDN resolve → postback queue → billing callback (or manual fire) → vendor CPA.
            <span className="font-medium text-slate-700"> Fire postback</span> sends vendor CPA without
            waiting for an operator callback.
            <span className="font-medium text-slate-700"> Export logs</span> downloads the selected date
            range as CSV (and writes the same file on the server).
          </p>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-sm px-4 py-3">
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <PostbackKpiCard
            label="MSISDN resolved"
            value={summary?.msisdnResolved}
            icon={Phone}
            hint="Visits with phone"
          />
          <button
            type="button"
            className="text-left"
            onClick={() => navigate(logsQuery({ filter: 'he_fail_cg' }))}
          >
            <PostbackKpiCard
              label="No MSISDN → CG"
              value={summary?.heFailCg}
              icon={XCircle}
              hint="Open logs filter"
            />
          </button>
          <PostbackKpiCard label="Postbacks created" value={summary?.postbacksCreated} icon={Send} />
          <PostbackKpiCard label="Pending" value={summary?.pending} icon={Clock} />
          <PostbackKpiCard
            label="Received"
            value={summary?.received}
            icon={Inbox}
            hint="Operator callback"
          />
          <PostbackKpiCard label="Sent to vendor" value={summary?.sent} icon={CheckCircle2} />
          <PostbackKpiCard label="Failed" value={summary?.failed} icon={XCircle} />
        </div>

        {summary?.byOperatorStatus?.length > 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-800 mb-3">Operator callback mix</h2>
            <div className="flex flex-wrap gap-2">
              {summary.byOperatorStatus.map((row) => (
                <button
                  key={row.status}
                  type="button"
                  onClick={() => {
                    setOperatorStatus(row.status)
                    setPage(1)
                    setSearchParams((prev) => {
                      const next = new URLSearchParams(prev)
                      next.set('operatorStatus', row.status)
                      return next
                    })
                  }}
                  className={`${operatorStatusBadge(row.status)} gap-1.5 cursor-pointer ${
                    operatorStatus === row.status ? 'ring-2 ring-blue-300' : ''
                  }`}
                >
                  {row.status}
                  <span className="font-mono tabular-nums">{row.count}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              {summary.callbacksReceived || 0} callbacks in range · vendor fire is separate (pending / sent /
              failed above)
            </p>
          </div>
        ) : null}

        <PostbacksFiltersBar
          dateRange={dateRange}
          updateDateField={updateDateField}
          country={country}
          availableCountries={availableCountries}
          handleCountryChange={handleCountryChange}
          operator={operator}
          availableOperators={availableOperators}
          handleOperatorChange={handleOperatorChange}
          campaignId={campaignId}
          setCampaignId={setCampaignId}
          campaignOptions={campaignOptions}
          vendorId={vendorId}
          setVendorId={setVendorId}
          vendorOptions={vendorOptions}
          statuses={statuses}
          setStatuses={setStatuses}
          postbackStatusOptions={postbackStatusOptions}
          checksubStatuses={checksubStatuses}
          setChecksubStatuses={setChecksubStatuses}
          checksubStatusOptions={checksubStatusOptions}
          operatorStatus={operatorStatus}
          setOperatorStatus={setOperatorStatus}
          campid={campid}
          setCampid={setCampid}
          campidDraft={campidDraft}
          setCampidDraft={setCampidDraft}
          q={q}
          setQ={setQ}
          searchDraft={searchDraft}
          setSearchDraft={setSearchDraft}
          datePreset={datePreset}
          applyDatePreset={applyDatePreset}
          exporting={exporting}
          exportLogs={exportLogs}
          logsQuery={logsQuery}
          navigate={navigate}
          writeSearch={writeSearch}
          setSearchParams={setSearchParams}
          setPage={setPage}
          load={load}
          handleResetFilters={handleResetFilters}
          campaigns={campaigns}
          vendors={vendors}
        />

        <PostbacksTableCard
          loading={loading}
          items={items}
          total={total}
          page={page}
          totalPages={totalPages}
          setPage={setPage}
          setCampaignId={setCampaignId}
          setSearchParams={setSearchParams}
          checksubingId={checksubingId}
          handleRunChecksubNow={handleRunChecksubNow}
          firingId={firingId}
          fireVendorPostback={fireVendorPostback}
          navigate={navigate}
        />

        <p className="text-xs text-slate-400">
          Billing callback docs:{' '}
          <Link to="/docs/callbacks" className="text-blue-600 hover:underline">
            Callbacks
          </Link>
        </p>
      </div>
    </AppShell>
  )
}

export default memo(PostbacksPage)
