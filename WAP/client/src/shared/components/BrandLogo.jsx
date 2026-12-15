import { memo } from 'react';

const LOGO_HEIGHTS = {
  sm: 'h-6',
  md: 'h-7',
  lg: 'h-10',
};

const WORDMARK_SIZES = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-xl',
};

function BrandLogo({ size = 'md', showWordmark = true, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="inline-flex items-center justify-center rounded-lg bg-white p-1 shadow-sm ring-1 ring-black/5">
        <img
          src="/logos/platform-logo.png"
          alt="WAP Manager"
          className={`${LOGO_HEIGHTS[size]} w-auto object-contain`}
          draggable="false"
        />
      </span>
      {showWordmark && (
        <span className={`font-semibold text-fg tracking-tight ${WORDMARK_SIZES[size]}`}>
          WAP Manager
        </span>
      )}
    </span>
  );
}

export const PartnerBadge = memo(function PartnerBadge({
  label = 'In partnership with',
  className = '',
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className="text-[10px] font-medium uppercase tracking-wider text-fg-subtle whitespace-nowrap">
        {label}
      </span>
      <span className="inline-flex items-center justify-center rounded-md bg-white px-1.5 py-1 shadow-sm ring-1 ring-black/5">
        <img
          src="/logos/zain-logo.png"
          alt="Zain"
          className="h-4 w-auto object-contain"
          draggable="false"
        />
      </span>
    </span>
  );
});

export default memo(BrandLogo);
