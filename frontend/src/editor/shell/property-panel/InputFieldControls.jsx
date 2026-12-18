import { AlignLeft, AlignCenter, AlignRight, Globe, Hash, KeyRound, Type } from 'lucide-react'
import { getStyleProp, setStyleProp } from '../../utils/blockActions'
import { getInputRestriction } from '../../utils/inputRestrictions'
import { parseCornerIndex, cornerIndexToCss, cornerLabel, CORNER_STEPS } from '../../utils/spacingUtils'
import { StepArrows } from '../../components/SpacingArrows'
import {
  Field,
  InspectorSection,
  SegmentedControl,
  ColorPickerField,
} from '../shared/EditorFieldPrimitives'
import { editorInputClass } from '../shared/editorFieldHelpers'
import { TypographyControls } from './TypographySection'
import { PositionControls } from './PositionControls'
import { toHex } from './constants'

const PREFIX_BADGE_SELECTOR =
  'span[data-country-code], span[data-phone-prefix], .wjo-country-code, .phone-prefix-badge, .country-code-prefix, .bf-country-prefix, .ms-cc'

const COUNTRY_PRESETS = [
  { code: '+91', label: 'IN +91' },
  { code: '+962', label: 'JO +962' },
  { code: '+966', label: 'SA +966' },
  { code: '+971', label: 'AE +971' },
  { code: '+226', label: 'BF +226' },
  { code: '+249', label: 'SD +249' },
  { code: '+965', label: 'KW +965' },
]

function isPrefixBadge(comp, selected) {
  if (!comp || comp === selected) return false
  const tag = String(comp.get?.('tagName') || comp.tagName || '').toLowerCase()
  if (tag === 'input' || tag === 'button' || tag === 'textarea' || tag === 'select') return false
  const a = comp.getAttributes?.() || {}
  if (a['data-otp-field'] || a['data-dcb-field'] || a['data-otp-action'] || a['data-action']) {
    return false
  }
  const classes = comp.getClasses?.() || []
  if (
    classes.includes('wjo-country-code') ||
    classes.includes('phone-prefix-badge') ||
    classes.includes('country-code-prefix') ||
    classes.includes('bf-country-prefix') ||
    classes.includes('ms-cc')
  ) {
    return true
  }
  return Boolean(a['data-country-code'] || a['data-phone-prefix'])
}

