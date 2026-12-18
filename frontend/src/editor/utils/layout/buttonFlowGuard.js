import { getComp } from '../editorUtils'
import {
  MIN_BTN_HEIGHT,
  MIN_BTN_WIDTH,
  parsePx,
  isFlowLayoutButton,
  wasIntentionallyAbsolute,
} from './layoutPredicates'

function stripAbsoluteFromEl(el) {
  if (!el?.style) return
  if (el.style.position === 'absolute' || el.style.position === 'fixed') {
    el.style.position = ''
    el.style.top = ''
    el.style.left = ''
    el.style.right = ''
    el.style.bottom = ''
    el.style.zIndex = ''
  }
}

/** Clear leftover HTML style="" absolute geometry (wins over CssComposer classes). */
export function stripAbsoluteStyleAttribute(component) {
  const attrs = component.getAttributes?.() || {}
  const raw = attrs.style
  if (raw == null || raw === '') return
  const next = String(raw)
    .replace(/(?:^|;)\s*position\s*:\s*absolute\s*/gi, ';')
    .replace(/(?:^|;)\s*position\s*:\s*fixed\s*/gi, ';')
    .replace(/(?:^|;)\s*top\s*:\s*[^;]+/gi, ';')
    .replace(/(?:^|;)\s*left\s*:\s*[^;]+/gi, ';')
    .replace(/(?:^|;)\s*right\s*:\s*[^;]+/gi, ';')
    .replace(/(?:^|;)\s*bottom\s*:\s*[^;]+/gi, ';')
    .replace(/(?:^|;)\s*z-index\s*:\s*[^;]+/gi, ';')
    .replace(/;;+/g, ';')
    .replace(/^;|;$/g, '')
    .trim()
  if (next === String(raw).trim()) return
  try {
    const patched = { ...attrs }
    if (next) patched.style = next
    else delete patched.style
    component.setAttributes?.(patched)
  } catch (_) {
    /* noop */
  }
}

/** Prefer an explicit resized width; default full-bleed CTA stays 100%. */
function resolveFlowButtonWidth(style = {}, el = null) {
  const raw = String(style.width || '').trim()
  if (raw === '100%' || /^100(\.0+)?%$/.test(raw)) return '100%'

  const px = parsePx(raw)
  if (px != null && String(raw).includes('%') && el && el.offsetWidth > 0) {
    return `${Math.max(MIN_BTN_WIDTH, Math.round(el.offsetWidth))}px`
  }
  if (px != null && String(raw).endsWith('px')) {
    return `${Math.max(MIN_BTN_WIDTH, Math.round(px))}px`
  }
  if (raw && raw !== 'auto') {
    return raw
  }

  if (el) {
    const inlineW = String(el.style?.width || '').trim()
    if (inlineW && inlineW !== 'auto') {
      if (/^100(\.0+)?%$/.test(inlineW)) return '100%'
      const inlinePx = parsePx(inlineW)
      if (inlinePx != null) return `${Math.max(MIN_BTN_WIDTH, Math.round(inlinePx))}px`
      return inlineW
    }
    try {
      if (el.parentElement && el.offsetWidth > 0 && el.parentElement.offsetWidth > 0) {
        if (el.offsetWidth >= el.parentElement.offsetWidth * 0.85) {
          return '100%'
        }
      }
    } catch (_) { /* noop */ }
  }

  // Class rules like .ms-btn { width:100% } are not on the component style.
  // Treating that as auto + inline-flex overrides the class and pulls the next
  // control onto the same line after save.
  if (!raw || raw === 'auto') return '100%'
  return raw
}

function syncFlowButtonDom(el, minHeightPx, width = '100%') {
  if (!el?.style) return
  stripAbsoluteFromEl(el)
  const custom = width !== '100%'
  el.style.position = 'relative'
  el.style.width = width
  el.style.maxWidth = '100%'
  // Floor only — never lock min-width to current width (that blocks shrink).
  el.style.minWidth = custom ? `${MIN_BTN_WIDTH}px` : '0'
  el.style.height = ''
  el.style.minHeight = `${minHeightPx}px`
  el.style.boxSizing = 'border-box'
  // inline-flex + align-self so parent flex stretch cannot force full row width
  if (el.style.display !== 'none') {
    el.style.display = custom ? 'inline-flex' : 'flex'
  }
  el.style.alignItems = 'center'
  el.style.justifyContent = 'center'
  el.style.alignSelf = custom ? 'center' : 'stretch'
  el.style.flexShrink = '0'
  el.style.overflow = 'visible'
  if (el.style.visibility !== 'hidden') {
    el.style.visibility = 'visible'
  }
  if (el.style.opacity === '0') el.style.opacity = '1'
  el.style.top = ''
  el.style.left = ''
  el.style.right = ''
  el.style.bottom = ''
  el.style.margin = ''
  el.style.zIndex = ''
}

