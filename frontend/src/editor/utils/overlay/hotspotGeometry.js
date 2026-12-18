import {
  Z_HOTSPOT,
  IMAGE_BANNER_STYLE,
  isImageComponent,
  isImageBannerHost,
} from './overlayConstants'

export function directChildImageEl(parentEl) {
  if (!parentEl?.children) return null
  for (const child of parentEl.children) {
    if (child?.tagName === 'IMG') return child
  }
  return null
}

export function clampPct(n, min = 0, max = 100) {
  const v = Number(n)
  if (!Number.isFinite(v)) return min
  return Math.max(min, Math.min(max, v))
}

/** Keep the user's width/height; shift left/top so the box stays on the image. */
export function fitBoxPct(left, top, width, height) {
  width = clampPct(width, 1, 100)
  height = clampPct(height, 1, 100)
  left = clampPct(left, 0, 100 - width)
  top = clampPct(top, 0, 100 - height)
  return { left, top, width, height }
}

/** Rewrite hotspot geometry so % is relative to the image box, not a taller parent. */
export function remapHotspotToAnchor(hotspotEl, anchorEl) {
  if (!hotspotEl || !anchorEl) return false
  const er = hotspotEl.getBoundingClientRect?.()
  const ar = anchorEl.getBoundingClientRect?.()
  if (!er || !ar || ar.width < 8 || ar.height < 8 || er.width < 4 || er.height < 4) {
    return false
  }
  let left = ((er.left - ar.left) / ar.width) * 100
  let top = ((er.top - ar.top) / ar.height) * 100
  let width = (er.width / ar.width) * 100
  let height = (er.height / ar.height) * 100
  ;({ left, top, width, height } = fitBoxPct(left, top, width, height))
  hotspotEl.style.position = 'absolute'
  hotspotEl.style.left = `${left.toFixed(2)}%`
  hotspotEl.style.top = `${top.toFixed(2)}%`
  hotspotEl.style.width = `${width.toFixed(2)}%`
  hotspotEl.style.height = `${height.toFixed(2)}%`
  hotspotEl.style.right = ''
  hotspotEl.style.bottom = ''
  return true
}

export function imageBoxReady(img) {
  if (!img) return false
  const r = img.getBoundingClientRect?.()
  if (!r || r.width < 8 || r.height < 8) return false
  if (img.tagName === 'IMG' && img.complete === false) return false
  if (img.tagName === 'IMG' && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const expectedH = r.width * (img.naturalHeight / img.naturalWidth)
    if (expectedH > 8 && Math.abs(r.height - expectedH) > Math.max(12, expectedH * 0.2)) {
      return false
    }
  }
  return true
}

export function applyBannerHostStyle(el) {
  if (!el?.style) return
  el.style.position = 'relative'
  el.style.display = 'block'
  el.style.width = '100%'
  el.style.maxWidth = '100%'
  el.style.overflow = 'visible'
  el.style.height = 'auto'
  el.style.maxHeight = 'none'
  el.style.marginLeft = 'auto'
  el.style.marginRight = 'auto'
  el.style.lineHeight = '0'
}

/** Keep the image in-flow so a 100% hotspot can hug it at any screen size. */
export function ensureImageLayout(img) {
  if (!img?.style) return
  img.style.display = 'block'
  img.style.width = '100%'
  img.style.maxWidth = '100%'
  img.style.height = 'auto'
  img.style.maxHeight = 'none'
  img.style.objectFit = 'contain'
  const nw = Number(img.naturalWidth) || 0
  const nh = Number(img.naturalHeight) || 0
  if (nw > 0 && nh > 0) {
    img.style.aspectRatio = `${nw} / ${nh}`
  }
}

export function coverFullBox() {
  return hotspotChrome({
    top: '0%',
    left: '0%',
    width: '100%',
    height: '100%',
    right: '0%',
    bottom: '0%',
  })
}

export function applyCoverFullToEl(el) {
  if (!el?.style) return
  el.style.position = 'absolute'
  el.style.display = 'block'
  el.style.top = '0%'
  el.style.left = '0%'
  el.style.width = '100%'
  el.style.height = '100%'
  el.style.right = '0%'
  el.style.bottom = '0%'
  el.style.boxSizing = 'border-box'
  el.setAttribute('data-tc-cover-full', '1')
}

export function findHotspotImageEl(hotspotEl) {
  const parent = hotspotEl?.parentElement
  if (!parent) return null
  const direct = directChildImageEl(parent)
  if (direct) return direct
  let sib = hotspotEl.previousElementSibling
  while (sib) {
    if (sib.tagName === 'IMG') return sib
    const inner = sib.querySelector?.('img')
    if (inner) return inner
    sib = sib.previousElementSibling
  }
  sib = hotspotEl.nextElementSibling
  while (sib) {
    if (sib.tagName === 'IMG') return sib
    const inner = sib.querySelector?.('img')
    if (inner) return inner
    sib = sib.nextElementSibling
  }
  return parent.querySelector?.('img')
}

