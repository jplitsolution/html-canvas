import { Eye, ScanSearch, Zap } from 'lucide-react'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { formatDate } from '../../utils/date'
import { DelayedChecksubBadge } from './DelayedChecksubBadge'
import { POSTBACKS_PAGE_SIZE, operatorStatusBadge, statusBadge } from './postbackHelpers'

export function PostbacksTableCard({
  loading,
  items,
  total,
  page,
  totalPages,
  setPage,
  setCampaignId,
  setSearchParams,
  checksubingId,
  handleRunChecksubNow,
  firingId,
  fireVendorPostback,
  navigate,
}) {
  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-slate-100 bg-slate-50/50 text-xs text-slate-600">
        <div className="font-medium">
          {loading && !items.length ? (
            'Loading postbacks…'
          ) : total > 0 ? (
            <>
              Showing{' '}
              <span className="font-semibold text-slate-900">
                {(page - 1) * POSTBACKS_PAGE_SIZE + 1}–{Math.min(page * POSTBACKS_PAGE_SIZE, total)}
              </span>{' '}
              of <span className="font-semibold text-blue-600">{total}</span> postbacks
            </>
          ) : (
            '0 postbacks'
          )}
        </div>
        {total > 0 ? (
          <div className="text-slate-500">
            Page <span className="font-semibold text-slate-800">{page}</span> of{' '}
            <span className="font-semibold text-slate-800">{totalPages}</span>
          </div>
        ) : null}
      </div>

      {loading && !items.length ? (
        <div className="p-10 text-center text-sm text-slate-500">Loading…</div>
      ) : !items.length ? (
        <EmptyState
          title="No postbacks yet"
          description="Rows appear when the operator hits /api/flow/callback, or when a funnel subscribe click queues pending."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-slate-100 bg-slate-50/50">
                <th className="px-5 py-3 font-medium">Created</th>
                <th className="px-3 py-3 font-medium">Offer</th>
                <th className="px-3 py-3 font-medium">MSISDN</th>
                <th className="px-3 py-3 font-medium">Callback</th>
                <th className="px-3 py-3 font-medium">Charge Amount</th>
                <th className="px-3 py-3 font-medium">Charge Status</th>
                <th className="px-3 py-3 font-medium">30m Check</th>
                <th className="px-3 py-3 font-medium">Postback</th>
                <th className="px-3 py-3 font-medium">Vendor</th>
                <th className="px-3 py-3 font-medium">Click ID</th>
                <th className="px-3 py-3 font-medium">RCID</th>
                <th className="px-3 py-3 font-medium">Campid</th>
                <th className="px-3 py-3 font-medium text-right"> </th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-slate-50 hover:bg-blue-50/35 cursor-pointer"
                  onClick={() => navigate(`/postbacks/${row.id}`)}
                >
                  <td className="px-5 py-3 text-slate-600 whitespace-nowrap">{formatDate(row.createdAt)}</td>
                  <td
                    className="px-3 py-3"
                    title={row.campaignId ? 'Click to filter by this offer' : ''}
                    onClick={(e) => {
                      if (row.campaignId) {
                        e.stopPropagation()
                        const cidStr = String(row.campaignId)
                        setCampaignId(cidStr)
                        setPage(1)
                        setSearchParams((prev) => {
                          const next = new URLSearchParams(prev)
                          next.set('campaignId', cidStr)
                          return next
                        })
                      }
                    }}
                  >
                    <div
                      className={`font-medium text-xs text-slate-900 truncate max-w-[140px] ${
                        row.campaignId ? 'hover:text-blue-600 transition-colors' : ''
                      }`}
                      title={row.campaignName || (row.campaignId ? `Campaign #${row.campaignId}` : '')}
                    >
                      {row.campaignName || (row.campaignId ? `Campaign #${row.campaignId}` : '—')}
                    </div>
                    {row.offerCode || row.trackingCampid ? (
                      <div
                        className="text-[11px] text-slate-400 font-mono truncate max-w-[140px]"
                        title={row.offerCode || row.trackingCampid || ''}
                      >
                        {row.offerCode || row.trackingCampid}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-slate-800">{row.msisdn || '—'}</td>
                  <td className="px-3 py-3">
                    <span className={operatorStatusBadge(row.operatorStatus)}>
                      {row.operatorStatus || '—'}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-slate-800 whitespace-nowrap">
                    {row.chargeAmount != null && row.chargeAmount !== '' ? row.chargeAmount : '—'}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    {row.chargeStatus != null && row.chargeStatus !== '' ? (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-mono font-medium ${
                          String(row.chargeStatus) === '0'
                            ? 'bg-emerald-50 text-emerald-700'
                            : String(row.chargeStatus) === '-1'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {row.chargeStatus}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <DelayedChecksubBadge
                      status={row.delayedChecksubStatus}
                      outcome={row.delayedChecksubOutcome}
                    />
                  </td>
                  <td className="px-3 py-3">
                    <span className={statusBadge(row.status)}>{row.status}</span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="text-slate-800">{row.vendorName || '—'}</div>
                    {row.vendorCode ? (
                      <div className="text-[11px] text-slate-400 font-mono">{row.vendorCode}</div>
                    ) : null}
                  </td>
                  <td
                    className="px-3 py-3 font-mono text-[11px] text-slate-800 max-w-[160px] truncate"
                    title={row.clickId || ''}
                  >
                    {row.clickId || '—'}
                  </td>
                  <td
                    className="px-3 py-3 font-mono text-[11px] text-slate-800 max-w-[180px] truncate"
                    title={row.rcid || ''}
                  >
                    {row.rcid || '—'}
                  </td>
                  <td className="px-3 py-3 font-mono text-[11px] text-slate-600">{row.campid || '—'}</td>
                  <td className="px-3 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        title="Run checksub now (verify subscription status with partner)"
                        disabled={checksubingId === row.id}
                        onClick={(e) => handleRunChecksubNow(row, e)}
                      >
                        <ScanSearch
                          className={`w-4 h-4 ${checksubingId === row.id ? 'animate-pulse text-blue-600' : 'text-slate-400'}`}
                        />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        title="Fire vendor postback"
                        disabled={firingId === row.id}
                        onClick={(e) => fireVendorPostback(row, e)}
                      >
                        <Zap className={`w-4 h-4 ${firingId === row.id ? 'animate-pulse' : ''}`} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/postbacks/${row.id}`)
                        }}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {total > 0 ? (
        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 text-sm text-slate-600">
          <span>
            Page {page} of {totalPages} · {total} total
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
