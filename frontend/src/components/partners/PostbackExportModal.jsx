import { memo, useState } from 'react'
import Modal from '../common/Modal'
import Button from '../ui/Button'

const TYPE_OPTIONS = [
  {
    id: 'conversions',
    label: 'Conversions',
    hint: 'Postbacks created in the selected dates. Same rows as the Postbacks list.',
  },
  {
    id: 'callbacks',
    label: 'Callbacks',
    hint: 'Callback and vendor-fire hits in this range, including later activity on older numbers.',
  },
  {
    id: 'full',
    label: 'Full activity',
    hint: 'Conversions in range plus later callbacks on older numbers.',
  },
]

const ROW_OPTIONS = [
  {
    id: 'numbers',
    label: 'One row per phone number',
    hint: 'Shows each phone number once with its latest status.',
  },
  {
    id: 'hits',
    label: 'One row per callback / vendor event',
    hint: 'Shows every operator callback and vendor call as its own row.',
  },
  {
    id: 'msisdn',
    label: 'Phone numbers only',
    hint: 'Exports unique phone numbers in a single column.',
  },
]

const NUMBER_COLUMNS = [
  { id: 'msisdn', label: 'Phone Number (MSISDN)', hint: 'Normalized user phone number' },
  { id: 'queued', label: 'Conversion Created?', hint: 'YES/NO — saved in postback queue' },
  { id: 'queued_at', label: 'Conversion Created Time', hint: 'When conversion was saved' },
  { id: 'status', label: 'Conversion Status', hint: 'pending, received, sent, failed, skipped' },
  {
    id: 'billing_received',
    label: 'Operator Callback Received?',
    hint: 'YES/NO — callback arrived from operator',
  },
  {
    id: 'operator_status',
    label: 'Operator Callback Status',
    hint: 'Status from operator (e.g. active, PARKING, grace)',
  },
  {
    id: 'billing_received_at',
    label: 'Operator Callback Time',
    hint: 'When latest callback arrived',
  },
  {
    id: 'charge_amount',
    label: 'Charge Amount',
    hint: 'Charge amount from operator callback',
  },
  {
    id: 'charge_status',
    label: 'Charge Status',
    hint: 'Charge status code from operator callback',
  },
  {
    id: 'delayed_checksub',
    label: '30m Check',
    hint: '30-minute subscription check result',
  },
  { id: 'vendor_fired', label: 'Sent to Vendor?', hint: 'YES/NO — vendor call attempted' },
  {
    id: 'vendor_fire_status',
    label: 'Vendor Delivery Status',
    hint: 'sent, failed, skipped, pending, none',
  },
  { id: 'vendor_fired_at', label: 'Sent to Vendor Time', hint: 'When vendor URL was called' },
  { id: 'vendor_http', label: 'Vendor HTTP Code', hint: 'Response code (200, 404, 500)' },
  { id: 'vendor_name', label: 'Vendor Name', hint: 'Partner / vendor display name' },
  { id: 'vendor_code', label: 'Vendor Code', hint: 'Short vendor code (vid)' },
  { id: 'campaign', label: 'Campaign Name', hint: 'Name of the campaign' },
  { id: 'click_id', label: 'Vendor Click ID', hint: 'Click ID from the ad network' },
  { id: 'rcid', label: 'Reference ID (RCID)', hint: 'Return / reference click ID' },
  { id: 'campid', label: 'Vendor Campaign ID', hint: 'External campid from network' },
  {
    id: 'tracking_campid',
    label: 'Internal Campaign ID',
    hint: 'Our tracking ID (e.g. BF-OBF-11)',
  },
  { id: 'visit_id', label: 'Visit ID', hint: 'Internal visit record ID' },
  { id: 'postback_id', label: 'Conversion ID', hint: 'Internal postback record ID' },
  { id: 'outcome', label: 'Final Result', hint: 'Short code (complete, waiting, etc.)' },
  { id: 'verdict', label: 'Result Explanation', hint: 'Full readable reason sentence' },
  {
    id: 'cg_url',
    label: 'Fail Redirect URL (CG)',
    hint: 'Page user hit if number lookup failed',
  },
  { id: 'he_error', label: 'Number Detection Error', hint: 'Why phone number lookup failed' },
  { id: 'msisdn_received', label: 'Phone Number Found?', hint: 'YES/NO — valid number found' },
  {
    id: 'unmatched',
    label: 'Unmatched Callback?',
    hint: 'YES/NO — callback matched no click',
  },
]

