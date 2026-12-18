import { useState } from 'react'
import { getStyleProp, setStyleProp } from '../../utils/blockActions'
import { parseSpacing, formatSpacing } from '../../utils/spacingUtils'
import { MoveArrows, InnerSpaceArrows } from '../../components/SpacingArrows'
import { editorInputClass } from '../shared/editorFieldHelpers'

const SIDES = [
  { key: 'top', label: 'Top' },
  { key: 'right', label: 'Right' },
  { key: 'bottom', label: 'Bottom' },
  { key: 'left', label: 'Left' },
]

function SpacingQuad({ title, values, onChange }) {
  return (
    <div className="space-y-1.5">
      <span className="text-[11px] font-semibold text-slate-600 block">{title}</span>
      <div className="grid grid-cols-4 gap-1.5">
        {SIDES.map(({ key, label }) => (
          <label key={key} className="space-y-0.5 text-center">
            <input
              type="number"
              className={`${editorInputClass} text-center px-1 py-1 text-[11px] font-mono`}
              value={values[key] ?? 0}
              onChange={(e) => {
                const n = parseInt(e.target.value || '0', 10)
                onChange({ ...values, [key]: Number.isFinite(n) ? n : 0 })
              }}
            />
            <span className="block text-[9px] font-semibold uppercase tracking-wide text-slate-400">
              {label}
            </span>
          </label>
        ))}
      </div>
    </div>
  )
}

export function PositionControls({ selected, update }) {
  const [nudgeMode, setNudgeMode] = useState(false)
  const margin = parseSpacing(getStyleProp(selected, 'margin'))
  const padding = parseSpacing(getStyleProp(selected, 'padding'))

  const updateMargin = (v) => {
    setStyleProp(selected, 'margin', formatSpacing(v))
    update()
  }

  const updatePadding = (v) => {
    setStyleProp(selected, 'padding', formatSpacing(v))
    update()
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-medium text-slate-400">Values in pixels (px)</span>
        <button
          type="button"
          onClick={() => setNudgeMode((v) => !v)}
          className="text-[11px] font-semibold text-accent hover:underline"
        >
          {nudgeMode ? 'Compact inputs' : 'Visual nudges'}
        </button>
      </div>

      {nudgeMode ? (
        <div className="space-y-4">
          <MoveArrows label="Move on page (Margin)" value={margin} onChange={updateMargin} />
          <InnerSpaceArrows label="Space inside (Padding)" value={padding} onChange={updatePadding} />
        </div>
      ) : (
        <div className="space-y-3">
          <SpacingQuad title="Margin (Outer)" values={margin} onChange={updateMargin} />
          <SpacingQuad title="Padding (Inner)" values={padding} onChange={updatePadding} />
        </div>
      )}
    </div>
  )
}
