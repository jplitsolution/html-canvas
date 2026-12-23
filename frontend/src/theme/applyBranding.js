import brandConfig from 'virtual:brand-config'

const LIGHT_VAR_MAP = {
  bgBase: '--bg-base',
  bgMuted: '--bg-muted',
  bgElevated: '--bg-elevated',
  bgSubtle: '--bg-subtle',
  bgCanvas: '--bg-canvas',
  bgOverlay: '--bg-overlay',

  fg: '--fg',
  fgMuted: '--fg-muted',
  fgSubtle: '--fg-subtle',
  fgInverse: '--fg-inverse',

  border: '--border',
  borderStrong: '--border-strong',
  borderFocus: '--border-focus',

  accent: '--accent',
  accentHover: '--accent-hover',
  accentMuted: '--accent-muted',
  accentFg: '--accent-fg',
  accentSubtle: '--accent-subtle',

  danger: '--danger',
  dangerHover: '--danger-hover',
  dangerMuted: '--danger-muted',
  dangerFg: '--danger-fg',

  success: '--success',
  successMuted: '--success-muted',
  successFg: '--success-fg',

  warning: '--warning',
  warningMuted: '--warning-muted',
  warningFg: '--warning-fg',

  info: '--info',
  infoMuted: '--info-muted',

  ring: '--ring',
  shadowColor: '--shadow-color',
}

const EDITOR_VAR_MAP = {
  accent: '--color-accent',
  bgEditor: '--color-bg-editor',
  surface1: '--color-surface-1',
  surface2: '--color-surface-2',
  border1: '--color-border-1',
  border2: '--color-border-2',
  textPrimary: '--color-text-primary',
  textSecondary: '--color-text-secondary',
  textMuted: '--color-text-muted',
  textDisabled: '--color-text-disabled',
  warning: '--color-warning',
  danger: '--color-danger',
}

const LAYOUT_VAR_MAP = {
  radiusSm: '--radius-sm',
  radiusMd: '--radius-md',
  radiusLg: '--radius-lg',
  radiusXl: '--radius-xl',
  sidebarWidth: '--sidebar-width',
}

function setVars(rootStyle, source, map) {
  if (!source) return
  for (const [key, cssVar] of Object.entries(map)) {
    const val = source[key]
    if (typeof val === 'string' && val.trim() !== '') {
      rootStyle.setProperty(cssVar, val)
    }
  }
}

export function applyBranding() {
  if (typeof document === 'undefined') return
  const rootStyle = document.documentElement.style

  // Apply light theme colors (used by index.css + Tailwind @theme)
  setVars(rootStyle, brandConfig.colors?.light, LIGHT_VAR_MAP)

  // Apply editor dark theme variables (only when globals.css scope is used;
  // do not override --color-accent on :root because Tailwind v4 uses it for bg-accent)
  const editorVars = brandConfig.colors?.editor
  if (editorVars) {
    for (const [key, cssVar] of Object.entries(EDITOR_VAR_MAP)) {
      if (key === 'accent') continue
      const val = editorVars[key]
      if (typeof val === 'string' && val.trim() !== '') {
        rootStyle.setProperty(`--editor-${key}`, val)
        rootStyle.setProperty(cssVar, val)
      }
    }
  }

  // Apply typography
  if (brandConfig.typography?.fontSans) {
    rootStyle.setProperty('--font-sans', brandConfig.typography.fontSans)
  }
  if (brandConfig.typography?.fontDisplay) {
    rootStyle.setProperty('--font-display', brandConfig.typography.fontDisplay)
  }

  // Apply layout metrics
  setVars(rootStyle, brandConfig.layout, LAYOUT_VAR_MAP)

  // Update browser title bar
  const pageTitle = brandConfig.brand?.pageTitle || brandConfig.brand?.name
  if (pageTitle) {
    document.title = pageTitle
  }

  // Update favicon
  const faviconHref = brandConfig.brand?.favicon
  if (faviconHref) {
    let link = document.querySelector('link[rel="icon"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.href = faviconHref
  }
}

export default applyBranding
