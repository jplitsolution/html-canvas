import {
  Z_HOTSPOT,
  IMAGE_BANNER_STYLE,
  HOTSPOT_RESIZABLE,
  isHotspotComponent,
  isImageBannerHost,
} from './overlayConstants'
import {
  remapHotspotToAnchor,
  imageBoxReady,
  applyBannerHostStyle,
  ensureImageLayout,
  coverFullBox,
  applyCoverFullToEl,
  findHotspotImageEl,
  findImageSiblingComponent,
  findImageComponentDeep,
  syncHotspotElToModel,
  wrapImageAsBanner,
  defaultHotspotBox,
  normalizeHotspotBox,
  clearHotspotGeometryRules,
  hrefIsNavigationTarget,
  applyHotspotChrome,
  hasPercentGeometry,
} from './hotspotGeometry'

/** Live DOM: wrap image + hotspot so the hotspot stays glued on resize. */
export function pinLiveHotspotToImage(hotspotEl) {
  if (!hotspotEl?.parentElement) return hotspotEl.parentElement
  const parent = hotspotEl.parentElement
  if (isImageBannerHost(parent)) {
    applyBannerHostStyle(parent)
    if (hotspotEl.getAttribute('data-tc-pinned') === '1') return parent
    const img = parent.querySelector?.('img')
    if (img && imageBoxReady(img) && remapHotspotToAnchor(hotspotEl, img)) {
      hotspotEl.setAttribute('data-tc-pinned', '1')
    }
    return parent
  }

  const siblingBanner = Array.from(parent.children).find(
    (n) => n !== hotspotEl && isImageBannerHost(n),
  )
  if (siblingBanner) {
    const img = siblingBanner.querySelector('img') || siblingBanner
    if (!imageBoxReady(img)) return parent
    remapHotspotToAnchor(hotspotEl, img)
    siblingBanner.appendChild(hotspotEl)
    applyBannerHostStyle(siblingBanner)
    hotspotEl.setAttribute('data-tc-pinned', '1')
    return siblingBanner
  }

  const img = findHotspotImageEl(hotspotEl)
  if (!img) return parent

  const imgBanner = img.closest?.('[data-tc-type="image-banner"]')
  if (imgBanner && imgBanner !== hotspotEl) {
    remapHotspotToAnchor(hotspotEl, img)
    imgBanner.appendChild(hotspotEl)
    applyBannerHostStyle(imgBanner)
    hotspotEl.setAttribute('data-tc-pinned', '1')
    return imgBanner
  }

  if (!imageBoxReady(img)) return parent

  remapHotspotToAnchor(hotspotEl, img)

  const wrap = parent.ownerDocument.createElement('div')
  wrap.setAttribute('data-tc-type', 'image-banner')
  applyBannerHostStyle(wrap)
  const imgParent = img.parentElement || parent
  imgParent.insertBefore(wrap, img)
  wrap.appendChild(img)
  wrap.appendChild(hotspotEl)
  hotspotEl.setAttribute('data-tc-pinned', '1')
  return wrap
}

/** Scale image+hotspots together after pin, so the CTA stays in view without moving the hotspot %. */
export function fitCreativeToViewport(root) {
  if (!root?.querySelectorAll) return
  const win = root.ownerDocument?.defaultView || (typeof window !== 'undefined' ? window : null)
  if (!win) return
  const maxH = Math.max(160, Math.round((win.visualViewport?.height || win.innerHeight || 800) - 4))
  const banners = root.querySelectorAll('[data-tc-type="image-banner"]')
  banners.forEach((el) => {
    el.style.transform = 'none'
    el.style.marginBottom = ''
    const h = el.scrollHeight || el.offsetHeight || 0
    if (h <= maxH + 8) return
    const scale = maxH / h
    el.style.transformOrigin = 'top center'
    el.style.transform = `scale(${scale})`
    el.style.marginBottom = `${Math.round(-h * (1 - scale))}px`
  })
}

