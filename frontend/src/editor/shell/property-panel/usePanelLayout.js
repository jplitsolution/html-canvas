import { useState, useCallback } from 'react'
import {
  PROPS_COLLAPSED_KEY,
  PROPS_WIDTH_KEY,
  PROPS_WIDTH_DEFAULT,
  PROPS_WIDTH_MIN,
  PROPS_WIDTH_MAX,
  PROPS_WIDTH_ADVANCED_MIN,
} from './constants'

function clampPropsWidth(w) {
  return Math.min(PROPS_WIDTH_MAX, Math.max(PROPS_WIDTH_MIN, Math.round(w)))
}

export function usePropsCollapsed() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(PROPS_COLLAPSED_KEY) === '1'
    } catch {
      return false
    }
  })

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem(PROPS_COLLAPSED_KEY, next ? '1' : '0')
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  return { collapsed, toggleCollapsed }
}

export function usePropsWidth(advancedMode) {
  const [width, setWidth] = useState(() => {
    try {
      const raw = parseInt(localStorage.getItem(PROPS_WIDTH_KEY) || '', 10)
      if (Number.isFinite(raw)) return clampPropsWidth(raw)
    } catch {
      /* ignore */
    }
    return PROPS_WIDTH_DEFAULT
  })

  const effectiveWidth =
    advancedMode && width < PROPS_WIDTH_ADVANCED_MIN
      ? PROPS_WIDTH_ADVANCED_MIN
      : width

  const startResize = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    const startX = e.clientX
    const startW = effectiveWidth

    const onMove = (ev) => {
      const next = clampPropsWidth(startW + (startX - ev.clientX))
      setWidth(next)
    }
    const onUp = () => {
      document.body.classList.remove('tc-is-dragging')
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
      setWidth((w) => {
        try {
          localStorage.setItem(PROPS_WIDTH_KEY, String(w))
        } catch {
          /* ignore */
        }
        return w
      })
    }

    document.body.classList.add('tc-is-dragging')
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }, [effectiveWidth])

  return { width: effectiveWidth, startResize }
}
