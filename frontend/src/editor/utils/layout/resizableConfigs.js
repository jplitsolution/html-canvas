import { getComp } from '../editorUtils'
import {
  TEXT_TAGS,
  MIN_BTN_HEIGHT,
  MIN_BTN_WIDTH,
  parsePx,
  isButtonLikeComponent,
  isFlowLayoutButton,
  isTextSizedComponent,
  wasIntentionallyAbsolute,
} from './layoutPredicates'
import { keepFlowButtonInFlow, stripAbsoluteStyleAttribute } from './buttonFlowGuard'

export const FLOW_BUTTON_RESIZABLE = {
  tl: 1,
  tc: 1,
  tr: 1,
  cl: 1,
  cr: 1,
  bl: 1,
  bc: 1,
  br: 1,
  // minDim applies to both axes; keep near height floor (width has its own MIN_BTN_WIDTH in heal).
  minDim: MIN_BTN_WIDTH,
  ratioDefault: 0,
  // Force px — inheriting unit from width:100% made Grapes write % and fight shrink.
  unitWidth: 'px',
  unitHeight: 'px',
  currentUnit: 0,
  keyWidth: 'width',
  keyHeight: 'min-height',
}

export const OVERLAY_BUTTON_RESIZABLE = {
  tl: 1,
  tc: 1,
  tr: 1,
  cl: 1,
  cr: 1,
  bl: 1,
  bc: 1,
  br: 1,
  minDim: 24,
  ratioDefault: 0,
}

export function configureFlowButtonResizable(component) {
  const comp = getComp(component)
  if (!comp || !isFlowLayoutButton(comp)) return
  if (wasIntentionallyAbsolute(comp)) {
    comp.set('resizable', OVERLAY_BUTTON_RESIZABLE)
    return
  }
  comp.set('resizable', FLOW_BUTTON_RESIZABLE)
}

const BLOCK_CONTAINER_TAGS = new Set([
  'section',
  'header',
  'footer',
  'nav',
  'main',
  'div',
  'article',
  'aside',
  'form',
])

/** In-flow blocks/sections: grow length via min-height so content is not clipped. */
export const FLOW_BLOCK_RESIZABLE = {
  tl: 1,
  tc: 1,
  tr: 1,
  cl: 1,
  cr: 1,
  bl: 1,
  bc: 1,
  br: 1,
  minDim: 40,
  ratioDefault: 0,
  keyHeight: 'min-height',
}

/** Absolute overlays keep height (not min-height) so freeform boxes resize as expected. */
export const ABSOLUTE_BLOCK_RESIZABLE = {
  tl: 1,
  tc: 1,
  tr: 1,
  cl: 1,
  cr: 1,
  bl: 1,
  bc: 1,
  br: 1,
  minDim: 40,
  ratioDefault: 0,
}

/** Text, badges, inputs — border drag resize (width + height). */
export const INLINE_ELEMENT_RESIZABLE = {
  tl: 1,
  tc: 1,
  tr: 1,
  cl: 1,
  cr: 1,
  bl: 1,
  bc: 1,
  br: 1,
  minDim: 16,
  ratioDefault: 0,
}

/** Sections / generic containers users expect to stretch — not text, CTAs, images, hotspots. */
export function isResizableBlockContainer(component) {
  const comp = getComp(component)
  if (!comp) return false
  if (isButtonLikeComponent(comp) || isFlowLayoutButton(comp)) return false

  const tag = (typeof comp.get === 'function' ? comp.get('tagName') : comp.tagName) || ''
  const type = (typeof comp.get === 'function' ? comp.get('type') : comp.type) || ''
  const attrs = comp.getAttributes?.() || {}
  const tcType = attrs['data-tc-type']
  const tagLower = tag.toLowerCase()

  if (type === 'wrapper' || tagLower === 'body' || tagLower === 'html') return false
  if (tcType === 'hotspot' || tcType === 'button' || tcType === 'image') return false
  if (type === 'image' || tagLower === 'img') return false
  if (TEXT_TAGS.has(tagLower) || type === 'text') return false

  if (tcType === 'section' || tcType === 'image-banner') return true
  return BLOCK_CONTAINER_TAGS.has(tagLower)
}

export function configureBlockResizable(component) {
  const comp = getComp(component)
  if (!comp || !isResizableBlockContainer(comp)) return
  const style = comp.getStyle?.() || {}
  const isAbs =
    String(style.position || '').toLowerCase() === 'absolute' ||
    comp.getAttributes?.()?.['data-tc-absolute'] === '1'
  comp.set('resizable', isAbs ? ABSOLUTE_BLOCK_RESIZABLE : FLOW_BLOCK_RESIZABLE)
}