/** Move hotspot onto the image banner host (Grapes), remapping % to the image. */
export function pinEditorHotspotToImage(component) {
  if (!isHotspotComponent(component)) return
  const parent = component.parent?.()
  if (!parent) return
  const hotspotEl = component.getEl?.()

  if (isImageBannerHost(parent)) {
    parent.addStyle?.(IMAGE_BANNER_STYLE)
    const hostEl = parent.getEl?.()
    if (hostEl) applyBannerHostStyle(hostEl)
    ensureImageLayout(hostEl?.querySelector?.('img'))
    // Already on the image box — do not re-measure. Remap on resize/drag-end
    // overwrote Grapes' new px size and snapped the hotspot back.
    return
  }

  const img = findImageSiblingComponent(component) || findImageComponentDeep(parent, component)
  if (!img) return
  const imgEl =
    String(img.get?.('tagName') || '').toLowerCase() === 'img'
      ? img.getEl?.()
      : img.getEl?.()?.querySelector?.('img') || img.getEl?.()
  ensureImageLayout(imgEl)
  if (hotspotEl && imgEl && imageBoxReady(imgEl)) {
    remapHotspotToAnchor(hotspotEl, imgEl)
    syncHotspotElToModel(component, hotspotEl)
  }
  const host = wrapImageAsBanner(img)
  if (host) host.addStyle?.(IMAGE_BANNER_STYLE)
  const hostEl = host?.getEl?.()
  if (hostEl) applyBannerHostStyle(hostEl)
  if (!host || component.parent?.() === host) return
  if (parent?.components) {
    try {
      parent.components().remove(component, { temporary: true })
    } catch (_) {
      try { parent.components().remove(component) } catch (_) { /* noop */ }
    }
  }
  if (typeof host.append === 'function') host.append(component)
  else host.components?.()?.add?.(component)
}

/** After Grapes resize: save the on-screen box as % of the image (do not heal/remap from stale %). */
export function persistEditorHotspotBox(component) {
  if (!isHotspotComponent(component)) return
  const el = component.getEl?.()
  const parentEl = component.parent?.()?.getEl?.()
  if (!el || !parentEl) return
  const img = parentEl.querySelector?.('img')
  const anchor = img && imageBoxReady(img) ? img : parentEl
  if (!remapHotspotToAnchor(el, anchor)) return
  syncHotspotElToModel(component, el)
}

/**
 * Editor interaction uses pixels so handles can actually change size.
 * Convert back to % of the image only on Save (healEditorHotspot).
 */
export function freezeHotspotToPixels(component) {
  if (!isHotspotComponent(component)) return
  try {
    component.set?.({
      resizable: HOTSPOT_RESIZABLE,
      draggable: true,
      locked: false,
    })
  } catch (_) {
    /* noop */
  }
  const cover =
    component.getAttributes?.()?.['data-tc-cover-full'] === '1' ||
    component.getAttributes?.()?.['data-tc-cover-full'] === 'true'
  if (cover) {
    coverHotspotFullImage(component)
    return
  }
  const el = component.getEl?.()
  const parentEl = component.parent?.()?.getEl?.()
  if (!el || !parentEl) return
  const img = parentEl.querySelector?.('img')
  const anchor = img || parentEl
  const ar = anchor.getBoundingClientRect?.()
  const er = el.getBoundingClientRect?.()
  if (!ar || !er || ar.width < 8 || ar.height < 8) return
  const left = Math.round(er.left - ar.left)
  const top = Math.round(er.top - ar.top)
  const width = Math.max(10, Math.round(er.width))
  const height = Math.max(10, Math.round(er.height))
  el.style.position = 'absolute'
  el.style.left = `${left}px`
  el.style.top = `${top}px`
  el.style.width = `${width}px`
  el.style.height = `${height}px`
  el.style.right = 'auto'
  el.style.bottom = 'auto'
  el.style.minHeight = '0px'
  el.style.minWidth = '0px'
  syncHotspotElToModel(component, el)
}

/**
 * Stretch the hotspot to the image using % (not canvas px) so it stays
 * glued when the screen / device width changes.
 */
