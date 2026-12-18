import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  FileText,
  Pencil,
  Settings,
  SlidersHorizontal,
  Store,
} from 'lucide-react'
import useStore from '../store/useStore'
import AppShell from '../components/ui/AppShell'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import StatusToggle from '../components/ui/StatusToggle'
import CampaignFlowBuilder from '../components/flow/CampaignFlowBuilder'
import CampaignApiConfigModal from '../components/dashboard/CampaignApiConfigModal'
import CampaignCappingModal from '../components/dashboard/CampaignCappingModal'
import VendorCappingModal from '../components/dashboard/VendorCappingModal'
import { marketPath, resolveMarketCodes } from '../utils/routes'
import { getCampaignPreviewUrl } from '../services/api/campaigns'
import { useVendorsQuery } from '../hooks/queries/useVendorQueries'
import { useCampaignVendorStatsQuery } from '../hooks/queries/useCampaignQueries'
import { useDateRangeFilter } from '../hooks/useDateRangeFilter'
import { useCopyToClipboard } from '../hooks/useCopyToClipboard'
import { buildOtpExposeMarkdownGuide, clampPayoutPercent } from '../services/api/otp'
import { buildDcbExposeMarkdownGuide, buildDcbExposeUrls } from '../services/api/dcbExpose'
import { buildAsiacellExposeMarkdownGuide } from '../services/api/asiacellExpose'
import { buildOrangeBfExposeMarkdownGuide } from './campaignDetail/flows/OrangeBf'
import {
  isApiExposeCampaign,
  isAsiacellApiExposeCampaign,
  isDcbApiExposeCampaign,
} from '../components/flow/verificationModes'
import { downloadTextFile } from '../utils/download'
import { DEFAULT_TIMEZONE } from '../utils/date'
import { effectiveCallbackStatuses } from '../components/partners/AllowedCallbackStatusesField'
import { serializeTrackings, sumPinColumns } from './campaignDetail/vendorStatsHelpers'
import { VendorStatsPanel } from './campaignDetail/VendorStatsPanel'
import { CampaignVendorsModal } from './campaignDetail/CampaignVendorsModal'