/**
 * Turn on border resize handles for almost any selected canvas element.
 * Grapes defaults many types (text/span) to resizable:false — operators then
 * can drag but cannot shrink/grow by grabbing the blue outline.
 */
export function ensureComponentResizable(component) {
  const comp = getComp(component)
  if (!comp) return false

  const tag = String((typeof comp.get === 'function' ? comp.get('tagName') : comp.tagName) || '').toLowerCase()
  const type = String((typeof comp.get === 'function' ? comp.get('type') : comp.type) || '').toLowerCase()
  const attrs = comp.getAttributes?.() || {}
  const tcType = attrs['data-tc-type']

  if (type === 'wrapper' || tag === 'body' || tag === 'html') return false

  if (tcType === 'hotspot') {
    // Hotspot geometry is managed elsewhere; leave its config alone.
    return Boolean(comp.get('resizable'))
  }

  if (isFlowLayoutButton(comp) || isButtonLikeComponent(comp)) {
    configureFlowButtonResizable(comp)
    return true
  }

  if (type === 'image' || tag === 'img' || tcType === 'image') {
    comp.set('resizable', true)
    return true
  }

  if (isResizableBlockContainer(comp)) {
    configureBlockResizable(comp)
    return true
  }

  // Text, spans (country badge), inputs, labels, etc.
  if (
    TEXT_TAGS.has(tag) ||
    type === 'text' ||
    type === 'label' ||
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    tag === 'img' ||
    tag === 'svg' ||
    tag === 'i' ||
    tag === 'strong' ||
    tag === 'em'
  ) {
    // Do not mutate display here — addStyle during select shifts layout after Grapes
    // places tools, which makes the resize box appear below the element.
    comp.set('resizable', INLINE_ELEMENT_RESIZABLE)
    return true
  }

  // Fallback: any other element operators click should grow/shrink
  if (!comp.get('resizable')) {
    comp.set('resizable', INLINE_ELEMENT_RESIZABLE)
  }
  return true
}

export function applyTextSizeAlignment(component, opts = {}) {
  const comp = getComp(component)
  if (!comp || typeof comp.addStyle !== 'function') return
  if (!isTextSizedComponent(comp)) return

  if (isFlowLayoutButton(comp) && !wasIntentionallyAbsolute(comp)) {
    keepFlowButtonInFlow(comp)
    return
  }

  const style = comp.getStyle?.() || {}
  const heightPx = parsePx(style.height) ?? parsePx(style['min-height'])
  if (!opts.force && (heightPx == null || heightPx <= 0)) return

  const buttonLike = isButtonLikeComponent(comp)
  const patch = {
    'box-sizing': 'border-box',
    'line-height': '1.25',
    overflow: 'visible',
  }

  if (buttonLike) {
    patch.display = 'inline-flex'
    patch['align-items'] = 'center'
    patch['justify-content'] = 'center'
    patch['text-align'] = style['text-align'] || 'center'
    if (heightPx < MIN_BTN_HEIGHT) patch['min-height'] = `${MIN_BTN_HEIGHT}px`
  } else {
    patch.display = 'flex'
    patch['align-items'] = 'center'
    patch['justify-content'] =
      style['text-align'] === 'right'
        ? 'flex-end'
        : style['text-align'] === 'center'
          ? 'center'
          : 'flex-start'
  }

  comp.addStyle(patch)
}



export function healFlowButtonsInEditor(editor) {
  const wrapper = editor?.getWrapper?.()
  if (!wrapper) return 0
  let healed = 0
  const walk = (cmp) => {
    if (isFlowLayoutButton(cmp)) {
      if (wasIntentionallyAbsolute(cmp)) {
        configureFlowButtonResizable(cmp)
      } else {
        keepFlowButtonInFlow(cmp)
        configureFlowButtonResizable(cmp)
        healed += 1
      }
    } else if (isTextSizedComponent(cmp) && !wasIntentionallyAbsolute(cmp)) {
      stripAbsoluteStyleAttribute(cmp)
      const st = cmp.getStyle?.() || {}
      if (st.position === 'absolute' || st.position === 'fixed' || st.top != null || st.left != null) {
        cmp.addStyle({ position: 'relative' })
        cmp.removeStyle?.('top')
        cmp.removeStyle?.('left')
        cmp.removeStyle?.('right')
        cmp.removeStyle?.('bottom')
        cmp.removeStyle?.('z-index')
        healed += 1
      }
    }
    cmp.components?.()?.forEach?.(walk)
  }
  walk(wrapper)
  return healed
}