export function coverHotspotFullImage(component) {
  if (!isHotspotComponent(component)) return
  try {
    pinEditorHotspotToImage(component)
  } catch (_) {
    /* noop */
  }
  try {
    const attrs = { ...(component.getAttributes?.() || {}), 'data-tc-cover-full': '1' }
    component.setAttributes?.(attrs)
  } catch (_) {
    /* noop */
  }

  const parent = component.parent?.()
  const parentEl = parent?.getEl?.()
  const img = parentEl?.querySelector?.('img') || findHotspotImageEl(component.getEl?.())
  if (parent) parent.addStyle?.(IMAGE_BANNER_STYLE)
  if (parentEl) applyBannerHostStyle(parentEl)
  ensureImageLayout(img)

  const box = coverFullBox()
  try {
    component.addStyle?.(box)
  } catch (_) {
    /* noop */
  }

  const el = component.getEl?.()
  applyCoverFullToEl(el)

  if (img && img.tagName === 'IMG' && img.complete === false) {
    img.addEventListener('load', () => coverHotspotFullImage(component), { once: true })
  }
}

/**
 * Repair hotspots after load / bad saves / drag-end:
 * - Ensure data-action so preview clicks fire the flow (only when no URL/page target)
 * - Keep HTML5 draggable=true — Grapes ComponentView listens to dragstart → tlb-move
 *   (absolute Canva drag). Stripping it made hotspots un-grabbable while the toolbar
 *   move handle is also hidden.
 * - Convert px geometry → % so preview stays aligned
 * - Strip cursor:move leftovers from absolute drag
 */
export function healEditorHotspot(component, editor, { geometry = 'percent' } = {}) {
  if (!isHotspotComponent(component)) return

  const attrs = { ...(component.getAttributes?.() || {}) }
  let attrsChanged = false
  if (attrs['data-tc-absolute']) {
    delete attrs['data-tc-absolute']
    attrsChanged = true
  }

  const href = String(attrs.href || '').trim()
  const hasNav = hrefIsNavigationTarget(href)

  // "Open a website" / page / anchor clear data-action on purpose.
  // Never re-force SUBSCRIBE over that — save was resetting the dropdown to
  // "Continue signup flow".
  if (
    attrs['data-action'] === 'SUBSCRIBE' &&
    hasNav &&
    !attrs['data-actions']
  ) {
    delete attrs['data-action']
    attrsChanged = true
  } else if (!attrs['data-action'] && !attrs['data-actions'] && !hasNav) {
    // Empty hotspot with no URL — default to signup so preview clicks still work
    attrs['data-action'] = 'SUBSCRIBE'
    attrsChanged = true
  }

  if (!attrs.href) {
    attrs.href = '#'
    attrsChanged = true
  }
  if (attrsChanged) {
    try {
      component.setAttributes(attrs)
    } catch (_) {
      /* noop */
    }
  }

  try {
    component.set({
      type: 'hotspot',
      draggable: true,
      selectable: true,
      hoverable: true,
      highlightable: true,
      locked: false,
      resizable: HOTSPOT_RESIZABLE,
    })
  } catch (_) {
    /* noop */
  }

  try {
    pinEditorHotspotToImage(component)
  } catch (_) {
    /* noop */
  }

  const el = component.getEl?.()
  // Grapes initiates absolute drag via HTML5 dragstart → tlb-move. Must stay true.
  if (el) {
    el.setAttribute('draggable', 'true')
  }

  const parent = component.parent?.()
  const parentEl = parent?.getEl?.()
  if (parentEl) {
    const pStyle = parent.getStyle?.() || {}
    if (!['absolute', 'relative', 'fixed'].includes(String(pStyle.position || ''))) {
      parent.addStyle?.({ position: 'relative' })
    }
  }

  if (!el || !parentEl) {
    // No DOM yet — still enforce base styles on the model
    const style = component.getStyle?.() || {}
    const patch = {
      position: 'absolute',
      display: 'block',
      'text-decoration': 'none',
      'z-index': String(Z_HOTSPOT),
      'pointer-events': 'auto',
      cursor: 'pointer',
    }
    if (!style.top && !style.left) Object.assign(patch, defaultHotspotBox(false))
    component.addStyle(patch)
    return
  }

  const coverFull =
    attrs['data-tc-cover-full'] === '1' || attrs['data-tc-cover-full'] === 'true'

  if (geometry === 'pixels') {
    freezeHotspotToPixels(component)
    return
  }

  // Sync model → DOM when Grapes left styles only on the component
  const modelStyle = component.getStyle?.() || {}
  for (const key of ['left', 'top', 'width', 'height']) {
    if (!el.style[key] && modelStyle[key]) {
      el.style[key] = String(modelStyle[key])
    }
  }

  // Already % of the image banner — persist to the Grapes model so Save matches canvas
  if (!coverFull && hasPercentGeometry(el) && isImageBannerHost(parent)) {
    syncHotspotElToModel(component, el)
    component.addStyle({
      position: 'absolute',
      display: 'block',
      'text-decoration': 'none',
      'z-index': String(Z_HOTSPOT),
      'pointer-events': 'auto',
      cursor: 'pointer',
    })
    return
  }

  const box = normalizeHotspotBox(el, parentEl, { coverFull })
  if (!box) return

  clearHotspotGeometryRules(component, editor, el)

  try {
    component.removeStyle?.('right')
    component.removeStyle?.('bottom')
    component.removeStyle?.('margin')
    component.removeStyle?.('margin-top')
    component.removeStyle?.('margin-left')
  } catch (_) {
    /* noop */
  }

  if (coverFull) {
    component.setStyle(box)
  } else {
    const { right: _r, bottom: _b, ...rest } = box
    component.setStyle(rest)
    try {
      component.removeStyle?.('right')
      component.removeStyle?.('bottom')
    } catch (_) {
      /* noop */
    }
  }

  if (el?.style && box) {
    el.style.position = 'absolute'
    el.style.left = box.left
    el.style.top = box.top
    el.style.width = box.width
    el.style.height = box.height
    el.style.right = coverFull ? '0%' : ''
    el.style.bottom = coverFull ? '0%' : ''
  }
}

