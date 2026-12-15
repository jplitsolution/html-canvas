import { useState, useRef, useCallback, useEffect } from 'react'
import { copyToClipboard } from '../utils/clipboard'
import useStore from '../store/useStore'

/**
 * Shared clipboard copy hook with timed copied state and toast feedback.
 */
export function useCopyToClipboard(resetMs = 2000) {
  const [copiedKey, setCopiedKey] = useState(null)
  const timerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const copy = useCallback(
    async (text, key = 'default', successMsg = 'Copied') => {
      const ok = await copyToClipboard(text)
      const addToast = useStore.getState().addToast
      if (ok) {
        setCopiedKey(key)
        if (timerRef.current) clearTimeout(timerRef.current)
        timerRef.current = setTimeout(() => setCopiedKey(null), resetMs)
        addToast?.(successMsg, 'success')
      } else {
        addToast?.('Copy failed', 'error')
      }
      return ok
    },
    [resetMs],
  )

  return { copiedKey, copy }
}
