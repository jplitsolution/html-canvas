import { AlignLeft, AlignCenter, AlignRight } from 'lucide-react'
import { getStyleProp, setStyleProp } from '../../utils/blockActions'
import { StepArrows } from '../../components/SpacingArrows'
import { parseTextSizeIndex, textSizeIndexToCss, TEXT_SIZE_STEPS } from '../../utils/spacingUtils'
import { Field, SegmentedControl, ColorPickerField } from '../shared/EditorFieldPrimitives'
import { editorInputClass } from '../shared/editorFieldHelpers'
import { FONT_OPTIONS, TEXT_SIZE_LABELS, toHex } from './constants'

function fontFamilyKey(value) {
  if (!value || typeof value !== 'string') return ''
  return value.replace(/['"]/g, '').split(',')[0].trim().toLowerCase()
}

function matchFontOptionValue(cssValue) {
  const key = fontFamilyKey(cssValue)
  if (!key) return ''
  const found = FONT_OPTIONS.find((o) => fontFamilyKey(o.value) === key)
  return found ? found.value : ''
}

export function FontFamilyField({ selected, update }) {
  const current = getStyleProp(selected, 'font-family') || ''
  const matched = matchFontOptionValue(current)
  const selectValue = matched || (current ? '__custom__' : '')

  return (
    <Field label="Font">
      <select
        className={editorInputClass}
        value={selectValue}
        onChange={(e) => {
          const v = e.target.value
          if (!v || v === '__custom__') return
          setStyleProp(selected, 'font-family', v)
          update()
        }}
      >
        <option value="">Default</option>
        {FONT_OPTIONS.map((f) => (
          <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>
            {f.label}
          </option>
        ))}
        {current && !matched && (
          <option value="__custom__">{current.replace(/['"]/g, '').split(',')[0].trim()}</option>
        )}
      </select>
    </Field>
  )
}

export function TextSizeField({ selected, update }) {
  const idx = parseTextSizeIndex(getStyleProp(selected, 'font-size'))
  return (
    <StepArrows
      label="Text size"
      valueLabel={TEXT_SIZE_LABELS[idx] || 'Normal'}
      decreaseTitle="Smaller text"
      increaseTitle="Larger text"
      onDecrease={() => {
        const next = Math.max(0, idx - 1)
        setStyleProp(selected, 'font-size', textSizeIndexToCss(next))
        update()
      }}
      onIncrease={() => {
        const next = Math.min(TEXT_SIZE_STEPS.length - 1, idx + 1)
        setStyleProp(selected, 'font-size', textSizeIndexToCss(next))
        update()
      }}
    />
  )
}

export function FontWeightField({ selected, update }) {
  return (
    <Field label="Weight">
      <select
        className={editorInputClass}
        value={getStyleProp(selected, 'font-weight') || '400'}
        onChange={(e) => {
          setStyleProp(selected, 'font-weight', e.target.value)
          update()
        }}
      >
        <option value="400">Regular</option>
        <option value="500">Medium</option>
        <option value="600">Semibold</option>
        <option value="700">Bold</option>
      </select>
    </Field>
  )
}

export function TextColorField({ selected, update, label = 'Text color', fallback = '#334155' }) {
  const currentColor = getStyleProp(selected, 'color') || ''
  return (
    <ColorPickerField
      label={label}
      value={currentColor}
      hexValue={toHex(currentColor || fallback)}
      onChange={(val) => {
        setStyleProp(selected, 'color', val)
        update()
      }}
      onClear={() => {
        setStyleProp(selected, 'color', '')
        update()
      }}
    />
  )
}

export function TextAlignField({ selected, update }) {
  const align = getStyleProp(selected, 'text-align') || 'left'
  return (
    <Field label="Alignment">
      <SegmentedControl
        size="xs"
        value={align}
        onChange={(next) => {
          setStyleProp(selected, 'text-align', next)
          update()
        }}
        options={[
          { value: 'left', icon: AlignLeft, title: 'Align Left' },
          { value: 'center', icon: AlignCenter, title: 'Align Center' },
          { value: 'right', icon: AlignRight, title: 'Align Right' },
        ]}
      />
    </Field>
  )
}

export function TypographyControls({
  selected,
  update,
  showSize = true,
  showWeight = true,
  showColor = true,
  showAlign = false,
  colorFallback = '#334155',
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <FontFamilyField selected={selected} update={update} />
        {showWeight && <FontWeightField selected={selected} update={update} />}
      </div>
      {showSize && <TextSizeField selected={selected} update={update} />}
      {showAlign && <TextAlignField selected={selected} update={update} />}
      {showColor && (
        <TextColorField selected={selected} update={update} fallback={colorFallback} />
      )}
    </div>
  )
}