const NUMBER_COLUMN_GROUPS = [
  { label: 'User & Phone', ids: ['msisdn', 'msisdn_received', 'cg_url', 'he_error'] },
  { label: 'Campaign & Vendor', ids: ['campaign', 'vendor_name', 'vendor_code'] },
  { label: 'Conversion / Queue', ids: ['postback_id', 'queued', 'queued_at', 'status'] },
  {
    label: 'Operator Callback',
    ids: [
      'billing_received',
      'operator_status',
      'billing_received_at',
      'charge_amount',
      'charge_status',
      'delayed_checksub',
      'unmatched',
    ],
  },
  {
    label: 'Sent to Vendor',
    ids: ['vendor_fired', 'vendor_fire_status', 'vendor_fired_at', 'vendor_http'],
  },
  {
    label: 'Tracking IDs',
    ids: ['click_id', 'rcid', 'campid', 'tracking_campid', 'visit_id'],
  },
  { label: 'Final Result', ids: ['outcome', 'verdict'] },
]

const HIT_COLUMNS = [
  { id: 'at', label: 'Event Time', hint: 'When callback or vendor call happened' },
  { id: 'call_type', label: 'Event Type', hint: 'Operator callback or vendor call' },
  { id: 'status', label: 'Event Status', hint: 'Short status label' },
  { id: 'ok', label: 'Succeeded?', hint: 'YES/NO — request succeeded' },
  { id: 'msisdn', label: 'Phone Number (MSISDN)', hint: 'User phone number' },
  { id: 'campaign_id', label: 'Campaign ID', hint: 'Internal campaign ID' },
  { id: 'click_id', label: 'Vendor Click ID', hint: 'Click ID from the ad network' },
  { id: 'rcid', label: 'Reference ID (RCID)', hint: 'Return / reference click ID' },
  { id: 'visit_id', label: 'Visit ID', hint: 'Internal visit record ID' },
  { id: 'http', label: 'HTTP Code', hint: 'Response code (200, 404, 500)' },
  { id: 'url', label: 'Request URL', hint: 'URL that was called' },
  { id: 'reason', label: 'Reason / Note', hint: 'Callback status or failure note' },
  {
    id: 'unmatched',
    label: 'Unmatched Callback?',
    hint: 'YES/NO — matched no click',
  },
]

const HIT_COLUMN_GROUPS = [
  {
    label: 'Event Details',
    ids: ['at', 'call_type', 'status', 'ok', 'reason', 'unmatched'],
  },
  {
    label: 'Phone & Tracking',
    ids: ['msisdn', 'campaign_id', 'click_id', 'rcid', 'visit_id'],
  },
  { label: 'HTTP Request', ids: ['http', 'url'] },
]

const ALL_NUMBER_COLUMN_IDS = NUMBER_COLUMNS.map((c) => c.id)
const ALL_HIT_COLUMN_IDS = HIT_COLUMNS.map((c) => c.id)

