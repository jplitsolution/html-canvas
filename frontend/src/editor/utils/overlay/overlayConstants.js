import { getComp } from '../editorUtils'

export const Z_IMAGE = 1
export const Z_OVERLAY = 40
export const Z_HOTSPOT = 50

export function isImageComponent(component) {
  const comp = getComp(component)
  if (!comp) return false
  const tag = (typeof comp.get === 'function' ? comp.get('tagName') : comp.tagName) || ''
  const type = (typeof comp.get === 'function' ? comp.get('type') : comp.type) || ''
  const tc = comp.getAttributes?.()?.['data-tc-type']
  const tagLower = tag.toLowerCase()
  return tagLower === 'img' || type === 'image' || tc === 'image' || tc === 'image-banner'
}

export function isHotspotComponent(component) {
  const comp = getComp(component)
  if (!comp) return false
  return comp.getAttributes?.()?.['data-tc-type'] === 'hotspot'
}

/** Tight containing block so hotspot % tracks the image, not the page. */
export const IMAGE_BANNER_STYLE = {
  position: 'relative',
  display: 'block',
  width: '100%',
  'max-width': '100%',
  overflow: 'visible',
  height: 'auto',
  'max-height': 'none',
  margin: '0 auto',
  'line-height': '0',
}

export function isImageBannerHost(target) {
  if (!target) return false
  if (typeof target.getAttribute === 'function') {
    return target.getAttribute('data-tc-type') === 'image-banner'
  }
  return target.getAttributes?.()?.['data-tc-type'] === 'image-banner'
}

/** Grapes must resize in px — height:% against an auto-height banner does not apply. */
export const HOTSPOT_RESIZABLE = {
  tl: 1,
  tc: 1,
  tr: 1,
  cl: 1,
  cr: 1,
  bl: 1,
  bc: 1,
  br: 1,
  minDim: 10,
  ratioDefault: 0,
  unitWidth: 'px',
  unitHeight: 'px',
  currentUnit: 0,
}
