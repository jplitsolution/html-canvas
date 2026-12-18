import {
  Box,
  Image as ImageIcon,
  Layout,
  MousePointerClick,
  Palette,
  Sparkles,
  Type,
  Zap,
} from 'lucide-react'
import { getStyleProp, setStyleProp } from '../../utils/blockActions'
import { getLinkText, getTextContent, setLinkText, setTextContent } from '../../utils/textContent'
import { getSectionAnchorId, setSectionAnchorId, ANCHOR_PRESETS } from '../../utils/sectionAnchor'
import { parseCornerIndex, cornerIndexToCss, cornerLabel, CORNER_STEPS } from '../../utils/spacingUtils'
import { StepArrows } from '../../components/SpacingArrows'
import { MIN_BTN_WIDTH } from '../../utils/textSizeAlign'
import { coverHotspotFullImage } from '../../utils/overlayStacking'
import {
  Field,
  InspectorSection,
  SegmentedControl,
  ColorPickerField,
} from '../shared/EditorFieldPrimitives'
import { editorInputClass, isLockedSystemAction } from '../shared/editorFieldHelpers'
import { TypographyControls, FontFamilyField, TextColorField, TextAlignField } from './TypographySection'
import { BackgroundImageField, AddHotspotButton } from './BackgroundImageField'
import { ClickActionEditor } from './ClickActionEditor'
import { PositionControls } from './PositionControls'
import { getButtonSize, toHex } from './constants'

export function TextInspector({ selected, editor, update }) {
  return (
    <div className="space-y-2.5">
      <InspectorSection title="Content" icon={Type} defaultOpen>
        <Field label="What it says" hint="Double-click on canvas">
          <textarea
            className={`${editorInputClass} min-h-[78px] resize-y`}
            value={getTextContent(selected)}
            placeholder="Add your text here..."
            onChange={(e) => {
              setTextContent(selected, e.target.value, editor)
              update()
            }}
          />
        </Field>
      </InspectorSection>

      <InspectorSection title="Action & Link" icon={Zap} defaultOpen={false}>
        <ClickActionEditor selected={selected} editor={editor} update={update} />
      </InspectorSection>

      <InspectorSection title="Typography" icon={Type} defaultOpen>
        <TypographyControls selected={selected} update={update} showAlign />
      </InspectorSection>

      <InspectorSection title="Spacing" icon={Box} defaultOpen={false}>
        <PositionControls selected={selected} update={update} />
      </InspectorSection>
    </div>
  )
}

export function ButtonInspector({ selected, editor, update }) {
  const attrs = selected.getAttributes() || {}
  const buttonColor = getStyleProp(selected, 'background-color') || getStyleProp(selected, 'background') || ''
  const sizeVal = getButtonSize(getStyleProp(selected, 'padding'))

  return (
    <div className="space-y-2.5">
      <InspectorSection title="Button Content" icon={Type} defaultOpen>
        <Field label="Label">
          <input
            className={editorInputClass}
            value={getLinkText(selected)}
            onChange={(e) => {
              setLinkText(selected, e.target.value, editor)
              update()
              try {
                editor?.Canvas?.refresh?.()
              } catch (_) {
                /* noop */
              }
            }}
          />
        </Field>
      </InspectorSection>

      {!isLockedSystemAction(attrs) && (
        <InspectorSection title="Action & Funnel" icon={Zap} defaultOpen>
          <ClickActionEditor selected={selected} editor={editor} update={update} />
        </InspectorSection>
      )}

      <InspectorSection title="Appearance" icon={Palette} defaultOpen>
        <ColorPickerField
          label="Button fill"
          value={buttonColor}
          hexValue={toHex(buttonColor || '#2563eb')}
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
        <Field label="Button size">
          <SegmentedControl
            size="xs"
            value={sizeVal}
            onChange={(next) => {
              const map = { sm: '8px 16px', md: '12px 24px', lg: '16px 32px' }
              setStyleProp(selected, 'padding', map[next] || map.md)
              update()
            }}
            options={[
              { value: 'sm', label: 'Small' },
              { value: 'md', label: 'Medium' },
              { value: 'lg', label: 'Large' },
            ]}
          />
        </Field>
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
      </InspectorSection>

      <InspectorSection title="Typography" icon={Type} defaultOpen={false}>
        <TypographyControls selected={selected} update={update} showAlign colorFallback="#ffffff" />
      </InspectorSection>

      <InspectorSection title="Dimensions & Spacing" icon={Box} defaultOpen={false}>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Width">
            <input
              className={editorInputClass}
              placeholder="100% or 220px"
              value={getStyleProp(selected, 'width') || ''}
              onChange={(e) => {
                const val = e.target.value.trim()
                const next = { ...selected.getStyle() }
                const full = !val || val === '100%' || val === 'auto'
                if (full) {
                  next.width = '100%'
                  next['min-width'] = '0'
                  next['max-width'] = '100%'
                  next.display = 'inline-flex'
                  next['align-self'] = 'stretch'
                } else {
                  next.width = val
                  next['max-width'] = '100%'
                  next['min-width'] = `${MIN_BTN_WIDTH}px`
                  next.display = 'inline-flex'
                  next['align-self'] = 'center'
                  next['flex-shrink'] = '0'
                }
                selected.setStyle(next)
                update()
                try {
                  editor?.Canvas?.refresh?.()
                } catch (_) {
                  /* noop */
                }
              }}
            />
          </Field>
          <Field label="Min height">
            <input
              className={editorInputClass}
              placeholder="44px"
              value={getStyleProp(selected, 'min-height') || getStyleProp(selected, 'height') || ''}
              onChange={(e) => {
                const val = e.target.value.trim()
                const next = { ...selected.getStyle() }
                if (val) {
                  next['min-height'] = val
                  delete next.height
                } else {
                  delete next['min-height']
                }
                selected.setStyle(next)
                update()
                try {
                  editor?.Canvas?.refresh?.()
                } catch (_) {
                  /* noop */
                }
              }}
            />
          </Field>
        </div>
        <PositionControls selected={selected} update={update} />
      </InspectorSection>
    </div>
  )
}

