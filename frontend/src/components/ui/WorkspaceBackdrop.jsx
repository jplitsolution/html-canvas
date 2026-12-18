import { useId } from 'react'

/**
 * Global SaaS workspace SVG vector backdrop.
 * Renders crisp architectural vector geometry (subtle radial sky wash,
 * masked precision coordinate grid, concentric orbital rings, and smooth
 * bezier ribbons) behind workspace cards without impairing contrast.
 */
export function WorkspaceBackdrop({ fullBleed = false }) {
  const uid = useId().replace(/:/g, '')
  const gridId = `wb-grid-${uid}`
  const dotsId = `wb-dots-${uid}`
  const fadeMaskId = `wb-mask-${uid}`
  const gradRibbonId = `wb-ribbon-${uid}`
  const gradAccentId = `wb-accent-${uid}`

  return (
    <div
      data-testid="workspace-vector-bg"
      aria-hidden="true"
      className={`pointer-events-none fixed inset-y-0 right-0 -z-10 ${
        fullBleed ? 'left-0' : 'left-0 lg:left-[var(--sidebar-width)]'
      } overflow-hidden select-none`}
    >
      {/* Soft ambient gradient base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(1200px 640px at 92% -6%, rgba(37, 99, 235, 0.11), transparent 62%), radial-gradient(960px 560px at 6% 106%, rgba(14, 165, 233, 0.09), transparent 60%), linear-gradient(180deg, #f3f7fd 0%, #edf2fa 55%, #f5f8fc 100%)',
        }}
      />

      {/* Crisp inline SVG vector composition */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id={gridId} width="64" height="64" patternUnits="userSpaceOnUse">
            <path
              d="M 64 0 L 0 0 0 64"
              stroke="#94a3b8"
              strokeOpacity="0.16"
              strokeWidth="1"
            />
            <circle cx="0" cy="0" r="1.4" fill="#3b82f6" fillOpacity="0.22" />
          </pattern>

          <pattern id={dotsId} width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.15" fill="#2563eb" fillOpacity="0.14" />
          </pattern>

          <radialGradient id={fadeMaskId} cx="50%" cy="42%" r="62%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.25" />
            <stop offset="70%" stopColor="#ffffff" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
          </radialGradient>

          <mask id={`${fadeMaskId}-wrap`}>
            <rect width="1440" height="900" fill={`url(#${fadeMaskId})`} />
          </mask>

          <linearGradient id={gradRibbonId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.18" />
            <stop offset="50%" stopColor="#0ea5e9" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
          </linearGradient>

          <linearGradient id={gradAccentId} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.03" />
          </linearGradient>
        </defs>

        {/* Precision blueprint grid softened at the reading center */}
        <rect
          width="1440"
          height="900"
          fill={`url(#${gridId})`}
          mask={`url(#${fadeMaskId}-wrap)`}
        />

        {/* Top-right geometric orbital arcs & vector facets */}
        <g opacity="0.9">
          <circle
            cx="1320"
            cy="95"
            r="340"
            stroke="#2563eb"
            strokeOpacity="0.10"
            strokeWidth="1.25"
            strokeDasharray="6 8"
          />
          <circle
            cx="1320"
            cy="95"
            r="250"
            stroke="#0ea5e9"
            strokeOpacity="0.13"
            strokeWidth="1"
          />
          <circle
            cx="1320"
            cy="95"
            r="165"
            fill={`url(#${gradRibbonId})`}
            stroke="#3b82f6"
            strokeOpacity="0.16"
            strokeWidth="1"
          />
          {/* Vector node pins along the outer arc */}
          <circle cx="980" cy="95" r="4" fill="#ffffff" stroke="#2563eb" strokeWidth="1.5" strokeOpacity="0.45" />
          <circle cx="1144" cy="272" r="3.5" fill="#0ea5e9" fillOpacity="0.35" />
          <rect
            x="1185"
            y="36"
            width="110"
            height="110"
            rx="22"
            transform="rotate(24 1240 91)"
            stroke="#2563eb"
            strokeOpacity="0.12"
            strokeWidth="1.25"
          />
        </g>

        {/* Sweeping architectural bezier ribbons across workspace */}
        <path
          d="M -60 660 C 260 540, 520 740, 880 580 C 1140 465, 1320 510, 1500 390"
          stroke={`url(#${gradRibbonId})`}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M -40 705 C 290 585, 560 775, 920 620 C 1170 510, 1340 555, 1500 445"
          stroke="#0ea5e9"
          strokeOpacity="0.10"
          strokeWidth="1.2"
          strokeDasharray="4 6"
        />
        <path
          d="M 480 -40 C 660 110, 960 60, 1210 220 C 1330 295, 1410 280, 1500 250"
          stroke="#2563eb"
          strokeOpacity="0.09"
          strokeWidth="1.5"
        />

        {/* Bottom-left isometric dot matrix & chamfered vector block */}
        <g>
          <rect x="32" y="640" width="264" height="216" rx="24" fill={`url(#${dotsId})`} />
          <path
            d="M -20 820 L 170 695 L 335 805 L 145 930 Z"
            fill={`url(#${gradAccentId})`}
            stroke="#0ea5e9"
            strokeOpacity="0.14"
            strokeWidth="1.2"
          />
          <circle cx="170" cy="695" r="4" fill="#ffffff" stroke="#0ea5e9" strokeWidth="1.5" strokeOpacity="0.5" />
          <circle cx="335" cy="805" r="3" fill="#2563eb" fillOpacity="0.32" />
        </g>
      </svg>
    </div>
  )
}

const ACCENT_STROKES = {
  blue: '#2563eb',
  emerald: '#059669',
  purple: '#7c3aed',
  amber: '#d97706',
  sky: '#0284c7',
  slate: '#475569',
}

/**
 * Subtle geometric SVG corner motif placed inside overflow-hidden KPI / section cards.
 */
export function CardVectorAccent({ tone = 'blue' }) {
  const stroke = ACCENT_STROKES[tone] || ACCENT_STROKES.blue
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 84"
      fill="none"
      className="pointer-events-none absolute -right-2 -top-2 h-20 w-28 opacity-[0.14] transition-opacity duration-300 group-hover:opacity-[0.24]"
    >
      <circle cx="102" cy="14" r="56" stroke={stroke} strokeWidth="1.2" strokeDasharray="3 4" />
      <circle cx="102" cy="14" r="38" stroke={stroke} strokeWidth="1.2" />
      <circle cx="102" cy="14" r="18" fill={stroke} fillOpacity="0.16" />
      <circle cx="64" cy="14" r="2.2" fill={stroke} />
    </svg>
  )
}