/** Live funnel: make hotspots clickable + convert px → % once (don't re-snap). */
export function healLiveHotspots(root, pageType) {
  if (!root?.querySelectorAll) return
  const page = String(pageType || '').toUpperCase()
  const defaultAction =
    page === 'CONFIRM' ? 'CONFIRM' : page === 'HOME' ? 'SUBSCRIBE' : null

  root.querySelectorAll('[data-tc-type="hotspot"]').forEach((el) => {
    try {
      const href = (el.getAttribute('href') || '').trim()
      const hasNav = hrefIsNavigationTarget(href)

      // Don't overwrite "Open a website" / page / anchor with SUBSCRIBE
      if (
        el.getAttribute('data-action') === 'SUBSCRIBE' &&
        hasNav &&
        !el.hasAttribute('data-actions')
      ) {
        el.removeAttribute('data-action')
      } else if (
        !el.getAttribute('data-action') &&
        !el.hasAttribute('data-actions') &&
        defaultAction &&
        !hasNav
      ) {
        el.setAttribute('data-action', defaultAction)
      }
      if (!el.getAttribute('href')) el.setAttribute('href', '#')
      el.removeAttribute('draggable')

      pinLiveHotspotToImage(el)

      const parent = el.parentElement
      if (!parent) return
      const cs = parent.ownerDocument?.defaultView?.getComputedStyle?.(parent)
      if (cs && cs.position === 'static') {
        parent.style.position = 'relative'
      }

      const coverFull =
        el.getAttribute('data-tc-cover-full') === '1' ||
        el.getAttribute('data-tc-cover-full') === 'true'

      // Pinned to the image banner — keep % of the image, do not re-base on the page.
      if (!coverFull && isImageBannerHost(parent) && hasPercentGeometry(el)) {
        applyHotspotChrome(el)
        el.style.right = ''
        el.style.bottom = ''
        return
      }

      // Image not ready yet — do not convert % against the tall page wrapper.
      if (!coverFull && !isImageBannerHost(parent)) {
        applyHotspotChrome(el)
        return
      }

      const box = normalizeHotspotBox(el, parent, { coverFull })
      if (!box) {
        applyHotspotChrome(el)
        return
      }

      applyHotspotChrome(el)
      el.style.top = box.top
      el.style.left = box.left
      el.style.width = box.width
      el.style.height = box.height
      if (coverFull) {
        el.style.right = '0'
        el.style.bottom = '0'
      } else {
        el.style.right = ''
        el.style.bottom = ''
      }
    } catch (_) {
      /* noop */
    }
  })
}