export function ImageInspector({ selected, editor, update }) {
  const photoPreset =
    getStyleProp(selected, 'width') === '50%'
      ? 'half'
      : getStyleProp(selected, 'width') === '320px'
        ? 'small'
        : 'full'

  return (
    <div className="space-y-2.5">
      <InspectorSection title="Photo & Overlays" icon={ImageIcon} defaultOpen>
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => editor.runCommand('tc-image-replace')}
            className="w-full py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:border-accent hover:text-accent text-slate-700 transition-colors"
          >
            Change Photo
          </button>
          <AddHotspotButton selected={selected} editor={editor} />
        </div>
        <Field label="Alt description">
          <input
            className={editorInputClass}
            placeholder="Describe this image (optional)"
            value={selected.getAttributes()?.alt || ''}
            onChange={(e) => {
              selected.addAttributes({ alt: e.target.value })
              update()
            }}
          />
        </Field>
      </InspectorSection>

      <InspectorSection title="Action & Link" icon={Zap} defaultOpen={false}>
        <ClickActionEditor selected={selected} editor={editor} update={update} />
      </InspectorSection>

      <InspectorSection title="Size & Spacing" icon={Box} defaultOpen>
        <Field label="Photo preset">
          <SegmentedControl
            size="xs"
            value={photoPreset}
            onChange={(val) => {
              const map = {
                full: { width: '100%', height: 'auto' },
                half: { width: '50%', height: 'auto' },
                small: { width: '320px', height: 'auto' },
              }
              const next = map[val] || map.full
              setStyleProp(selected, 'width', next.width)
              setStyleProp(selected, 'height', next.height)
              update()
            }}
            options={[
              { value: 'full', label: 'Full' },
              { value: 'half', label: 'Half' },
              { value: 'small', label: 'Small' },
            ]}
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Width">
            <input
              className={editorInputClass}
              placeholder="100% or 320px"
              value={getStyleProp(selected, 'width') || ''}
              onChange={(e) => {
                setStyleProp(selected, 'width', e.target.value)
                update()
              }}
            />
          </Field>
          <Field label="Height">
            <input
              className={editorInputClass}
              placeholder="auto"
              value={getStyleProp(selected, 'height') || ''}
              onChange={(e) => {
                setStyleProp(selected, 'height', e.target.value)
                update()
              }}
            />
          </Field>
        </div>
        <PositionControls selected={selected} update={update} />
      </InspectorSection>
    </div>
  )
}

