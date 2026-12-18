import { Calendar, RefreshCw, Store } from 'lucide-react'
import Button from '../../components/ui/Button'
import DatePresetBar from '../../components/ui/DatePresetBar'
import FailedBreakdownBadge from './FailedBreakdownBadge'
import { PIN_COLUMNS, VENDOR_DATE_PRESETS } from './vendorStatsHelpers'

export function VendorStatsPanel({
  activeStudioTab,
  showVendorDrawer,
  onCloseDrawer,
  apiExpose,
  vendorPreset,
  handleVendorPresetChange,
  vendorCustomRange,
  updateVendorCustomField,
  handleVendorCustomDateApply,
  vendorStatsLoading,
  loadVendorStats,
  onOpenVendorModal,
  vendorRows,
  pinTotals,
}) {
  return (
    <div
      id="vendor-stats-section"
      className={`surface-card overflow-hidden transition-all duration-300 flex flex-col rounded-2xl border border-border shadow-lg ${
        activeStudioTab === 'vendors' ? 'flex-1 min-h-0' : 'mt-2 shrink-0'
      }`}
    >
      <div className="px-4 py-3 border-b border-border bg-bg-elevated flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-fg">Vendor Traffic & Postbacks</h2>
            {showVendorDrawer && activeStudioTab === 'canvas' && (
              <button
                type="button"
                onClick={onCloseDrawer}
                className="text-xs text-fg-muted hover:text-fg underline ml-2 cursor-pointer"
              >
                Close
              </button>
            )}
          </div>
          <p className="text-[11px] text-fg-muted mt-0.5">
            {apiExpose
              ? 'PIN send and PIN validate legs, with unique MSISDN per leg.'
              : 'Clicks from landings. Conv % is matched operator callbacks ÷ clicks.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <DatePresetBar
            presets={VENDOR_DATE_PRESETS}
            preset={vendorPreset}
            onPresetChange={handleVendorPresetChange}
            showCustomInputs={false}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={loadVendorStats}
            disabled={vendorStatsLoading}
            title="Refresh vendor stats"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${vendorStatsLoading ? 'animate-spin' : ''}`} />
          </Button>
          <Button variant="outline" size="sm" onClick={onOpenVendorModal}>
            <Store className="w-4 h-4" />
            Manage
          </Button>
        </div>
      </div>

      {vendorPreset === 'custom' && (
        <div className="px-4 py-2.5 bg-bg-muted/40 border-b border-border flex flex-wrap items-center gap-3 shrink-0 animate-fade-in">
          <Calendar className="w-4 h-4 text-accent" />
          <span className="text-xs font-medium text-fg">Custom Range:</span>
          <input
            type="date"
            value={vendorCustomRange.from}
            onChange={(e) => updateVendorCustomField('from', e.target.value)}
            className="px-2.5 py-1 text-xs rounded-lg border border-border bg-bg-base text-fg focus:outline-none focus:border-accent"
          />
          <span className="text-xs text-fg-muted">to</span>
          <input
            type="date"
            value={vendorCustomRange.to}
            onChange={(e) => updateVendorCustomField('to', e.target.value)}
            className="px-2.5 py-1 text-xs rounded-lg border border-border bg-bg-base text-fg focus:outline-none focus:border-accent"
          />
          <Button size="xs" variant="primary" onClick={handleVendorCustomDateApply}>
            Apply
          </Button>
        </div>
      )}

      <div className="flex-1 overflow-auto min-h-0">
        {vendorStatsLoading && vendorRows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-fg-muted">Loading vendor stats…</p>
        ) : vendorRows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-fg-muted">
            No vendors assigned.{' '}
            <button type="button" className="text-accent hover:underline" onClick={onOpenVendorModal}>
              Assign a vendor
            </button>
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="col-text">Vendor</th>
                  {apiExpose ? (
                    <>
                      <th className="col-num">Cut</th>
                      {PIN_COLUMNS.map((col) => (
                        <th key={col.key} className={`col-num ${col.tint || ''}`} title={col.hint}>
                          {col.label}
                        </th>
                      ))}
                      <th className="col-num" title="Pin_Val success ÷ Pin request">
                        Adv CR
                      </th>
                      <th className="col-num" title="Send conversion ÷ Pin request">
                        Pub CR
                      </th>
                    </>
                  ) : (
                    <>
                      <th className="col-num">Total clicks</th>
                      <th className="col-num">Conv %</th>
                      <th className="col-num">Pub conv %</th>
                      <th
                        className="col-num bg-danger-muted/30"
                        title="Failed OTP / API requests with reason breakdown"
                      >
                        Failed API
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {vendorRows.map((row) => (
                  <tr key={row.vendorId} className={row.assignmentActive === false ? 'opacity-70' : ''}>
                    <td className="col-text">
                      <p className="font-medium text-fg">{row.vendorName}</p>
                      {row.vendorCode ? (
                        <p className="text-[11px] text-fg-muted font-mono">{row.vendorCode}</p>
                      ) : null}
                      {row.fireStatuses ? (
                        <p
                          className="text-[11px] text-fg-subtle mt-0.5 font-mono truncate"
                          title={row.fireStatuses}
                        >
                          Postback: {row.fireStatuses}
                        </p>
                      ) : null}
                    </td>
                    {apiExpose ? (
                      <>
                        <td className="col-num text-fg-muted">{100 - Number(row.payoutPercent ?? 100)}%</td>
                        {PIN_COLUMNS.map((col) => (
                          <td key={col.key} className={`col-num ${col.tint || ''}`}>
                            {col.key === 'failedVerify' ? (
                              <FailedBreakdownBadge
                                count={row.failedVerify ?? row.pinValFailed ?? 0}
                                breakdown={row.failedVerifyBreakdown || row.failedBreakdown}
                              />
                            ) : (
                              row[col.key] ?? 0
                            )}
                          </td>
                        ))}
                        <td className="col-num">{Number(row.advCrPercent || 0).toFixed(1)}%</td>
                        <td className="col-num">{Number(row.pubCrPercent || 0).toFixed(1)}%</td>
                      </>
                    ) : (
                      <>
                        <td className="col-num">{row.totalClicks ?? 0}</td>
                        <td className="col-num">{Number(row.convPercent || 0).toFixed(1)}%</td>
                        <td className="col-num">{Number(row.pubConvPercent || 0).toFixed(1)}%</td>
                        <td className="col-num bg-danger-muted/30">
                          <FailedBreakdownBadge count={row.failedApi ?? 0} breakdown={row.failedBreakdown} />
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
              {apiExpose && vendorRows.length > 1 && (
                <tfoot>
                  <tr className="bg-bg-subtle font-medium">
                    <td className="col-text">Total</td>
                    <td className="col-num text-fg-muted">–</td>
                    {PIN_COLUMNS.map((col) => (
                      <td key={col.key} className={`col-num ${col.tint || ''}`}>
                        {col.key === 'failedVerify' ? (
                          <FailedBreakdownBadge
                            count={pinTotals.failedVerify ?? 0}
                            breakdown={pinTotals.failedVerifyBreakdown}
                          />
                        ) : (
                          pinTotals[col.key]
                        )}
                      </td>
                    ))}
                    <td className="col-num">{pinTotals.advCrPercent.toFixed(1)}%</td>
                    <td className="col-num">{pinTotals.pubCrPercent.toFixed(1)}%</td>
                  </tr>
                </tfoot>
              )}
              {!apiExpose && vendorRows.length > 1 && (
                <tfoot>
                  <tr className="bg-bg-subtle font-medium">
                    <td className="col-text">Total</td>
                    <td className="col-num">
                      {vendorRows.reduce((sum, r) => sum + (Number(r.totalClicks) || 0), 0)}
                    </td>
                    <td className="col-num">–</td>
                    <td className="col-num">–</td>
                    <td className="col-num bg-danger-muted/30">
                      <FailedBreakdownBadge
                        count={vendorRows.reduce((sum, r) => sum + (Number(r.failedApi) || 0), 0)}
                        breakdown={pinTotals.failedBreakdown}
                      />
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
