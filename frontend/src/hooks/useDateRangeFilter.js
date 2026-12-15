import { useState, useCallback } from 'react'
import { DEFAULT_TIMEZONE, getDateRangeForPreset } from '../utils/date'
import useStore from '../store/useStore'

/**
 * Shared hook for preset + custom date range filtering in timezone.
 * @param {object} [options]
 * @param {string} [options.initialPreset='today']
 * @param {string} [options.timezone]
 * @param {() => void} [options.onChange] - Optional callback when range changes (e.g. reset page to 1)
 */
export function useDateRangeFilter({
  initialPreset = 'today',
  timezone: tzProp,
  onChange,
} = {}) {
  const storeTz = useStore((s) => s.timezone)
  const addToast = useStore((s) => s.addToast)
  const timezone = tzProp || storeTz || DEFAULT_TIMEZONE

  const [preset, setPreset] = useState(initialPreset)
  const [customRange, setCustomRange] = useState({ from: '', to: '' })
  const [dateRange, setDateRange] = useState(() =>
    getDateRangeForPreset(initialPreset, timezone),
  )

  const handlePresetChange = useCallback(
    (newPreset) => {
      setPreset(newPreset)
      if (newPreset !== 'custom') {
        setDateRange(getDateRangeForPreset(newPreset, timezone))
        onChange?.()
      }
    },
    [timezone, onChange],
  )

  const handleCustomDateApply = useCallback(() => {
    if (!customRange.from || !customRange.to) {
      addToast?.('Please select both From and To dates', 'warning')
      return false
    }
    setDateRange({ from: customRange.from, to: customRange.to })
    onChange?.()
    return true
  }, [customRange.from, customRange.to, addToast, onChange])

  const updateCustomField = useCallback((key, value) => {
    setCustomRange((prev) => ({ ...prev, [key]: value }))
  }, [])

  return {
    preset,
    setPreset,
    dateRange,
    setDateRange,
    customRange,
    setCustomRange,
    updateCustomField,
    handlePresetChange,
    handleCustomDateApply,
    timezone,
  }
}