export function InputFieldControls({ selected, update }) {
  const attrs = selected?.getAttributes?.() || {}
  const restriction = getInputRestriction(attrs)
  const placeholder = attrs.placeholder || ''
  const minLength = attrs['data-min-length'] ?? attrs.minlength ?? ''
  const maxLength = attrs['data-max-length'] ?? attrs.maxlength ?? ''
  const textAlign = getStyleProp(selected, 'text-align') || 'left'
  const dir = attrs.dir || getStyleProp(selected, 'direction') || 'ltr'

  const isPhone =
    attrs['data-otp-field'] === 'phone' ||
    attrs['data-dcb-field'] === 'phone' ||
    attrs['data-field'] === 'phone' ||
    attrs.type === 'tel'
  const isOtp =
    attrs['data-otp-field'] === 'otp' ||
    attrs['data-dcb-field'] === 'pin' ||
    attrs['data-field'] === 'otp' ||
    attrs['data-field'] === 'pin'

  const countryCode = attrs['data-country-code'] || attrs['data-phone-prefix'] || ''
  const parent = selected?.parent?.()

  const findPrefixBadges = () => {
    if (!parent?.find) return []
    return (parent.find(PREFIX_BADGE_SELECTOR) || []).filter((c) => isPrefixBadge(c, selected))
  }
  const showBadge = findPrefixBadges().length > 0

  const handleRestrictionChange = (newRestriction) => {
    if (newRestriction === 'any') selected.removeAttributes('data-input-restriction')
    else selected.addAttributes({ 'data-input-restriction': newRestriction })

    if (newRestriction === 'numbers') {
      selected.addAttributes({ inputmode: 'numeric' })
      if (attrs.type !== 'tel') selected.addAttributes({ type: 'tel' })
    } else if (newRestriction === 'email') {
      selected.addAttributes({ type: 'email' })
      selected.removeAttributes('inputmode')
    } else {
      if (attrs.type === 'tel' || attrs.type === 'number') {
        selected.addAttributes({ type: 'text' })
      }
      selected.removeAttributes('inputmode')
    }
    update()
  }

  const updateLengthAttr = (attrName, dataAttrName, rawVal) => {
    const clean = rawVal.replace(/\D/g, '')
    if (clean === '') {
      selected.removeAttributes(dataAttrName)
      selected.removeAttributes(attrName)
    } else {
      selected.addAttributes({ [dataAttrName]: clean, [attrName]: clean })
    }
    update()
  }

  const syncBadgeInCanvas = (code) => {
    if (!parent) return
    const badge = findPrefixBadges()[0]
    if (badge) {
      badge.set('content', code)
      badge.addAttributes({ 'data-country-code': code })
    } else {
      const idx = selected.index()
      parent.components().add(
        {
          tagName: 'span',
          classes: ['wjo-country-code', 'phone-prefix-badge', 'ms-cc'],
          attributes: { 'data-country-code': code },
          content: code,
          style: {
            background: '#eff6ff',
            color: '#2563eb',
            'font-weight': '700',
            'font-size': '15px',
            padding: '0 12px',
            height: '100%',
            display: 'flex',
            'align-items': 'center',
            'justify-content': 'center',
            'border-right': '1.5px solid #dbeafe',
            'user-select': 'none',
            'flex-shrink': '0',
          },
        },
        { at: idx },
      )
    }
  }

  const removeBadgeFromCanvas = () => {
    findPrefixBadges().forEach((b) => b.remove())
  }

  const handleCountryCodeChange = (val) => {
    const raw = String(val || '').trim()
    if (!raw) {
      selected.removeAttributes('data-country-code')
      selected.removeAttributes('data-phone-prefix')
      removeBadgeFromCanvas()
    } else {
      selected.addAttributes({ 'data-country-code': raw })
      if (showBadge) syncBadgeInCanvas(raw)
    }
    update()
  }

  const handleBadgeToggle = (enable) => {
    if (!enable) {
      removeBadgeFromCanvas()
    } else {
      const code = countryCode || '+226'
      if (!countryCode) selected.addAttributes({ 'data-country-code': code })
      syncBadgeInCanvas(code)
    }
    update()
  }

  const bgColor = getStyleProp(selected, 'background-color') || getStyleProp(selected, 'background') || ''

  return (
    <div className="space-y-2.5">
      <div className="rounded-xl border border-blue-200/70 bg-accent-muted/50 px-3 py-2 flex items-center justify-between">
        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          {isPhone ? (
            <Globe className="w-3.5 h-3.5 text-accent" />
          ) : isOtp ? (
            <KeyRound className="w-3.5 h-3.5 text-accent" />
          ) : (
            <Type className="w-3.5 h-3.5 text-accent" />
          )}
          {isPhone ? 'Phone Number Field' : isOtp ? 'OTP / PIN Field' : 'Text Input Field'}
        </span>
        <span className="text-[10px] font-bold text-accent bg-white px-2 py-0.5 rounded-full border border-blue-200/60 uppercase">
          {restriction}
        </span>
      </div>

      <InspectorSection title="Field Rules" icon={Hash} defaultOpen>
        <Field label="Placeholder text">
          <input
            type="text"
            className={editorInputClass}
            value={placeholder}
            placeholder="e.g. Enter phone number..."
            onChange={(e) => {
              selected.addAttributes({ placeholder: e.target.value })
              update()
            }}
          />
        </Field>

        <Field label="Allowed characters">
          <select
            className={editorInputClass}
            value={restriction}
            onChange={(e) => handleRestrictionChange(e.target.value)}
          >
            <option value="numbers">Numbers Only (0–9)</option>
            <option value="text">Text Only (Letters &amp; spaces)</option>
            <option value="alphanumeric">Alphanumeric (Letters &amp; Numbers)</option>
            <option value="email">Email Address</option>
            <option value="any">Any Characters</option>
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-2">
          <Field label="Min length">
            <input
              type="text"
              inputMode="numeric"
              className={editorInputClass}
              value={minLength}
              placeholder="e.g. 7"
              onChange={(e) => updateLengthAttr('minlength', 'data-min-length', e.target.value)}
            />
          </Field>
          <Field label="Max length">
            <input
              type="text"
              inputMode="numeric"
              className={editorInputClass}
              value={maxLength}
              placeholder="e.g. 10"
              onChange={(e) => updateLengthAttr('maxlength', 'data-max-length', e.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Field label="Text align">
            <SegmentedControl
              size="xs"
              value={textAlign}
              onChange={(al) => {
                setStyleProp(selected, 'text-align', al)
                update()
              }}
              options={[
                { value: 'left', icon: AlignLeft, title: 'Left' },
                { value: 'center', icon: AlignCenter, title: 'Center' },
                { value: 'right', icon: AlignRight, title: 'Right' },
              ]}
            />
          </Field>
          <Field label="Direction">
            <SegmentedControl
              size="xs"
              value={dir}
              onChange={(newDir) => {
                if (!newDir) {
                  selected.removeAttributes('dir')
                  setStyleProp(selected, 'direction', '')
                } else {
                  selected.addAttributes({ dir: newDir })
                  setStyleProp(selected, 'direction', newDir)
                }
                update()
              }}
              options={[
                { value: 'ltr', label: 'LTR' },
                { value: 'rtl', label: 'RTL' },
              ]}
            />
          </Field>
        </div>
      </InspectorSection>

      {isPhone && (
        <InspectorSection title="Country Code Prefix" icon={Globe} badge={countryCode || 'Off'}>
          <Field label="Dial code">
            <input
              type="text"
              className={editorInputClass}
              value={countryCode}
              placeholder="e.g. +91"
              onChange={(e) => handleCountryCodeChange(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap gap-1">
            {COUNTRY_PRESETS.map((p) => (
              <button
                key={p.code}
                type="button"
                onClick={() => handleCountryCodeChange(p.code)}
                className={`text-[10px] px-2 py-0.5 rounded-md font-semibold transition-colors border ${
                  countryCode === p.code
                    ? 'bg-accent text-white border-accent'
                    : 'bg-slate-50 text-slate-600 hover:text-slate-900 border-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
            {countryCode && (
              <button
                type="button"
                onClick={() => handleCountryCodeChange('')}
                className="text-[10px] px-2 py-0.5 rounded-md font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200"
              >
                Clear
              </button>
            )}
          </div>
          <label className="flex items-center gap-2 pt-1.5 border-t border-slate-100 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showBadge}
              onChange={(e) => handleBadgeToggle(e.target.checked)}
              className="rounded border-slate-300 text-accent h-3.5 w-3.5"
            />
            <span className="text-[11px] font-medium text-slate-700">
              Show visual prefix badge ({countryCode || '+91'} | )
            </span>
          </label>
        </InspectorSection>
      )}

      <InspectorSection title="Typography" icon={Type} defaultOpen={false}>
        <TypographyControls selected={selected} update={update} showAlign />
      </InspectorSection>

      <InspectorSection title="Appearance & Spacing" defaultOpen={false}>
        <ColorPickerField
          label="Input background"
          value={bgColor}
          hexValue={toHex(bgColor || '#ffffff')}
          onChange={(val) => {
            setStyleProp(selected, 'background-color', val)
            update()
          }}
          onClear={() => {
            setStyleProp(selected, 'background-color', 'transparent')
            update()
          }}
          clearTitle="Make transparent"
          clearLabel="Clear"
        />
        <StepArrows
          label="Corner roundness"
          valueLabel={cornerLabel(parseCornerIndex(getStyleProp(selected, 'border-radius')))}
          decreaseTitle="Less rounded"
          increaseTitle="More rounded"
          onDecrease={() => {
            const idx = Math.max(0, parseCornerIndex(getStyleProp(selected, 'border-radius')) - 1)
            setStyleProp(selected, 'border-radius', cornerIndexToCss(idx))
            update()
          }}
          onIncrease={() => {
            const idx = Math.min(
              CORNER_STEPS.length - 1,
              parseCornerIndex(getStyleProp(selected, 'border-radius')) + 1,
            )
            setStyleProp(selected, 'border-radius', cornerIndexToCss(idx))
            update()
          }}
        />
        <PositionControls selected={selected} update={update} />
      </InspectorSection>
    </div>
  )
}