function CampaignDetailPage() {
  const { id, countryCode: routeCountry, operatorCode: routeOperator } = useParams()
  const navigate = useNavigate()
  const campaign = useStore((s) => s.campaign)
  const loading = useStore((s) => s.loading)
  const error = useStore((s) => s.error)
  const loadCampaign = useStore((s) => s.loadCampaign)
  const updateCampaign = useStore((s) => s.updateCampaign)
  const { data: vendors = [] } = useVendorsQuery()
  const [showApiConfig, setShowApiConfig] = useState(false)
  const [showVendorModal, setShowVendorModal] = useState(false)
  const [showCappingModal, setShowCappingModal] = useState(false)
  const [activating, setActivating] = useState(false)
  const [assigningVendor, setAssigningVendor] = useState(false)
  const { copiedKey: copiedId, copy: copyTracking } = useCopyToClipboard()
  const [selectedVendorForAdd, setSelectedVendorForAdd] = useState('')
  const [addPayoutPercent, setAddPayoutPercent] = useState(100)
  const [addAllowedStatuses, setAddAllowedStatuses] = useState('')
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [selectedVendorForCapping, setSelectedVendorForCapping] = useState(null)
  const [activeStudioTab, setActiveStudioTab] = useState('canvas')
  const [showVendorDrawer, setShowVendorDrawer] = useState(false)
  const timezone = useStore((s) => s.timezone) || DEFAULT_TIMEZONE

  const {
    preset: vendorPreset,
    dateRange: vendorDateRange,
    customRange: vendorCustomRange,
    updateCustomField: updateVendorCustomField,
    handlePresetChange: handleVendorPresetChange,
    handleCustomDateApply: handleVendorCustomDateApply,
  } = useDateRangeFilter({ initialPreset: 'today', timezone })

  const vendorStatsQuery = useCampaignVendorStatsQuery(id, {
    from: vendorDateRange.from,
    to: vendorDateRange.to,
    timezone,
  })
  const vendorStats = vendorStatsQuery.data || { apiExpose: false, vendors: [] }
  const vendorStatsLoading = vendorStatsQuery.isFetching
  const loadVendorStats = useCallback(() => {
    vendorStatsQuery.refetch()
  }, [vendorStatsQuery])

  useEffect(() => {
    if (id) loadCampaign(id)
  }, [id, loadCampaign])

  useEffect(() => {
    if (typeof window === 'undefined' || window.location.hash !== '#flow') return
    const el = document.getElementById('flow')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [campaign?.id])

  const handleSaveName = async () => {
    if (!campaign || !nameDraft.trim()) return
    setSavingName(true)
    try {
      await updateCampaign(campaign.id, { name: nameDraft.trim() })
      useStore.getState().addToast('Campaign name updated', 'success')
      setEditingName(false)
    } catch {
      // toast in slice
    } finally {
      setSavingName(false)
    }
  }

  const handleSubmitTracking = async () => {
    if (!campaign || !selectedVendorForAdd) return
    setAssigningVendor(true)
    try {
      const vendorId = Number(selectedVendorForAdd)
      const currentTrackings = serializeTrackings(campaign.trackings).filter((t) => t.vendorId !== vendorId)
      if (!currentTrackings.find((t) => t.vendorId === vendorId)) {
        const vendor = vendors.find((v) => Number(v.id) === vendorId)
        currentTrackings.push({
          vendorId,
          affiliateId: null,
          active: true,
          payoutPercent: clampPayoutPercent(addPayoutPercent),
          allowedCallbackStatuses: addAllowedStatuses.trim() || vendor?.allowedCallbackStatuses?.trim() || null,
        })
        await updateCampaign(campaign.id, { trackings: currentTrackings })
        useStore.getState().addToast('Vendor assigned', 'success')
      }
      setSelectedVendorForAdd('')
      setAddPayoutPercent(100)
      setAddAllowedStatuses('')
    } finally {
      setAssigningVendor(false)
    }
  }

  const handleRemoveTracking = async (vendorId) => {
    if (!campaign) return
    const ok = window.confirm(
      'Remove this tracking assignment? The shareable link will stop working for this vendor.',
    )
    if (!ok) return
    setAssigningVendor(true)
    try {
      const newTrackings = serializeTrackings(campaign.trackings).filter((t) => t.vendorId !== Number(vendorId))
      await updateCampaign(campaign.id, { trackings: newTrackings })
      useStore.getState().addToast('Tracking removed', 'success')
    } finally {
      setAssigningVendor(false)
    }
  }

  const handleToggleTrackingActive = async (vendorId) => {
    if (!campaign) return
    setAssigningVendor(true)
    try {
      const targetVendorId = Number(vendorId)
      const currentTrackings = serializeTrackings(campaign.trackings).map((t) => ({
        ...t,
        active: t.vendorId === targetVendorId ? !t.active : t.active,
      }))
      await updateCampaign(campaign.id, { trackings: currentTrackings })
      const nowActive = currentTrackings.find((t) => t.vendorId === targetVendorId)?.active
      useStore.getState().addToast(
        nowActive ? 'Assignment activated' : 'Assignment deactivated — link will show not available',
        'success',
      )
    } finally {
      setAssigningVendor(false)
    }
  }

  const handleSavePayoutPercent = async (vendorId, nextPercent) => {
    if (!campaign) return
    const payoutPercent = clampPayoutPercent(nextPercent)
    const current = serializeTrackings(campaign.trackings)
    const existing = current.find((t) => t.vendorId === Number(vendorId))
    if (!existing || existing.payoutPercent === payoutPercent) return
    setAssigningVendor(true)
    try {
      await updateCampaign(campaign.id, {
        trackings: current.map((t) => (t.vendorId === Number(vendorId) ? { ...t, payoutPercent } : t)),
      })
      useStore.getState().addToast(`Payout set to ${payoutPercent}%`, 'success')
    } finally {
      setAssigningVendor(false)
    }
  }

  const handleSaveTrackingStatuses = async (vendorId, nextStatuses) => {
    if (!campaign) return
    const allowedCallbackStatuses = String(nextStatuses || '').trim() || null
    const current = serializeTrackings(campaign.trackings)
    const existing = current.find((t) => t.vendorId === Number(vendorId))
    if (!existing || (existing.allowedCallbackStatuses || null) === allowedCallbackStatuses) return
    setAssigningVendor(true)
    try {
      await updateCampaign(campaign.id, {
        trackings: current.map((t) => (t.vendorId === Number(vendorId) ? { ...t, allowedCallbackStatuses } : t)),
      })
      useStore.getState().addToast(
        allowedCallbackStatuses
          ? `This assignment fires on: ${allowedCallbackStatuses}`
          : 'Cleared — this assignment uses the vendor default',
        'success',
      )
    } finally {
      setAssigningVendor(false)
    }
  }

  const handleSaveVendorCapping = async (vendorId, cappingData) => {
    if (!campaign) return
    const current = serializeTrackings(campaign.trackings)
    setAssigningVendor(true)
    try {
      await updateCampaign(campaign.id, {
        trackings: current.map((t) => (t.vendorId === Number(vendorId) ? { ...t, ...cappingData } : t)),
      })
      useStore.getState().addToast('Vendor capping saved successfully', 'success')
    } finally {
      setAssigningVendor(false)
    }
  }

  const apiExpose = isApiExposeCampaign(campaign)
  const dcbApiExpose = isDcbApiExposeCampaign(campaign)
  const asiacellApiExpose = isAsiacellApiExposeCampaign(campaign)

  const downloadVendorApiGuide = (t, vendor) => {
    const vendorId = vendor?.id || t.vendor?.id
    const isOrange =
      String(campaign?.flowConfig?.flowType || campaign?.country?.code || '').toUpperCase() === 'ORANGE_BF' ||
      String(campaign?.country?.code || '').toUpperCase() === 'BF'
    let payload
    let prefix
    if (dcbApiExpose) {
      prefix = 'dcb-api-guide'
      payload = buildDcbExposeMarkdownGuide({ origin: window.location.origin, campaign, vendor, vendorId })
    } else if (asiacellApiExpose) {
      prefix = 'asiacell-api-guide'
      payload = buildAsiacellExposeMarkdownGuide({ origin: window.location.origin, campaign, vendor, vendorId })
    } else if (isOrange) {
      prefix = 'orange-bf-api-guide'
      payload = buildOrangeBfExposeMarkdownGuide({ origin: window.location.origin, campaign, vendor, vendorId })
    } else {
      prefix = 'otp-api-guide'
      payload = buildOtpExposeMarkdownGuide({ origin: window.location.origin, campaign, vendor, vendorId })
    }
    const safeName = String(vendor?.code || vendor?.name || vendorId || 'vendor')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .toLowerCase()
    downloadTextFile(`${prefix}-campaign-${campaign.id}-vendor-${safeName}.md`, payload, 'text/markdown;charset=utf-8')
    useStore.getState().addToast('API guide downloaded', 'success')
  }

  const downloadVendorHtmlScreen = async (t, vendor) => {
    const vendorId = vendor?.id || t.vendor?.id
    const urls = buildDcbExposeUrls(window.location.origin, campaign.id, vendorId)
    const safeName = String(vendor?.code || vendor?.name || vendorId || 'vendor')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .toLowerCase()
    try {
      const res = await fetch(`${urls.screenUrl}?absolute=1`)
      const html = await res.text()
      if (!res.ok) {
        useStore.getState().addToast('Could not download HTML screen', 'error')
        return
      }
      downloadTextFile(
        `dcb-billing-screen-campaign-${campaign.id}-vendor-${safeName}.html`,
        html,
        'text/html;charset=utf-8',
      )
      useStore.getState().addToast('HTML screen downloaded', 'success')
    } catch {
      useStore.getState().addToast('Could not download HTML screen', 'error')
    }
  }

  const handleToggleActive = async () => {
    if (!campaign) return
    setActivating(true)
    try {
      await updateCampaign(campaign.id, { active: !campaign.active })
      useStore.getState().addToast(campaign.active ? 'Campaign deactivated' : 'Campaign activated', 'success')
    } finally {
      setActivating(false)
    }
  }

  const activeVendors = useMemo(() => vendors.filter((v) => v.active !== false), [vendors])

  const campaignTrackings = campaign?.trackings
  const vendorTrackings = useMemo(() => {
    const seen = new Set()
    const list = []
    for (const t of campaignTrackings || []) {
      const tid = Number(t.vendor?.id ?? t.vendorId)
      if (!tid || seen.has(tid)) continue
      seen.add(tid)
      list.push({
        ...t,
        vendor: t.vendor || vendors.find((v) => Number(v.id) === tid) || { id: tid },
      })
    }
    return list
  }, [campaignTrackings, vendors])

  const vendorRows = useMemo(() => {
    const byId = new Map((vendorStats.vendors || []).map((row) => [Number(row.vendorId), row]))
    const rows = vendorTrackings.map((t) => {
      const vendorId = Number(t.vendor?.id ?? t.vendorId)
      const vendor = t.vendor || {}
      const stats = byId.get(vendorId)
      byId.delete(vendorId)
      return {
        vendorId,
        vendorName: stats?.vendorName || vendor.name || `Vendor #${vendorId}`,
        vendorCode: stats?.vendorCode || vendor.code || null,
        fireStatuses: effectiveCallbackStatuses(t.allowedCallbackStatuses, vendor),
        assignmentActive: t.active !== false,
        payoutPercent: Number(stats?.payoutPercent ?? t.payoutPercent ?? 100),
        totalClicks: stats?.totalClicks ?? 0,
        requestedApi: stats?.requestedApi ?? 0,
        verifiedApi: stats?.verifiedApi ?? 0,
        failedApi: stats?.failedApi ?? 0,
        failedVerify: stats?.failedVerify ?? stats?.pinValFailed ?? 0,
        failedSend: stats?.failedSend ?? 0,
        failedBreakdown: stats?.failedBreakdown || {},
        failedVerifyBreakdown: stats?.failedVerifyBreakdown || {},
        failedSendBreakdown: stats?.failedSendBreakdown || {},
        convPercent: stats?.convPercent ?? 0,
        pubConvPercent: stats?.pubConvPercent ?? 0,
        pinRequest: stats?.pinRequest ?? 0,
        pinSendSuccess: stats?.pinSendSuccess ?? 0,
        uniquePinSend: stats?.uniquePinSend ?? 0,
        pinValRequest: stats?.pinValRequest ?? 0,
        uniquePinValRequest: stats?.uniquePinValRequest ?? 0,
        pinValSuccess: stats?.pinValSuccess ?? 0,
        pinValFailed: stats?.pinValFailed ?? stats?.failedVerify ?? 0,
        uniquePinVal: stats?.uniquePinVal ?? 0,
        sendConversion: stats?.sendConversion ?? 0,
        advCrPercent: stats?.advCrPercent ?? 0,
        pubCrPercent: stats?.pubCrPercent ?? 0,
      }
    })
    for (const leftover of byId.values()) rows.push(leftover)
    return rows
  }, [vendorTrackings, vendorStats.vendors])

  const pinTotals = useMemo(() => sumPinColumns(vendorRows), [vendorRows])

  if (loading) {
    return (
      <AppShell>
        <div className="page-container flex items-center justify-center min-h-[50vh]">
          <p className="text-fg-muted text-sm">Loading campaign...</p>
        </div>
      </AppShell>
    )
  }

  if (error || !campaign) {
    return (
      <AppShell>
        <div className="page-container text-center py-12">
          <p className="text-fg-muted mb-4">{error || 'Campaign not found'}</p>
          <Button variant="outline" onClick={() => navigate('/markets')}>
            Back to markets
          </Button>
        </div>
      </AppShell>
    )
  }

  const previewUrl = getCampaignPreviewUrl(campaign)
  const { countryCode, operatorCode } = resolveMarketCodes(
    { countryCode: routeCountry, operatorCode: routeOperator },
    campaign,
  )
  const backToMarket = marketPath(countryCode, operatorCode)
  const canActivate = campaign.requiredComplete
  const activateBlockedReason =
    !campaign.active && !canActivate ? 'Complete the pages required by this flow first' : null
  const trackings = vendorTrackings

  const pageActions = (
    <div className="flex items-center gap-2">
      <div className="flex items-center bg-bg-base p-0.5 rounded-lg border border-border mr-2">
        <button
          type="button"
          onClick={() => setActiveStudioTab('canvas')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
            activeStudioTab === 'canvas'
              ? 'bg-accent text-accent-fg shadow-xs'
              : 'text-fg-muted hover:text-fg hover:bg-bg-subtle'
          }`}
        >
          Flow Canvas
        </button>
        <button
          type="button"
          onClick={() => setActiveStudioTab('vendors')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
            activeStudioTab === 'vendors'
              ? 'bg-accent text-accent-fg shadow-xs'
              : 'text-fg-muted hover:text-fg hover:bg-bg-subtle'
          }`}
        >
          Vendor Stats {trackings.length > 0 && `(${trackings.length})`}
        </button>
      </div>

      <Button variant="outline" size="sm" onClick={() => setShowVendorModal(true)}>
        <Store className="w-4 h-4" />
        Vendors
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setShowCappingModal(true)}
        className={campaign?.cappingEnabled ? 'border-accent text-accent font-medium' : ''}
        title="Offer Capping & Traffic Fallback"
      >
        <SlidersHorizontal className="w-4 h-4" />
        Capping
        {campaign?.cappingEnabled && <span className="w-1.5 h-1.5 rounded-full bg-accent" />}
      </Button>
      <Button variant="outline" size="sm" onClick={() => setShowApiConfig(true)}>
        <Settings className="w-4 h-4" />
        API
      </Button>
      <Button variant="outline" size="sm" onClick={() => navigate(`/analytics?campaignId=${campaign.id}`)}>
        <FileText className="w-4 h-4" />
        Logs
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => window.open(previewUrl, '_blank')}
        title="Open live funnel preview"
      >
        <ExternalLink className="w-4 h-4" />
        Preview
      </Button>
    </div>
  )

  return (
    <AppShell actions={pageActions}>
      <div className="flex flex-col min-h-screen bg-bg-canvas overflow-y-auto">
        <div className="px-4 py-2.5 bg-bg-elevated border-b border-border flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(backToMarket)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-fg-muted hover:text-fg transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back</span>
            </button>
            <div className="h-4 w-px bg-border hidden sm:block" />
            <div className="min-w-0">
              <p className="text-[11px] text-fg-subtle truncate">
                <Link to="/markets" className="hover:text-fg">
                  Markets
                </Link>
                {' / '}
                <Link to={backToMarket} className="hover:text-fg font-medium">
                  {campaign.country} / {campaign.operator}
                </Link>
              </p>
              <div className="flex items-center gap-2">
                {editingName ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      className="max-w-xs text-xs py-1"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveName()
                        if (e.key === 'Escape') {
                          setNameDraft(campaign.name || '')
                          setEditingName(false)
                        }
                      }}
                    />
                    <Button
                      variant="primary"
                      size="xs"
                      onClick={handleSaveName}
                      disabled={savingName || !nameDraft.trim()}
                    >
                      {savingName ? 'Saving...' : 'Save'}
                    </Button>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => {
                        setNameDraft(campaign.name || '')
                        setEditingName(false)
                      }}
                      disabled={savingName}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <>
                    <h1 className="text-sm font-bold text-fg truncate">{campaign.name}</h1>
                    <button
                      type="button"
                      className="p-1 text-fg-muted hover:text-accent rounded hover:bg-bg-subtle transition-colors"
                      title="Edit campaign name"
                      onClick={() => {
                        setNameDraft(campaign.name || '')
                        setEditingName(true)
                      }}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className={`badge ${campaign.active ? 'badge-success' : 'badge-muted'}`}>
              {campaign.active ? 'Active' : 'Draft'}
            </span>
            {!canActivate && !campaign.active && (
              <span className="text-[11px] text-warning flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                Pages incomplete
              </span>
            )}
            <div className="flex items-center gap-2">
              <span className="text-xs text-fg-muted hidden sm:inline">
                {campaign.active ? 'Live' : 'Offline'}
              </span>
              <StatusToggle
                active={!!campaign.active}
                onToggle={handleToggleActive}
                disabled={!campaign.active && !canActivate}
                loading={activating}
                label={campaign.active ? 'Deactivate campaign' : 'Activate campaign'}
                title={activateBlockedReason || (campaign.active ? 'Deactivate' : 'Activate')}
              />
            </div>
          </div>
        </div>

        <div className="flex-1 relative flex flex-col overflow-y-auto bg-dot-grid p-4 sm:p-6 pb-20">
          {activeStudioTab === 'canvas' ? (
            <div id="flow" className="flex-1 w-full relative">
              <CampaignFlowBuilder
                campaignId={campaign.id}
                countryCode={countryCode}
                operatorCode={operatorCode}
                embeddedStudio
              />
              <div className="flex justify-center mt-2 mb-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowVendorDrawer((prev) => {
                      const next = !prev
                      if (next) {
                        setTimeout(() => {
                          document
                            .getElementById('vendor-stats-section')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        }, 50)
                      }
                      return next
                    })
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-bg-elevated/95 backdrop-blur shadow-md text-xs font-semibold text-fg hover:border-accent hover:bg-bg-subtle transition-all cursor-pointer"
                >
                  <Store className="w-4 h-4 text-accent" />
                  <span>{showVendorDrawer ? 'Hide Vendor Stats' : 'Vendor Stats & Traffic'}</span>
                  {trackings.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-accent-muted text-accent text-[10px]">
                      {trackings.length}
                    </span>
                  )}
                </button>
              </div>
            </div>
          ) : null}

          {(activeStudioTab === 'vendors' || showVendorDrawer) && (
            <VendorStatsPanel
              activeStudioTab={activeStudioTab}
              showVendorDrawer={showVendorDrawer}
              onCloseDrawer={() => setShowVendorDrawer(false)}
              apiExpose={apiExpose}
              vendorPreset={vendorPreset}
              handleVendorPresetChange={handleVendorPresetChange}
              vendorCustomRange={vendorCustomRange}
              updateVendorCustomField={updateVendorCustomField}
              handleVendorCustomDateApply={handleVendorCustomDateApply}
              vendorStatsLoading={vendorStatsLoading}
              loadVendorStats={loadVendorStats}
              onOpenVendorModal={() => setShowVendorModal(true)}
              vendorRows={vendorRows}
              pinTotals={pinTotals}
            />
          )}
        </div>
      </div>

      <CampaignVendorsModal
        isOpen={showVendorModal}
        onClose={() => setShowVendorModal(false)}
        campaign={campaign}
        vendors={vendors}
        activeVendors={activeVendors}
        trackings={trackings}
        selectedVendorForAdd={selectedVendorForAdd}
        setSelectedVendorForAdd={setSelectedVendorForAdd}
        addPayoutPercent={addPayoutPercent}
        setAddPayoutPercent={setAddPayoutPercent}
        addAllowedStatuses={addAllowedStatuses}
        setAddAllowedStatuses={setAddAllowedStatuses}
        assigningVendor={assigningVendor}
        handleSubmitTracking={handleSubmitTracking}
        handleRemoveTracking={handleRemoveTracking}
        handleToggleTrackingActive={handleToggleTrackingActive}
        handleSavePayoutPercent={handleSavePayoutPercent}
        handleSaveTrackingStatuses={handleSaveTrackingStatuses}
        setSelectedVendorForCapping={setSelectedVendorForCapping}
        apiExpose={apiExpose}
        dcbApiExpose={dcbApiExpose}
        asiacellApiExpose={asiacellApiExpose}
        downloadVendorApiGuide={downloadVendorApiGuide}
        downloadVendorHtmlScreen={downloadVendorHtmlScreen}
        copiedId={copiedId}
        copyTracking={copyTracking}
      />

      <CampaignApiConfigModal
        isOpen={showApiConfig}
        onClose={() => setShowApiConfig(false)}
        campaignId={campaign.id}
        campaign={campaign}
      />

      <CampaignCappingModal
        isOpen={showCappingModal}
        onClose={() => setShowCappingModal(false)}
        campaignId={campaign.id}
      />

      <VendorCappingModal
        isOpen={Boolean(selectedVendorForCapping)}
        onClose={() => setSelectedVendorForCapping(null)}
        vendor={selectedVendorForCapping?.vendor}
        tracking={selectedVendorForCapping?.tracking}
        campaign={campaign}
        onSave={handleSaveVendorCapping}
      />
    </AppShell>
  )
}

export default memo(CampaignDetailPage)