export function HotspotInspector({ selected, editor, update }) {
  const attrs = selected.getAttributes() || {}
  return (
    <div className="space-y-2.5">
      <div className="rounded-xl border border-blue-200 bg-accent-muted/50 p-3 space-y-1">
        <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <MousePointerClick className="w-3.5 h-3.5 text-accent" />
          Clickable Hotspot Area
        </p>
        <p className="text-[11px] text-slate-600 leading-relaxed">
          Dashed outline in the editor; invisible tap target on live pages.
        </p>
      </div>

      <InspectorSection title="Action & Funnel" icon={Zap} defaultOpen>
        <ClickActionEditor selected={selected} editor={editor} update={update} />

        {attrs['data-action'] !== 'SUBSCRIBE' && (
          <Field label="Open in">
            <select
              className={editorInputClass}
              value={attrs.target || '_self'}
              onChange={(e) => {
                selected.addAttributes({ target: e.target.value })
                update()
              }}
            >
              <option value="_self">Same Window (Default)</option>
              <option value="_blank">New Window</option>
            </select>
          </Field>
        )}

        <Field label="Layer label (optional)">
          <input
            className={editorInputClass}
            placeholder="e.g. Subscribe hotspot"
            value={attrs.title || ''}
            onChange={(e) => {
              selected.addAttributes({ title: e.target.value })
              update()
            }}
          />
        </Field>
      </InspectorSection>

      <InspectorSection title="Geometry & Bounds" icon={Box} defaultOpen>
        <button
          type="button"
          title="Make the whole image clickable"
          onClick={() => {
            coverHotspotFullImage(selected)
            update()
            const refresh = () => {
              try {
                editor?.Canvas?.refresh?.()
              } catch (_) {
                /* noop */
              }
            }
            refresh()
            requestAnimationFrame(refresh)
          }}
          className="w-full py-2 px-3 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Cover Full Image
        </button>

        <div className="grid grid-cols-2 gap-2">
          <Field label="Width">
            <input
              type="text"
              className={editorInputClass}
              value={getStyleProp(selected, 'width') || '100px'}
              onChange={(e) => {
                setStyleProp(selected, 'width', e.target.value)
                update()
              }}
            />
          </Field>
          <Field label="Height">
            <input
              type="text"
              className={editorInputClass}
              value={getStyleProp(selected, 'height') || '100px'}
              onChange={(e) => {
                setStyleProp(selected, 'height', e.target.value)
                update()
              }}
            />
          </Field>
          <Field label="Left">
            <input
              type="text"
              className={editorInputClass}
              value={getStyleProp(selected, 'left') || '0px'}
              onChange={(e) => {
                setStyleProp(selected, 'left', e.target.value)
                update()
              }}
            />
          </Field>
          <Field label="Top">
            <input
              type="text"
              className={editorInputClass}
              value={getStyleProp(selected, 'top') || '0px'}
              onChange={(e) => {
                setStyleProp(selected, 'top', e.target.value)
                update()
              }}
            />
          </Field>
        </div>
      </InspectorSection>
    </div>
  )
}