/** GrapesJS: wrap an <img> in image-banner so hotspot % uses the image box. */
export function wrapImageAsBanner(imgCmp) {
  if (!imgCmp) return null
  const parent = imgCmp.parent?.()
  if (!parent) return imgCmp
  if (isImageBannerHost(parent)) {
    parent.addStyle?.(IMAGE_BANNER_STYLE)
    return parent
  }
  const coll = parent.components?.()
  if (!coll?.add) return parent
  const idx = typeof imgCmp.index === 'function' ? imgCmp.index() : 0
  const added = coll.add(
    {
      tagName: 'div',
      attributes: { 'data-tc-type': 'image-banner' },
      style: { ...IMAGE_BANNER_STYLE },
    },
    { at: idx },
  )
  const host = Array.isArray(added) ? added[0] : added
  if (!host) return parent
  if (parent?.components) {
    try {
      parent.components().remove(imgCmp, { temporary: true })
    } catch (_) {
      try { parent.components().remove(imgCmp) } catch (_) { /* noop */ }
    }
  }
  if (typeof host.append === 'function') host.append(imgCmp)
  else host.components?.()?.add?.(imgCmp)
  return host
}

export function isImgLikeComponent(cmp) {
  if (!cmp || isImageBannerHost(cmp)) return false
  const tag = String(cmp.get?.('tagName') || '').toLowerCase()
  const tc = cmp.getAttributes?.()?.['data-tc-type']
  return tag === 'img' || tc === 'image'
}

export function findImageSiblingComponent(hotspotCmp) {
  const parent = hotspotCmp?.parent?.()
  const kids = parent?.components?.()
  if (!kids) return null
  const len = kids.length || 0
  for (let i = 0; i < len; i++) {
    const child = typeof kids.at === 'function' ? kids.at(i) : kids.models?.[i]
    if (child && child !== hotspotCmp && isImageComponent(child)) return child
  }
  return null
}

export function findImageComponentDeep(root, skip) {
  if (!root) return null
  if (root !== skip && isImgLikeComponent(root)) return root
  const kids = root.components?.()
  const len = kids?.length || 0
  for (let i = 0; i < len; i++) {
    const child = typeof kids.at === 'function' ? kids.at(i) : kids.models?.[i]
    if (!child || child === skip) continue
    const found = findImageComponentDeep(child, skip)
    if (found) return found
  }
  return null
}

export function syncHotspotElToModel(component, el) {
  if (!component?.addStyle || !el?.style) return
  const left = el.style.left
  const top = el.style.top
  const width = el.style.width
  const height = el.style.height
  if (!left && !top) return
  component.addStyle({
    position: 'absolute',
    left,
    top,
    width,
    height,
    display: 'block',
    'text-decoration': 'none',
    'z-index': String(Z_HOTSPOT),
    'pointer-events': 'auto',
    cursor: 'pointer',
  })
  try {
    component.removeStyle?.('right')
    component.removeStyle?.('bottom')
  } catch (_) {
    /* noop */
  }
}

export function pct(n, fallback = 0) {
  const v = Math.max(0, Math.min(100, n))
  return `${Number.isFinite(v) ? v.toFixed(2) : fallback}%`
}

export function defaultHotspotBox(isRight) {
  return {
    top: isRight ? '55%' : '57%',
    left: isRight ? '60%' : '8%',
    width: '30%',
    height: isRight ? '14%' : '12%',
  }
}

export function hotspotChrome(extra = {}) {
  return {
    position: 'absolute',
    display: 'block',
    'text-decoration': 'none',
    'z-index': String(Z_HOTSPOT),
    'pointer-events': 'auto',
    cursor: 'pointer',
    ...extra,
  }
}

/** Parse left/top/width/height → % of parent axis. null if missing/unparseable. */
export function styleToPct(raw, parentSize) {
  if (raw == null || raw === '' || !parentSize) return null
  const s = String(raw).trim()
  if (s.endsWith('%')) {
    const n = parseFloat(s)
    return Number.isFinite(n) ? n : null
  }
  // px or unitless number from Grapes absolute drag
  const n = parseFloat(s)
  if (!Number.isFinite(n)) return null
  return (n / parentSize) * 100
}





/**
 * Absolute drag leaves px + cursor:move; conflicting class rules break
 * responsive preview and make hotspots unclickable / undraggable.
 * Convert the live box to % of parent and wipe drag leftovers.
 */