/**
 * In-card CTA only — never run on image overlays (data-tc-absolute / over image).
 * Idempotent: skip setStyle when already in-flow so component:styleUpdate cannot loop.
 * Always strips leftover style="" absolute (Grapes often keeps class=relative + attr absolute).
 */
export function keepFlowButtonInFlow(component) {
  const comp = getComp(component)
  if (!comp || !isFlowLayoutButton(comp)) return
  if (wasIntentionallyAbsolute(comp)) return

  stripAbsoluteStyleAttribute(comp)

  const prev = comp.getStyle?.() || {}
  const el = typeof component.getEl === 'function' ? component.getEl() : null
  const boxSet = (value) => value != null && String(value).trim() !== ''
  const pos = String(prev.position || '').toLowerCase()
  const hasAbsGeo =
    pos === 'absolute' ||
    pos === 'fixed' ||
    boxSet(prev.top) ||
    boxSet(prev.left) ||
    boxSet(prev.right) ||
    boxSet(prev.bottom)

  const elPos = String(el?.style?.position || '').toLowerCase()
  const elHasAbs =
    elPos === 'absolute' ||
    elPos === 'fixed' ||
    boxSet(el?.style?.top) ||
    boxSet(el?.style?.left) ||
    boxSet(el?.style?.right) ||
    boxSet(el?.style?.bottom)

  // Template CSS already sizes these (full-width CTA, text link under it).
  // Rewriting display/width on save overrides that and shifts every screen.
  // Drop a previous save's inline-flex + width:auto so the class layout comes back.
  if (!hasAbsGeo && !elHasAbs) {
    const display = String(prev.display || '').toLowerCase()
    const width = String(prev.width || '').trim()
    const hasClasses = (comp.getClasses?.() || []).length > 0
    if (hasClasses && display === 'inline-flex' && (width === 'auto' || width === '')) {
      for (const key of ['display', 'width', 'min-width', 'max-width', 'align-self', 'position']) {
        comp.removeStyle?.(key)
      }
      if (el?.style) {
        el.style.display = ''
        el.style.width = ''
        el.style.minWidth = ''
        el.style.maxWidth = ''
        el.style.alignSelf = ''
        if (el.style.position === 'relative') el.style.position = ''
      }
    }
    return
  }

  let minH = parsePx(prev['min-height']) ?? parsePx(prev.height) ?? MIN_BTN_HEIGHT
  if (!Number.isFinite(minH) || minH < MIN_BTN_HEIGHT) minH = MIN_BTN_HEIGHT

  const width = resolveFlowButtonWidth(prev, el)
  const customWidth = width !== '100%'
  // Reasonable shrink floor — never equal current width (that made handles refuse to shrink).
  const minWidth = customWidth ? `${MIN_BTN_WIDTH}px` : '0'
  const alignSelf = customWidth ? 'center' : 'stretch'

  const alreadyInFlow =
    !hasAbsGeo &&
    !elHasAbs &&
    (pos === 'relative' || pos === 'static' || pos === '') &&
    String(prev.width || '') === width &&
    String(prev['min-height'] || '') === `${minH}px` &&
    String(prev['min-width'] || '') === minWidth &&
    String(prev.display || '') === (customWidth ? 'inline-flex' : 'flex') &&
    String(prev['align-self'] || '') === alignSelf

  if (alreadyInFlow) return

  const style = {
    position: 'relative',
    width,
    'max-width': '100%',
    'min-width': minWidth,
    'min-height': `${minH}px`,
    display: customWidth ? 'inline-flex' : 'flex',
    'align-items': 'center',
    'justify-content': 'center',
    'align-self': alignSelf,
    'flex-shrink': '0',
    'box-sizing': 'border-box',
    overflow: 'visible',
    visibility: 'visible',
    'text-align': prev['text-align'] || 'center',
  }

  for (const key of [
    'background',
    'background-color',
    'color',
    'border',
    'border-radius',
    'padding',
    'font-size',
    'font-weight',
    'font-family',
    'box-shadow',
    'letter-spacing',
    'text-transform',
    'line-height',
  ]) {
    if (prev[key] != null && prev[key] !== '') style[key] = prev[key]
  }

  // Ensure button styling is preserved across device viewports
  const hasClasses = (component.getClasses?.() || []).length > 0
  if (!hasClasses) {
    if (!style['background-color'] && !style.background) {
      style['background-color'] = '#2563eb'
    }
    if (!style.color) {
      style.color = '#ffffff'
    }
    if (!style['border-radius']) {
      style['border-radius'] = '8px'
    }
    if (!style.padding) {
      style.padding = '12px 24px'
    }
    if (!style['font-weight']) {
      style['font-weight'] = '600'
    }
    if (!style['text-decoration']) {
      style['text-decoration'] = 'none'
    }
  }

  component.setStyle(style)
  try {
    component.removeStyle?.('top')
    component.removeStyle?.('left')
    component.removeStyle?.('right')
    component.removeStyle?.('bottom')
    component.removeStyle?.('z-index')
    component.removeStyle?.('height')
  } catch (_) {
    /* noop */
  }

  syncFlowButtonDom(el, minH, width)
}

