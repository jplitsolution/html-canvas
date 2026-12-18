export const PROPS_COLLAPSED_KEY = 'tc-editor-props-collapsed'
export const PROPS_WIDTH_KEY = 'tc-editor-props-width'
export const PROPS_WIDTH_DEFAULT = 296
export const PROPS_WIDTH_MIN = 252
export const PROPS_WIDTH_MAX = 560
export const PROPS_WIDTH_ADVANCED_MIN = 360

export const FONT_OPTIONS = [
  { value: 'Inter, sans-serif', label: 'Inter' },
  { value: 'Outfit, sans-serif', label: 'Outfit' },
  { value: '"Plus Jakarta Sans", sans-serif', label: 'Plus Jakarta Sans' },
  { value: 'Georgia, serif', label: 'Georgia' },
  { value: 'Arial, Helvetica, sans-serif', label: 'Arial' },
  { value: '"Times New Roman", Times, serif', label: 'Times' },
  { value: 'system-ui, sans-serif', label: 'System' },
]

export const TEXT_SIZE_LABELS = ['Small', 'Normal', 'Medium', 'Large', 'XL', '2XL', '3XL', '4XL', 'Huge']

export const KIND_LABELS = {
  text: 'Text',
  button: 'Button',
  image: 'Photo',
  section: 'Section',
  generic: 'Block',
  link: 'Link',
  hotspot: 'Clickable Area',
  input: 'Input Field',
  none: 'Element',
}

export function getButtonSize(padding) {
  if (padding === '8px 16px') return 'sm'
  if (padding === '16px 32px') return 'lg'
  return 'md'
}

export function toHex(color) {
  if (!color || typeof color !== 'string') return '#334155'
  if (color.startsWith('#')) {
    if (color.length === 7) return color
    if (color.length === 4) {
      const [, r, g, b] = color
      return `#${r}${r}${g}${g}${b}${b}`
    }
    return '#334155'
  }
  const m = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i)
  if (m) {
    const hex = (n) => Number(n).toString(16).padStart(2, '0')
    return `#${hex(m[1])}${hex(m[2])}${hex(m[3])}`
  }
  return '#334155'
}

export function formatHtml(html) {
  if (!html?.trim()) return ''
  return html
    .replace(/></g, '>\n<')
    .replace(/\n{2,}/g, '\n')
    .trim()
}