function OptionGroup({ legend, name, value, onChange, options }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        {legend}
      </legend>
      <div className="space-y-1.5">
        {options.map((opt) => (
          <label
            key={opt.id}
            className={`flex cursor-pointer items-start gap-2 rounded-md border px-3 py-2 text-sm ${
              value === opt.id
                ? 'border-indigo-300 bg-indigo-50/70'
                : 'border-gray-200 hover:bg-gray-50'
            }`}
          >
            <input
              type="radio"
              className="mt-0.5"
              name={name}
              value={opt.id}
              checked={value === opt.id}
              onChange={() => onChange(opt.id)}
            />
            <span>
              <span className="font-medium text-gray-800">{opt.label}</span>
              {opt.hint ? (
                <span className="mt-0.5 block text-xs text-gray-500">{opt.hint}</span>
              ) : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function ColumnPicker({
  columns,
  groups,
  selected,
  onToggle,
  onSelectAll,
  onClear,
  locked = false,
}) {
  const selectedSet = new Set(selected)
  const columnById = new Map(columns.map((c) => [c.id, c]))
  return (
    <fieldset className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <legend className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          Columns
          <span className="ml-2 font-normal normal-case tracking-normal text-gray-500">
            ({locked ? '1 of 1' : `${selected.length} of ${columns.length}`} selected)
          </span>
        </legend>
        {!locked ? (
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={onSelectAll}
              disabled={selected.length === columns.length}
              className="font-medium text-indigo-600 hover:text-indigo-700 disabled:cursor-not-allowed disabled:text-gray-400"
            >
              Select all
            </button>
            <button
              type="button"
              onClick={onClear}
              disabled={selected.length === 0}
              className="font-medium text-gray-600 hover:text-gray-800 disabled:cursor-not-allowed disabled:text-gray-400"
            >
              Clear
            </button>
          </div>
        ) : null}
      </div>

      {locked ? (
        <label
          title="CSV header: msisdn"
          className="flex items-start gap-2 rounded-md border border-indigo-200 bg-indigo-50/50 px-3 py-2 text-sm text-gray-700"
        >
          <input type="checkbox" className="mt-0.5 shrink-0" checked disabled />
          <span>
            <span className="font-medium text-gray-800">Phone Number (MSISDN)</span>
            <span className="block text-xs text-gray-500">
              Exports unique phone numbers in one column.
            </span>
          </span>
        </label>
      ) : (
        <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
          {groups.map((group) => (
            <div key={group.label} className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                {group.label}
              </p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {group.ids.map((id) => {
                  const col = columnById.get(id)
                  if (!col) return null
                  const checked = selectedSet.has(col.id)
                  return (
                    <label
                      key={col.id}
                      title={`CSV header: ${col.id}`}
                      className={`flex cursor-pointer items-start gap-2 rounded-md border px-2.5 py-2 text-sm transition-colors ${
                        checked
                          ? 'border-indigo-300 bg-indigo-50/70'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="mt-0.5 shrink-0"
                        checked={checked}
                        onChange={() => onToggle(col.id)}
                      />
                      <span className="min-w-0 leading-tight">
                        <span className="block font-medium text-gray-800">{col.label}</span>
                        {col.hint ? (
                          <span className="mt-0.5 block text-[11px] text-gray-500">
                            {col.hint}
                          </span>
                        ) : null}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {!locked && selected.length === 0 ? (
        <p className="text-xs font-medium text-rose-600">
          Select at least one column to export.
        </p>
      ) : null}
    </fieldset>
  )
}

function PostbackExportModalBody({
  onClose,
  onConfirm,
  exporting = false,
  defaultType = 'conversions',
  format = 'csv',
}) {
  const [exportType, setExportType] = useState(defaultType)
  const [rowMode, setRowMode] = useState('numbers')
  const [numberColumns, setNumberColumns] = useState(ALL_NUMBER_COLUMN_IDS)
  const [hitColumns, setHitColumns] = useState(ALL_HIT_COLUMN_IDS)

  const numbersOnly = rowMode === 'msisdn'
  const isHits = rowMode === 'hits'
  const activeColumns = isHits ? HIT_COLUMNS : NUMBER_COLUMNS
  const activeGroups = isHits ? HIT_COLUMN_GROUPS : NUMBER_COLUMN_GROUPS
  const selectedColumns = isHits ? hitColumns : numberColumns
  const setSelectedColumns = isHits ? setHitColumns : setNumberColumns
  const noColumnsSelected = !numbersOnly && selectedColumns.length === 0

  const toggleColumn = (id) => {
    setSelectedColumns((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id)
      const next = new Set([...prev, id])
      return activeColumns.map((c) => c.id).filter((colId) => next.has(colId))
    })
  }

  const selectAllColumns = () => {
    setSelectedColumns(activeColumns.map((c) => c.id))
  }

  const clearColumns = () => {
    setSelectedColumns([])
  }

  const confirm = () => {
    if (noColumnsSelected) return
    if (numbersOnly) {
      onConfirm({
        exportType,
        rowMode,
        columnMode: 'numbers',
        columns: undefined,
        format,
      })
      return
    }
    const selectedSet = new Set(selectedColumns)
    const orderedColumns = activeColumns
      .map((c) => c.id)
      .filter((colId) => selectedSet.has(colId))
    onConfirm({
      exportType,
      rowMode,
      columnMode: orderedColumns.length === activeColumns.length ? 'full' : 'custom',
      columns: orderedColumns,
      format,
    })
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">
        Current page filters stay applied. Choose what this {format.toUpperCase()} file should contain.
      </p>
      <OptionGroup
        legend="Type"
        name="exportType"
        value={exportType}
        onChange={setExportType}
        options={TYPE_OPTIONS}
      />
      <OptionGroup
        legend="Rows"
        name="rowMode"
        value={rowMode}
        onChange={setRowMode}
        options={ROW_OPTIONS}
      />
      <ColumnPicker
        columns={activeColumns}
        groups={activeGroups}
        selected={selectedColumns}
        onToggle={toggleColumn}
        onSelectAll={selectAllColumns}
        onClear={clearColumns}
        locked={numbersOnly}
      />
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="outline" size="sm" onClick={onClose} disabled={exporting}>
          Cancel
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={confirm}
          disabled={exporting || noColumnsSelected}
        >
          {exporting ? 'Exporting…' : `Download ${format.toUpperCase()}`}
        </Button>
      </div>
    </div>
  )
}

function PostbackExportModal({
  isOpen,
  onClose,
  onConfirm,
  exporting = false,
  defaultType = 'conversions',
  format = 'csv',
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Export logs" size="lg">
      {isOpen ? (
        <PostbackExportModalBody
          onClose={onClose}
          onConfirm={onConfirm}
          exporting={exporting}
          defaultType={defaultType}
          format={format}
        />
      ) : null}
    </Modal>
  )
}

export default memo(PostbackExportModal)
