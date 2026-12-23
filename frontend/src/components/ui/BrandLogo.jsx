import { memo } from 'react'
import { brand, partner } from '../../theme/brand'

const LOGO_HEIGHTS = {
  sm: 'h-6',
  md: 'h-7',
  lg: 'h-10',
}

const WORDMARK_SIZES = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-xl',
}

/**
 * Primary platform brand mark. Reads name, logo, and alt text from
 * root `branding/brand.config.json`.
 */
function BrandLogo({ size = 'md', showWordmark = true, className = '' }) {
  const logoSrc = brand.logo || '/branding/logo.png'
  const brandName = brand.name || 'WAP Manager'
  const logoAlt = brand.logoAlt || brandName

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="inline-flex items-center justify-center rounded-lg bg-white p-1 shadow-sm ring-1 ring-black/5">
        <img
          src={logoSrc}
          alt={logoAlt}
          className={`${LOGO_HEIGHTS[size]} w-auto object-contain`}
          draggable="false"
        />
      </span>
      {showWordmark && (
        <span className={`font-semibold text-fg tracking-tight ${WORDMARK_SIZES[size]}`}>
          {brandName}
        </span>
      )}
    </span>
  )
}

/**
 * Co-branding partner mark. Controlled via `partner` in
 * root `branding/brand.config.json` (can be disabled with `enabled: false`).
 */
export const PartnerBadge = memo(function PartnerBadge({
  label,
  className = '',
}) {
  if (!partner.enabled) return null

  const badgeLabel = label || partner.label || 'In partnership with'
  const partnerLogo = partner.logo || '/branding/partner-logo.png'
  const partnerAlt = partner.logoAlt || partner.name || 'Partner'

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className="text-[10px] font-medium uppercase tracking-wider text-fg-subtle whitespace-nowrap">
        {badgeLabel}
      </span>
      <span className="inline-flex items-center justify-center rounded-md bg-white px-1.5 py-1 shadow-sm ring-1 ring-black/5">
        <img
          src={partnerLogo}
          alt={partnerAlt}
          className="h-4 w-auto object-contain"
          draggable="false"
        />
      </span>
    </span>
  )
})

export default memo(BrandLogo)
