import { memo } from 'react'

/**
 * Accessible pill switch toggle used for campaign, vendor, and user active states.
 */
function StatusToggle({
  active,
  onToggle,
  disabled = false,
  loading = false,
  label,
  title,
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(active)}
      aria-label={label || (active ? 'Deactivate' : 'Activate')}
      disabled={disabled || loading}
      title={title || (active ? 'Deactivate' : 'Activate')}
      onClick={onToggle}
      className={`
        relative inline-flex h-7 w-12 shrink-0 items-center rounded-full
        transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring
        disabled:cursor-not-allowed disabled:opacity-50
        ${active ? 'bg-success' : 'bg-bg-canvas border border-border'}
      `}
    >
      <span
        className={`
          inline-block h-5 w-5 transform rounded-full bg-white shadow-sm
          transition-transform duration-200
          ${active ? 'translate-x-[1.15rem]' : 'translate-x-0.5'}
        `}
      />
    </button>
  )
}

export default memo(StatusToggle)