export function normalizeHotspotBox(el, parentEl, { coverFull = false } = {}) {
  if (!el || !parentEl) return null

  // Prefer layout sizes (stable) over getBoundingClientRect (flex/transform drift)
  const rect = parentEl.getBoundingClientRect?.() || { width: 0, height: 0 }
  const pw = Math.max(parentEl.clientWidth || 0, parentEl.offsetWidth || 0, rect.width || 0)
  const ph = Math.max(parentEl.clientHeight || 0, parentEl.offsetHeight || 0, rect.height || 0)
  if (pw < 40 || ph < 40) return null

  if (coverFull) {
    return hotspotChrome({
      top: '0%',
      left: '0%',
      width: '100%',
      height: '100%',
      right: '0%',
      bottom: '0%',
    })
  }

  let leftPct = String(el.style?.left || '').endsWith('%') ? parseFloat(el.style.left) : null
  let topPct = String(el.style?.top || '').endsWith('%') ? parseFloat(el.style.top) : null
  let widthPct = String(el.style?.width || '').endsWith('%') ? parseFloat(el.style.width) : null
  let heightPct = String(el.style?.height || '').endsWith('%') ? parseFloat(el.style.height) : null

  const pr = parentEl.getBoundingClientRect?.() || { width: 0, height: 0, left: 0, top: 0 }
  const er = el.getBoundingClientRect?.() || { width: 0, height: 0, left: 0, top: 0 }
  const hasRect = pr.width > 0 && pr.height > 0 && er.width > 2 && er.height > 2

  if (hasRect) {
    if (leftPct == null || !Number.isFinite(leftPct)) {
      leftPct = ((er.left - pr.left) / pr.width) * 100
    }
    if (topPct == null || !Number.isFinite(topPct)) {
      topPct = ((er.top - pr.top) / pr.height) * 100
    }
    if (widthPct == null || !Number.isFinite(widthPct)) {
      widthPct = (er.width / pr.width) * 100
    }
    if (heightPct == null || !Number.isFinite(heightPct)) {
      heightPct = (er.height / pr.height) * 100
    }
  } else {
    leftPct = leftPct ?? styleToPct(el.style?.left, pw)
    topPct = topPct ?? styleToPct(el.style?.top, ph)
    widthPct = widthPct ?? styleToPct(el.style?.width, pw)
    heightPct = heightPct ?? styleToPct(el.style?.height, ph)
  }

  if (leftPct == null || topPct == null || widthPct == null || heightPct == null) {
    if (!hasRect && leftPct == null && topPct == null && widthPct == null && heightPct == null) {
      return hotspotChrome({ ...defaultHotspotBox(false) })
    }
    leftPct = leftPct ?? 25
    topPct = topPct ?? 40
    widthPct = widthPct ?? 50
    heightPct = heightPct ?? 14
  }

  ;({ left: leftPct, top: topPct, width: widthPct, height: heightPct } = fitBoxPct(
    leftPct,
    topPct,
    widthPct,
    heightPct,
  ))

  return hotspotChrome({
    top: pct(topPct),
    left: pct(leftPct),
    width: pct(widthPct, 30),
    height: pct(heightPct, 12),
  })
}

export function clearHotspotGeometryRules(component, editor, el) {
  const classNames = Array.from(el?.classList || []).filter((c) => !String(c).startsWith('gjs-'))
  if (!classNames.length) return
  try {
    const rules = editor?.CssComposer?.getAll?.()
    rules?.forEach?.((rule) => {
      const sel = rule.getSelectors?.()?.getFullString?.() || ''
      if (!classNames.some((c) => sel === `.${c}`)) return
      const st = rule.getStyle?.() || {}
      const next = { ...st }
      let changed = false
      for (const key of ['top', 'left', 'right', 'bottom', 'width', 'height', 'cursor']) {
        if (key in next) {
          delete next[key]
          changed = true
        }
      }
      if (changed) rule.setStyle(next)
    })
  } catch (_) {
    /* noop */
  }
}

export function hrefIsNavigationTarget(href) {
  const h = String(href || '').trim()
  if (!h || h === '#') return false
  // In-page anchor, absolute URL, or campaign page token (OTP, CONFIRM, …)
  if (h.startsWith('#')) return true
  if (/^(https?:|mailto:|tel:)/i.test(h)) return true
  if (/^[A-Z][A-Z0-9_]*$/i.test(h)) return true
  return h.length > 1
}

export function applyHotspotChrome(el) {
  el.style.position = 'absolute'
  el.style.display = 'block'
  el.style.textDecoration = 'none'
  el.style.zIndex = String(Z_HOTSPOT)
  el.style.pointerEvents = 'auto'
  el.style.cursor = 'pointer'
}

/** True when geometry is already %-based (stable across canvas sizes). */
export function hasPercentGeometry(el) {
  const l = String(el.style.left || '')
  const t = String(el.style.top || '')
  const w = String(el.style.width || '')
  const h = String(el.style.height || '')
  return l.endsWith('%') && t.endsWith('%') && w.endsWith('%') && h.endsWith('%')
}
