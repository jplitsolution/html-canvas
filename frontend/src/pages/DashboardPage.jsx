import { memo, useCallback, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import AppShell from '../components/ui/AppShell'
import { formatChartLabel } from '../utils/date'
import { searchAllCampaignLogs } from '../services/api/logs'
import { queryKeys } from '../hooks/queries/queryKeys'
import { useMarketsQuery } from '../hooks/queries/useMarketQueries'
import { useCampaignsQuery } from '../hooks/queries/useCampaignQueries'
import { useVendorsQuery } from '../hooks/queries/useVendorQueries'
import { usePostbackSummaryQuery } from '../hooks/queries/useAnalyticsQueries'
import { useDateRangeFilter } from '../hooks/useDateRangeFilter'
import { FUNNEL_FROM_STATS } from './dashboard/dashboardConstants'
import { DashboardHeaderFilters } from './dashboard/DashboardHeaderFilters'
import { DashboardKpiSection } from './dashboard/DashboardKpiSection'
import { DashboardVendorQualityTable } from './dashboard/DashboardVendorQualityTable'
import { DashboardChartsAndLists } from './dashboard/DashboardChartsAndLists'

function DashboardPage() {
  const qc = useQueryClient()
  const {
    preset,
    dateRange,
    customRange,
    setCustomRange,
    handlePresetChange,
    handleCustomDateApply,
    timezone,
  } = useDateRangeFilter({ initialPreset: 'today' })

  const [selectedCountry, setSelectedCountry] = useState('')
  const [selectedOperator, setSelectedOperator] = useState('')
  const [selectedCampaignId, setSelectedCampaignId] = useState('')

  const filterParams = useMemo(
    () => ({
      from: dateRange.from,
      to: dateRange.to,
      timezone,
      country: selectedCountry || undefined,
      operator: selectedOperator || undefined,
      campaignId: selectedCampaignId || undefined,
    }),
    [dateRange.from, dateRange.to, timezone, selectedCountry, selectedOperator, selectedCampaignId],
  )

  const marketsQuery = useMarketsQuery()
  const campaignsQuery = useCampaignsQuery()
  const vendorsQuery = useVendorsQuery()
  const postbackQuery = usePostbackSummaryQuery(filterParams)
  const logsQuery = useQuery({
    queryKey: queryKeys.logs.search(null, { ...filterParams, page: 1, size: 10, view: 'sessions' }),
    queryFn: () => searchAllCampaignLogs({ ...filterParams, page: 1, size: 10, view: 'sessions' }),
    placeholderData: (prev) => prev,
  })

  const markets = useMemo(() => marketsQuery.data || [], [marketsQuery.data])
  const campaigns = useMemo(() => campaignsQuery.data || [], [campaignsQuery.data])
  const vendors = useMemo(() => vendorsQuery.data || [], [vendorsQuery.data])
  const postbackStats = postbackQuery.data || null
  const recentLogs = useMemo(() => logsQuery.data?.items || [], [logsQuery.data])

  const loading =
    (marketsQuery.isLoading && !marketsQuery.data) || (postbackQuery.isLoading && !postbackQuery.data)
  const refreshing = postbackQuery.isFetching || logsQuery.isFetching

  const handleRefresh = useCallback(() => {
    qc.invalidateQueries({ queryKey: queryKeys.postbacks.all })
    qc.invalidateQueries({ queryKey: queryKeys.logs.all })
    qc.invalidateQueries({ queryKey: queryKeys.campaigns.list() })
    qc.invalidateQueries({ queryKey: queryKeys.markets.list() })
    qc.invalidateQueries({ queryKey: queryKeys.vendors.list() })
  }, [qc])

  const availableCountries = useMemo(() => {
    const map = new Map()
    markets.forEach((m) => {
      const code = String(m.countryCode || '').trim().toUpperCase()
      if (code && !map.has(code)) map.set(code, { code, name: m.countryName || code })
    })
    campaigns.forEach((c) => {
      const code = String(c.countryCode || c.country || '').trim().toUpperCase()
      if (code && !map.has(code)) map.set(code, { code, name: code })
    })
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [markets, campaigns])

  const availableOperators = useMemo(() => {
    const map = new Map()
    const targetCountry = selectedCountry ? selectedCountry.toUpperCase() : null

    markets.forEach((m) => {
      const cCode = String(m.countryCode || '').trim().toUpperCase()
      if (targetCountry && cCode !== targetCountry) return
      const opCode = String(m.operatorCode || '').trim().toLowerCase()
      if (opCode && !map.has(opCode)) map.set(opCode, { code: opCode, name: m.operatorName || opCode.toUpperCase() })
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
  }, [markets, campaigns, selectedCountry])

  const availableCampaigns = useMemo(() => {
    const targetCountry = selectedCountry ? selectedCountry.toUpperCase() : null
    const targetOp = selectedOperator ? selectedOperator.toLowerCase() : null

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
  }, [campaigns, selectedCountry, selectedOperator])

  const handleCountryChange = (countryCode) => {
    setSelectedCountry(countryCode)
    if (selectedOperator) {
      const targetCountry = countryCode ? countryCode.toUpperCase() : null
      const opStillValid =
        markets.some((m) => {
          const cMatch = !targetCountry || String(m.countryCode || '').trim().toUpperCase() === targetCountry
          return cMatch && String(m.operatorCode || '').trim().toLowerCase() === selectedOperator.toLowerCase()
        }) ||
        campaigns.some((c) => {
          const cCode = String(c.countryCode || c.country || '').trim().toUpperCase()
          const cMatch = !targetCountry || cCode === targetCountry
          return cMatch && String(c.operatorCode || c.operator || '').trim().toLowerCase() === selectedOperator.toLowerCase()
        })
      if (!opStillValid) {
        setSelectedOperator('')
        setSelectedCampaignId('')
        return
      }
    }
    if (selectedCampaignId) {
      const campStillValid = campaigns.some((c) => {
        if (String(c.id) !== String(selectedCampaignId)) return false
        if (!countryCode) return true
        return String(c.countryCode || c.country || '').trim().toUpperCase() === countryCode.toUpperCase()
      })
      if (!campStillValid) setSelectedCampaignId('')
    }
  }

  const handleOperatorChange = (opCode) => {
    setSelectedOperator(opCode)
    if (selectedCampaignId) {
      const campStillValid = campaigns.some((c) => {
        if (String(c.id) !== String(selectedCampaignId)) return false
        if (!opCode) return true
        return String(c.operatorCode || c.operator || '').trim().toLowerCase() === opCode.toLowerCase()
      })
      if (!campStillValid) setSelectedCampaignId('')
    }
  }

  const handleClearFilters = () => {
    setSelectedCountry('')
    setSelectedOperator('')
    setSelectedCampaignId('')
  }

  const totalVisits = Number(postbackStats?.visits) || 0
  const totalConversions =
    postbackStats?.conversions != null
      ? Number(postbackStats.conversions) || 0
      : Number(postbackStats?.subscribeSuccess) || 0

  const conversionRate = useMemo(() => {
    if (!totalVisits) return '0.0%'
    return `${((totalConversions / totalVisits) * 100).toFixed(1)}%`
  }, [totalVisits, totalConversions])

  const filteredCampaigns = useMemo(
    () =>
      availableCampaigns.filter((c) =>
        selectedCampaignId ? String(c.id) === String(selectedCampaignId) : true,
      ),
    [availableCampaigns, selectedCampaignId],
  )

  const activeCampaignsCount = useMemo(
    () => filteredCampaigns.filter((c) => c.active).length,
    [filteredCampaigns],
  )

  const filteredMarketsCount = useMemo(() => {
    if (!selectedCountry && !selectedOperator) return markets.length
    return markets.filter((m) => {
      if (selectedCountry && String(m.countryCode || '').trim().toUpperCase() !== selectedCountry.toUpperCase()) {
        return false
      }
      if (selectedOperator && String(m.operatorCode || '').trim().toLowerCase() !== selectedOperator.toLowerCase()) {
        return false
      }
      return true
    }).length
  }, [markets, selectedCountry, selectedOperator])

  const totalPostbacks = useMemo(
    () => postbackStats?.postbacksCreated || postbackStats?.total || 0,
    [postbackStats],
  )

  const operatorStatusBreakdown = useMemo(() => postbackStats?.byOperatorStatus || [], [postbackStats])

  const callbacksReceived = useMemo(() => {
    if (postbackStats?.callbacksReceived != null) return postbackStats.callbacksReceived
    return operatorStatusBreakdown.reduce((n, row) => n + (Number(row.count) || 0), 0)
  }, [postbackStats, operatorStatusBreakdown])

  const vendorQualityList = useMemo(() => postbackStats?.vendorQuality || [], [postbackStats])

  const funnelBreakdown = useMemo(
    () =>
      FUNNEL_FROM_STATS.map((item) => ({
        ...item,
        count: Number(postbackStats?.[item.field]) || 0,
      })).filter((item) => item.count > 0 || item.key === 'VISIT'),
    [postbackStats],
  )

  const timeSeriesData = useMemo(
    () =>
      (postbackStats?.byDate || []).map((item) => ({
        rawKey: item.statDate,
        label: formatChartLabel(item.statDate, { hourly: false }),
        Visits: item.visits || 0,
      })),
    [postbackStats],
  )

  const buildAnalyticsUrl = (extraParams = {}) => {
    const search = new URLSearchParams()
    search.set('preset', preset)
    if (dateRange.from) search.set('from', dateRange.from)
    if (dateRange.to) search.set('to', dateRange.to)
    if (selectedCountry) search.set('country', selectedCountry)
    if (selectedOperator) search.set('operator', selectedOperator)
    if (selectedCampaignId) search.set('campaignId', selectedCampaignId)
    Object.entries(extraParams).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') search.set(k, String(v))
    })
    return `/analytics?${search.toString()}`
  }

  const buildPostbacksUrl = (extraParams = {}) => {
    const search = new URLSearchParams()
    if (dateRange.from) search.set('from', dateRange.from)
    if (dateRange.to) search.set('to', dateRange.to)
    if (selectedCountry) search.set('country', selectedCountry)
    if (selectedOperator) search.set('operator', selectedOperator)
    if (selectedCampaignId) search.set('campaignId', selectedCampaignId)
    Object.entries(extraParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
    })
    const qs = search.toString()
    return qs ? `/postbacks?${qs}` : '/postbacks'
  }

  return (
    <AppShell>
      <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto min-w-0">
        <DashboardHeaderFilters
          timezone={timezone}
          preset={preset}
          handlePresetChange={handlePresetChange}
          refreshing={refreshing}
          loading={loading}
          handleRefresh={handleRefresh}
          selectedCountry={selectedCountry}
          handleCountryChange={handleCountryChange}
          availableCountries={availableCountries}
          selectedOperator={selectedOperator}
          handleOperatorChange={handleOperatorChange}
          availableOperators={availableOperators}
          selectedCampaignId={selectedCampaignId}
          setSelectedCampaignId={setSelectedCampaignId}
          availableCampaigns={availableCampaigns}
          handleClearFilters={handleClearFilters}
          customRange={customRange}
          setCustomRange={setCustomRange}
          handleCustomDateApply={handleCustomDateApply}
        />

        <DashboardKpiSection
          loading={loading}
          totalVisits={totalVisits}
          totalConversions={totalConversions}
          conversionRate={conversionRate}
          filteredMarketsCount={filteredMarketsCount}
          activeCampaignsCount={activeCampaignsCount}
          filteredCampaignsCount={filteredCampaigns.length}
          vendorsCount={vendors.length}
          callbacksReceived={callbacksReceived}
          operatorStatusBreakdown={operatorStatusBreakdown}
          postbackStats={postbackStats}
          totalPostbacks={totalPostbacks}
          buildAnalyticsUrl={buildAnalyticsUrl}
          buildPostbacksUrl={buildPostbacksUrl}
        />

        <DashboardVendorQualityTable
          loading={loading}
          vendorQualityList={vendorQualityList}
          buildPostbacksUrl={buildPostbacksUrl}
        />

        <DashboardChartsAndLists
          loading={loading}
          timeSeriesData={timeSeriesData}
          funnelBreakdown={funnelBreakdown}
          totalVisits={totalVisits}
          buildAnalyticsUrl={buildAnalyticsUrl}
          markets={markets}
          campaigns={campaigns}
          vendors={vendors}
          recentLogs={recentLogs}
        />
      </div>
    </AppShell>
  )
}

export default memo(DashboardPage)
