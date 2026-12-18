import { getComp } from '../editorUtils'
import {
  Z_IMAGE,
  Z_OVERLAY,
  isImageComponent,
  isHotspotComponent,
} from './overlayConstants'

/**
 * Pointer is over an <img> inside the given container.
 * clientX/Y are viewport coords (from host drag events); converted into iframe space.
 */
export function dropPointHitsImage(parentEl, clientX, clientY) {
  if (!parentEl || clientX == null || clientY == null) return false
  try {
    const doc = parentEl.ownerDocument
    const win = doc.defaultView
    const frame = win?.frameElement
    let x = clientX
    let y = clientY
    if (frame) {
      const fr = frame.getBoundingClientRect()
      x = clientX - fr.left
      y = clientY - fr.top
    }
    const stack = doc.elementsFromPoint?.(x, y) || []
    return stack.some((n) => n?.tagName === 'IMG' && parentEl.contains(n))
  } catch (_) {
    return false
  }
}

/** Parent is an image/banner, or has an image sibling of this component. */
export function parentHasImageSibling(component) {
  const comp = getComp(component)
  if (!comp) return false
  const parent = comp.parent?.()
  if (!parent) return false
  if (isImageComponent(parent)) return true
  const pTc = parent.getAttributes?.()?.['data-tc-type']
  if (pTc === 'image-banner' || pTc === 'image') return true
  const kids = parent.components?.()
  if (!kids?.length) return false
  for (let i = 0; i < kids.length; i++) {
    const child = typeof kids.at === 'function' ? kids.at(i) : kids.models?.[i]
    if (child && child !== comp && isImageComponent(child)) return true
  }
  return false
}

/**
 * True when this component is meant to sit ON an image (not merely share a
 * parent that also contains an image — e.g. in-card Subscribe below a banner).
 */
export function isOverImageContext(component) {
  const comp = getComp(component)
  if (!comp) return false
  const parent = comp.parent?.()
  if (!parent) return false

  if (isImageComponent(parent)) return true
  const pTc = parent.getAttributes?.()?.['data-tc-type']
  if (pTc === 'image-banner' || pTc === 'image') return true

  const attrs = comp.getAttributes?.() || {}
  const style = comp.getStyle?.() || {}
  const isAbs =
    attrs['data-tc-absolute'] === '1' ||
    attrs['data-tc-absolute'] === 'true' ||
    String(style.position || '').toLowerCase() === 'absolute'

  if (!isAbs) return false
  return parentHasImageSibling(comp)
}

function ensureParentRelative(component) {
  const parent = component.parent?.()
  if (!parent) return
  const pStyle = parent.getStyle?.() || {}
  if (!['absolute', 'relative', 'fixed'].includes(String(pStyle.position || ''))) {
    parent.addStyle({ position: 'relative' })
  }
  const kids = parent.components?.()
  if (!kids?.length) return
  for (let i = 0; i < kids.length; i++) {
    const child = typeof kids.at === 'function' ? kids.at(i) : kids.models?.[i]
    if (child && isImageComponent(child)) {
      const cs = child.getStyle?.() || {}
      if (String(cs['z-index'] || '') !== String(Z_IMAGE)) {
        child.addStyle({ position: 'relative', 'z-index': String(Z_IMAGE) })
      }
    }
  }
}

/**
 * Mark a freeform button/link as an image overlay.
 * Do NOT call this on hotspots — they already use data-tc-type=hotspot.
 * Do NOT call during active drag/resize moves.
 */
export function markAsAbsoluteOverlay(component, extraStyle = {}) {
  const comp = getComp(component)
  if (!comp || isHotspotComponent(comp)) return

  const attrs = comp.getAttributes?.() || {}
  const already = attrs['data-tc-absolute'] === '1' || attrs['data-tc-absolute'] === 'true'
  const prev = comp.getStyle?.() || {}
  const hasExtra = extraStyle && Object.keys(extraStyle).length > 0

  // Already locked — only apply explicit placement updates (never fight live drag)
  if (already && !hasExtra) {
    ensureParentRelative(comp)
    if (String(prev['z-index'] || '') !== String(Z_OVERLAY)) {
      comp.addStyle({ 'z-index': String(Z_OVERLAY) })
    }
    return
  }

  comp.addAttributes({ 'data-tc-absolute': '1' })
  ensureParentRelative(comp)
  try {
    comp.set('draggable', true)
  } catch (_) {
    /* noop */
  }

  const patch = {
    position: 'absolute',
    'z-index': String(Z_OVERLAY),
    margin: '0',
    ...extraStyle,
  }

  // Keep existing sized box; only default to auto when width was full-bleed
  if (!extraStyle.width) {
    const w = prev.width
    if (!w || w === '100%') patch.width = 'auto'
  }
  if (!extraStyle['max-width'] && !prev['max-width']) {
    patch['max-width'] = 'calc(100% - 16px)'
  }

  comp.addStyle(patch)
}

/**
 * After drag/drop END only: if this control sits on an image, lock overlay mode.
 * Returns true when it is (or becomes) an overlay. Never mutates hotspots.
 */
export function promoteOverlayIfNeeded(component) {
  const comp = getComp(component)
  if (!comp) return false
  const attrs = comp.getAttributes?.() || {}

  // Hotspots are already overlays — just ensure image siblings stay under
  if (attrs['data-tc-type'] === 'hotspot') {
    ensureParentRelative(comp)
    return true
  }

  if (attrs['data-tc-absolute'] === '1' || attrs['data-tc-absolute'] === 'true') {
    markAsAbsoluteOverlay(comp)
    return true
  }

  const style = comp.getStyle?.() || {}
  const isAbs = String(style.position || '').toLowerCase() === 'absolute'
  if (!isAbs) return false

  // Absolute + shares parent with an image → always above the image
  if (parentHasImageSibling(comp) || isOverImageContext(comp)) {
    markAsAbsoluteOverlay(comp)
    return true
  }

  try {
    const el = component.getEl?.()
    if (!el || typeof document === 'undefined') return false
    const doc = el.ownerDocument
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) return false
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2
    const stack = doc.elementsFromPoint?.(cx, cy) || []
    const hitImg = stack.some(
      (n) => n !== el && !el.contains(n) && n.tagName === 'IMG'
    )
    if (hitImg) {
      markAsAbsoluteOverlay(component)
      return true
    }
  } catch (_) {
    /* noop */
  }

  // Absolute freeform button/link — still lift z-index so canvas img{z-index:1} doesn't cover it
  const tag = (component.get('tagName') || '').toLowerCase()
  const tc = attrs['data-tc-type']
  if (tag === 'button' || tc === 'button' || (tag === 'a' && tc !== 'hotspot')) {
    const z = parseInt(String(style['z-index'] || ''), 10)
    if (!Number.isFinite(z) || z < Z_OVERLAY) {
      component.addStyle({ 'z-index': String(Z_OVERLAY) })
    }
    return true
  }

  return false
}
