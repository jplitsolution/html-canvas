import { isOverImageContext } from '../overlayStacking'
import { getComp } from '../editorUtils'

/**
 * Flow-button resize safety for in-card CTAs only.
 * Absolute overlays on images use data-tc-absolute=1 and are left alone.
 */

export const TEXT_TAGS = new Set([
  'button',
  'a',
  'p',
  'span',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'label',
  'li',
])


export const MIN_BTN_HEIGHT = 44
/** Horizontal shrink floor — must stay well below typical CTA widths. */
export const MIN_BTN_WIDTH = 48

export function parsePx(value) {
  if (value == null || value === '') return null
  const n = parseFloat(String(value))
  return Number.isFinite(n) ? n : null
}

export function isButtonLikeComponent(component) {
  const comp = getComp(component)
  if (!comp) return false
  const tag = (typeof comp.get === 'function' ? comp.get('tagName') : comp.tagName) || ''
  const type = (typeof comp.get === 'function' ? comp.get('type') : comp.type) || ''
  const attrs = comp.getAttributes?.() || {}
  const tcType = attrs['data-tc-type']
  const tagLower = tag.toLowerCase()
  return (
    tagLower === 'button' ||
    type === 'link' ||
    tcType === 'button' ||
    (tagLower === 'a' && tcType !== 'hotspot')
  )
}

export function isTextSizedComponent(component) {
  const comp = getComp(component)
  if (!comp) return false
  const tag = (typeof comp.get === 'function' ? comp.get('tagName') : comp.tagName) || ''
  const type = (typeof comp.get === 'function' ? comp.get('type') : comp.type) || ''
  const attrs = comp.getAttributes?.() || {}
  const tcType = attrs['data-tc-type']

  if (tcType === 'hotspot') return false
  if (isButtonLikeComponent(comp)) return true
  if (TEXT_TAGS.has(tag.toLowerCase()) || type === 'text') return true
  return false
}

export function isFlowLayoutButton(component) {
  const comp = getComp(component)
  if (!comp || !isButtonLikeComponent(comp)) return false
  const attrs = comp.getAttributes?.() || {}
  if (attrs['data-tc-type'] === 'hotspot') return false

  return true
}

/**
 * Hotspots, marked image overlays, or absolute controls sitting on an image.
 *
 * IMPORTANT: bare `position:absolute` + top/left is NOT enough. Grapes Canva-drag
 * often leaves those styles on in-card OTP/SUBSCRIBE CTAs without data-tc-absolute.
 * Preview then positions them against page-wrapper (full width) → button floats
 * outside the card while the canvas still looks fine (class says relative).
 * drag:end must call markAsAbsoluteOverlay so real overlays get the flag.
 */
export function wasIntentionallyAbsolute(component) {
  const comp = getComp(component)
  if (!comp) return false
  const attrs = comp.getAttributes?.() || {}
  if (attrs['data-tc-type'] === 'hotspot') return true
  if (attrs['data-tc-absolute'] === '1' || attrs['data-tc-absolute'] === 'true') return true

  const style = comp.getStyle?.() || {}
  const pos = String(style.position || '').toLowerCase()
  if (pos === 'absolute' && isOverImageContext(comp)) return true
  return false
}