export function SectionInspector({ selected, editor, update, anchorError, setAnchorError }) {
  const bgColor = getStyleProp(selected, 'background-color') || getStyleProp(selected, 'background') || ''
  const displayMode = getStyleProp(selected, 'display') || 'block'

  return (
    <div className="space-y-2.5">
      <InspectorSection title="Action & Section" icon={Layout} defaultOpen>
        <ClickActionEditor selected={selected} editor={editor} update={update} />
        <Field label="Section label">
          <input
            className={editorInputClass}
            placeholder="e.g. Hero Section"
            value={selected.get('sectionLabel') || ''}
            onChange={(e) => {
              selected.set('sectionLabel', e.target.value)
              update()
            }}
          />
        </Field>
        <Field label="Section anchor (#id)">
          <input
            className={editorInputClass}
            placeholder="contact"
            value={getSectionAnchorId(selected)}
            onChange={(e) => {
              if (!editor) return
              const result = setSectionAnchorId(editor, selected, e.target.value)
              setAnchorError(result.ok ? null : result.error ?? null)
              if (result.ok) update()
            }}
          />
          <div className="flex flex-wrap gap-1 pt-1">
            {ANCHOR_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  if (!editor) return
                  const result = setSectionAnchorId(editor, selected, preset)
                  setAnchorError(result.ok ? null : result.error ?? null)
                  if (result.ok) update()
                }}
                className="px-2 py-0.5 text-[10px] font-medium rounded-md border border-slate-200 bg-slate-50 hover:border-accent hover:text-accent capitalize"
              >
                {preset}
              </button>
            ))}
          </div>
          {anchorError && <p className="text-[11px] text-rose-600 pt-0.5">{anchorError}</p>}
        </Field>
      </InspectorSection>

      <InspectorSection title="Background & Overlays" icon={Palette} defaultOpen>
        {getStyleProp(selected, 'background-image') && (
          <Field label="Overlay opacity">
            <div className="flex items-center gap-2.5">
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={parseFloat(getStyleProp(selected, '--overlay-opacity') || '0.45')}
                onChange={(e) => {
                  const val = parseFloat(e.target.value)
                  const overlayDivs = selected.components().filter(
                    (c) => c.get('tagName') === 'div' && c.getAttributes?.()?.['data-overlay'] === 'true',
                  )
                  if (overlayDivs.length > 0) {
                    overlayDivs[0].setStyle({ opacity: String(val) })
                  }
                  setStyleProp(selected, '--overlay-opacity', String(val))
                  update()
                }}
                className="flex-1 accent-accent h-1.5 rounded-lg cursor-pointer"
              />
              <span className="text-[11px] font-mono text-slate-600 min-w-[36px] text-right">
                {Math.round(parseFloat(getStyleProp(selected, '--overlay-opacity') || '0.45') * 100)}%
              </span>
            </div>
          </Field>
        )}

        <BackgroundImageField selected={selected} editor={editor} update={update} />
        <AddHotspotButton selected={selected} editor={editor} />

        <ColorPickerField
          label="Background color"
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
      </InspectorSection>

      <InspectorSection title="Typography" icon={Type} defaultOpen={false}>
        <FontFamilyField selected={selected} update={update} />
        <TextAlignField selected={selected} update={update} />
        <TextColorField selected={selected} update={update} fallback="#000000" />
      </InspectorSection>

      <InspectorSection title="Layout & Spacing" icon={Box} defaultOpen={false}>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Width">
            <input
              className={editorInputClass}
              placeholder="100% or 400px"
              value={getStyleProp(selected, 'width') || ''}
              onChange={(e) => {
                setStyleProp(selected, 'width', e.target.value)
                update()
              }}
            />
          </Field>
          <Field label="Min height">
            <input
              className={editorInputClass}
              placeholder="e.g. 400px"
              value={getStyleProp(selected, 'min-height') || getStyleProp(selected, 'height') || ''}
              onChange={(e) => {
                const val = e.target.value.trim()
                const next = { ...selected.getStyle() }
                if (val) {
                  next['min-height'] = val
                  delete next.height
                } else {
                  delete next['min-height']
                }
                selected.setStyle(next)
                update()
              }}
            />
          </Field>
        </div>

        <Field label="Display layout">
          <SegmentedControl
            size="xs"
            value={displayMode}
            onChange={(val) => {
              setStyleProp(selected, 'display', val)
              update()
            }}
            options={[
              { value: 'block', label: 'Block' },
              { value: 'flex', label: 'Flex' },
              { value: 'grid', label: 'Grid' },
            ]}
          />
        </Field>

        {displayMode === 'flex' && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Field label="Direction">
              <select
                className={editorInputClass}
                value={getStyleProp(selected, 'flex-direction') || 'row'}
                onChange={(e) => {
                  setStyleProp(selected, 'flex-direction', e.target.value)
                  update()
                }}
              >
                <option value="row">Row</option>
                <option value="column">Column</option>
              </select>
            </Field>
            <Field label="Gap">
              <input
                className={editorInputClass}
                placeholder="16px"
                value={getStyleProp(selected, 'gap') || ''}
                onChange={(e) => {
                  setStyleProp(selected, 'gap', e.target.value)
                  update()
                }}
              />
            </Field>
            <Field label="Align items">
              <select
                className={editorInputClass}
                value={getStyleProp(selected, 'align-items') || 'stretch'}
                onChange={(e) => {
                  setStyleProp(selected, 'align-items', e.target.value)
                  update()
                }}
              >
                <option value="stretch">Stretch</option>
                <option value="flex-start">Start</option>
                <option value="center">Center</option>
                <option value="flex-end">End</option>
              </select>
            </Field>
            <Field label="Justify">
              <select
                className={editorInputClass}
                value={getStyleProp(selected, 'justify-content') || 'flex-start'}
                onChange={(e) => {
                  setStyleProp(selected, 'justify-content', e.target.value)
                  update()
                }}
              >
                <option value="flex-start">Start</option>
                <option value="center">Center</option>
                <option value="flex-end">End</option>
                <option value="space-between">Between</option>
              </select>
            </Field>
          </div>
        )}

        <PositionControls selected={selected} update={update} />
      </InspectorSection>
    </div>
  )
}
