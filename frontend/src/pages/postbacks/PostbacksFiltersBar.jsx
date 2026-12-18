import { FileDown, Filter, RotateCcw, Search, XCircle } from 'lucide-react'
import Button from '../../components/ui/Button'
import SearchableSelect from '../../components/ui/SearchableSelect'
import { DATE_PRESETS } from '../../utils/date'

export function PostbacksFiltersBar({
  dateRange,
  updateDateField,
  country,
  availableCountries,
  handleCountryChange,
  operator,
  availableOperators,
  handleOperatorChange,
  campaignId,
  setCampaignId,
  campaignOptions,
  vendorId,
  setVendorId,
  vendorOptions,
  statuses,
  setStatuses,
  postbackStatusOptions,
  checksubStatuses,
  setChecksubStatuses,
  checksubStatusOptions,
  operatorStatus,
  setOperatorStatus,
  campid,
  setCampid,
  campidDraft,
  setCampidDraft,
  q,
  setQ,
  searchDraft,
  setSearchDraft,
  datePreset,
  applyDatePreset,
  exporting,
  exportLogs,
  logsQuery,
  navigate,
  writeSearch,
  setSearchParams,
  setPage,
  load,
  handleResetFilters,
  campaigns,
  vendors,
}) {
  const hasActiveFilters = Boolean(
    campaignId ||
      vendorId ||
      country ||
      operator ||
      operatorStatus ||
      statuses.length ||
      checksubStatuses.length ||
      q ||
      campid ||
      datePreset !== 'today',
  )

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3.5">
      <div className="flex flex-wrap items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-2">
          <label htmlFor="filter-from-date" className="text-sm font-medium text-slate-700 whitespace-nowrap">
            From:
          </label>
          <input
            id="filter-from-date"
            type="date"
            value={dateRange.from || ''}
            onChange={(e) => updateDateField('from', e.target.value)}
            className="h-[38px] border border-slate-300 rounded-md px-3 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs transition-colors"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="filter-to-date" className="text-sm font-medium text-slate-700 whitespace-nowrap">
            To:
          </label>
          <input
            id="filter-to-date"
            type="date"
            value={dateRange.to || ''}
            onChange={(e) => updateDateField('to', e.target.value)}
            className="h-[38px] border border-slate-300 rounded-md px-3 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs transition-colors"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="filter-country" className="text-sm font-medium text-slate-700 whitespace-nowrap">
            Country:
          </label>
          <select
            id="filter-country"
            value={country}
            onChange={(e) => handleCountryChange(e.target.value)}
            className="h-[38px] max-w-[180px] border border-slate-300 rounded-md px-3 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs"
          >
            <option value="">All countries</option>
            {availableCountries.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name} ({item.code})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="filter-operator" className="text-sm font-medium text-slate-700 whitespace-nowrap">
            Operator:
          </label>
          <select
            id="filter-operator"
            value={operator}
            onChange={(e) => handleOperatorChange(e.target.value)}
            className="h-[38px] max-w-[180px] border border-slate-300 rounded-md px-3 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs"
          >
            <option value="">All operators</option>
            {availableOperators.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <div className="w-56 min-w-[190px]">
          <SearchableSelect
            value={campaignId}
            onChange={(val) => {
              setCampaignId(val)
              setPage(1)
              setSearchParams((prev) => {
                const next = new URLSearchParams(prev)
                if (!val) {
                  next.delete('campaignId')
                  next.delete('offer')
                } else {
                  next.set('campaignId', val)
                }
                return next
              })
            }}
            options={campaignOptions}
            placeholder="All offers / campaigns"
            allOptionLabel="All offers / campaigns"
            searchPlaceholder="Search campaign..."
          />
        </div>

        <div className="w-48 min-w-[160px]">
          <SearchableSelect
            value={vendorId}
            onChange={(val) => {
              setVendorId(val)
              setPage(1)
              setSearchParams((prev) => {
                const next = new URLSearchParams(prev)
                if (!val) next.delete('vendorId')
                else next.set('vendorId', val)
                return next
              })
            }}
            options={vendorOptions}
            placeholder="All Vendors"
            allOptionLabel="All Vendors"
            searchPlaceholder="Search vendor..."
          />
        </div>

        <div className="w-52 min-w-[180px]">
          <SearchableSelect
            multiple
            value={statuses}
            onChange={(vals) => {
              const next = Array.isArray(vals) ? vals : []
              setStatuses(next)
              setPage(1)
              writeSearch((params) => {
                if (!next.length) params.delete('status')
                else params.set('status', next.join(','))
              })
            }}
            options={postbackStatusOptions}
            placeholder="Postback status"
            allOptionLabel="All postback statuses"
            searchPlaceholder="Search status..."
          />
        </div>

        <div className="w-56 min-w-[200px]">
          <SearchableSelect
            multiple
            value={checksubStatuses}
            onChange={(vals) => {
              const next = Array.isArray(vals) ? vals : []
              setChecksubStatuses(next)
              setPage(1)
              writeSearch((params) => {
                if (!next.length) params.delete('checksubStatus')
                else params.set('checksubStatus', next.join(','))
              })
            }}
            options={checksubStatusOptions}
            placeholder="30m CheckSub status"
            allOptionLabel="All 30m statuses"
            searchPlaceholder="Search 30m status..."
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="filter-campid" className="text-sm font-medium text-slate-700 whitespace-nowrap">
            Campid:
          </label>
          <input
            id="filter-campid"
            type="text"
            value={campidDraft}
            placeholder="Search campid"
            onChange={(e) => setCampidDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              const next = e.currentTarget.value.trim()
              setPage(1)
              setCampid(next)
              writeSearch((params) => {
                if (next) params.set('campid', next)
                else params.delete('campid')
              })
            }}
            className="h-[38px] w-40 border border-slate-300 rounded-md px-3 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            const next = campidDraft.trim()
            setPage(1)
            setCampid(next)
            writeSearch((params) => {
              if (next) params.set('campid', next)
              else params.delete('campid')
            })
            if (next === campid) load()
          }}
          className="h-[38px] bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 rounded-md shadow-sm text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0"
        >
          <Filter className="w-4 h-4" />
          Filter
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="h-[38px] text-slate-600 text-xs sm:text-sm px-3.5 border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer flex items-center gap-1.5 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-medium text-slate-400 mr-1">Quick:</span>
          {DATE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyDatePreset(preset.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border cursor-pointer ${
                datePreset === preset.id
                  ? 'bg-blue-50 text-blue-800 border-blue-300 font-semibold shadow-2xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={exportLogs}
            disabled={exporting || !dateRange.from || !dateRange.to}
          >
            <FileDown className={`w-4 h-4 ${exporting ? 'animate-pulse' : ''}`} />
            {exporting ? 'Exporting…' : 'Export logs'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate(logsQuery())}>
            View detailed logs
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {campaignId ? (
            <button
              type="button"
              onClick={() => {
                setCampaignId('')
                setPage(1)
                setSearchParams((prev) => {
                  const next = new URLSearchParams(prev)
                  next.delete('campaignId')
                  next.delete('offer')
                  return next
                })
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-50 text-blue-800 border border-blue-200 flex items-center gap-1.5 cursor-pointer"
            >
              <span>
                Clear offer:{' '}
                {campaigns.find((c) => String(c.id) === String(campaignId))?.name || `#${campaignId}`}
              </span>
              <XCircle className="w-3.5 h-3.5 opacity-70 hover:opacity-100" />
            </button>
          ) : null}

          {vendorId ? (
            <button
              type="button"
              onClick={() => {
                setVendorId('')
                setPage(1)
                setSearchParams((prev) => {
                  const next = new URLSearchParams(prev)
                  next.delete('vendorId')
                  return next
                })
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1.5 cursor-pointer"
            >
              <span>
                Clear vendor: {vendors.find((v) => String(v.id) === String(vendorId))?.name || `#${vendorId}`}
              </span>
              <XCircle className="w-3.5 h-3.5 opacity-70 hover:opacity-100" />
            </button>
          ) : null}

          {operatorStatus ? (
            <button
              type="button"
              onClick={() => {
                setOperatorStatus('')
                setPage(1)
                setSearchParams((prev) => {
                  const next = new URLSearchParams(prev)
                  next.delete('operatorStatus')
                  return next
                })
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5 cursor-pointer"
            >
              <span>Clear operator status: {operatorStatus}</span>
              <XCircle className="w-3.5 h-3.5 opacity-70 hover:opacity-100" />
            </button>
          ) : null}
        </div>

        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            setQ(searchDraft.trim())
            setPage(1)
          }}
        >
          <div className="relative flex items-center">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              className="h-[36px] pl-8 pr-3 text-sm border border-slate-200 rounded-lg bg-white w-60 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              placeholder="msisdn / click / rcid / camp / offer"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
            />
          </div>
          <Button type="submit" variant="outline" size="sm" className="h-[36px]">
            Search
          </Button>
        </form>
      </div>
    </div>
  )
}
