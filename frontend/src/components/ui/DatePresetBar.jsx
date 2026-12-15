import { memo } from 'react'
import { Calendar } from 'lucide-react'
import Button from './Button'

/**
 * Reusable date preset selector with optional custom From/To inputs.
 */
function DatePresetBar({
  presets,
  preset,
  onPresetChange,
  customRange,
  onCustomRangeChange,
  onApplyCustom,
  showCustomInputs = true,
  className = '',
}) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <div className="inline-flex items-center bg-bg-base p-0.5 rounded-lg border border-border">
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPresetChange(p.id)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
              preset === p.id
                ? 'bg-accent text-accent-fg shadow-xs'
                : 'text-fg-muted hover:text-fg hover:bg-bg-subtle'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {showCustomInputs && preset === 'custom' && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-fg-muted">
            <Calendar className="w-3.5 h-3.5" />
            <input
              type="date"
              value={customRange?.from || ''}
              onChange={(e) => onCustomRangeChange?.('from', e.target.value)}
              className="px-2 py-1 text-xs bg-bg-elevated border border-border rounded-md text-fg"
              aria-label="From date"
            />
            <span>to</span>
            <input
              type="date"
              value={customRange?.to || ''}
              onChange={(e) => onCustomRangeChange?.('to', e.target.value)}
              className="px-2 py-1 text-xs bg-bg-elevated border border-border rounded-md text-fg"
              aria-label="To date"
            />
          </div>
          {onApplyCustom && (
            <Button variant="primary" size="xs" onClick={onApplyCustom}>
              Apply
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

export default memo(DatePresetBar)