export function enforceFlowButtonSize(component) {
  keepFlowButtonInFlow(component)
}

/** In-flow CTAs: width + min-height via corners and edges. Overlays use full resizer. */

export function healLiveFlowButtons(root) {
  if (!root?.querySelectorAll) return 0
  let healed = 0
  const nodes = root.querySelectorAll(
    'button, a, p, span, h1, h2, h3, h4, h5, h6, [data-action], [data-otp-action]',
  )
  nodes.forEach((el) => {
    try {
      if (el.getAttribute('data-tc-type') === 'hotspot') return
      if (
        el.getAttribute('data-tc-absolute') === '1' ||
        el.getAttribute('data-tc-absolute') === 'true'
      ) {
        return
      }
      const inlinePos = String(el.style?.position || '').toLowerCase()
      if (inlinePos === 'absolute' && (el.closest?.('[data-tc-type="image-banner"]') || el.parentElement?.querySelector?.('img'))) {
        return
      }
      const cs = el.ownerDocument?.defaultView?.getComputedStyle?.(el)
      const computedPos = String(cs?.position || '').toLowerCase()
      const isAbs = inlinePos === 'absolute' || inlinePos === 'fixed' || computedPos === 'absolute'
      if (!isAbs && !el.style.top && !el.style.left) return

      el.style.position = 'relative'
      el.style.top = ''
      el.style.left = ''
      el.style.right = ''
      el.style.bottom = ''
      el.style.zIndex = ''
      if (el.tagName === 'BUTTON' || el.tagName === 'A' || el.getAttribute('data-action')) {
        el.style.width = el.style.width || '100%'
        el.style.maxWidth = '100%'
        el.style.minWidth = '0'
        el.style.display = el.style.display || 'inline-flex'
        el.style.alignItems = el.style.alignItems || 'center'
        el.style.justifyContent = el.style.justifyContent || 'center'
        el.style.alignSelf = 'stretch'
        el.style.boxSizing = 'border-box'
        if (!el.style.minHeight) el.style.minHeight = `${MIN_BTN_HEIGHT}px`
      }
      healed += 1
    } catch (_) {
      /* noop */
    }
  })
  return healed
}

export const TEXT_SIZE_ALIGN_CANVAS_CSS = `
  button.flow-btn:not([data-tc-absolute="1"]),
  .flow-btn:not([data-tc-absolute="1"]),
  button[data-action="SUBSCRIBE"]:not([data-tc-absolute="1"]),
  button[data-action="SUBSCRIBE_ROUTE"]:not([data-tc-absolute="1"]),
  button[data-action="CONFIRM"]:not([data-tc-absolute="1"]),
  button[data-otp-action]:not([data-tc-absolute="1"]) {
    box-sizing: border-box !important;
    max-width: 100% !important;
    /* Floor only — do not !important a large min-width (blocks shrink). */
    min-width: 0 !important;
    min-height: ${MIN_BTN_HEIGHT}px;
  }
`
