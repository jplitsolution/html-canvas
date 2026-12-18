import { PAGE_TYPES, PAGE_TYPE_LABELS } from '../../../services/api/campaigns'
import { useEditor } from '../../context/EditorContext'
import { campaignEditPath } from '../../../utils/routes'

export const editorInputClass =
  'w-full px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all duration-150'

export function getCampaignPageOptions() {
  return PAGE_TYPES.map((id) => ({
    id,
    label: PAGE_TYPE_LABELS[id] || id,
  }))
}

export function usePageEditHref(pageType) {
  const { campaignId, countryCode, operatorCode, funnelPageType } = useEditor()
  if (!campaignId || !pageType) return null
  if (String(pageType).toUpperCase() === String(funnelPageType || '').toUpperCase()) {
    return null
  }
  return campaignEditPath(countryCode, operatorCode, campaignId, pageType)
}

export function isLockedSystemAction(attrs = {}) {
  if (attrs['data-otp-action'] || attrs['data-otp-field'] || attrs['data-otp-slot']) return true
  if (attrs['data-flow-pack-picker'] !== undefined) return true
  return false
}

export function getClickActionType(attrs = {}) {
  if (attrs['data-action'] === 'CHAIN' || attrs['data-actions']) return 'chain'
  if (attrs['data-action'] === 'SUBSCRIBE_ROUTE') return 'subscribeRoute'
  const href = attrs.href
  if (href === undefined || href === null || href === '') {
    if (attrs['data-action']) return 'flow'
    return 'none'
  }
  if (
    href.startsWith('http://') ||
    href.startsWith('https://') ||
    href.startsWith('mailto:') ||
    href.startsWith('tel:')
  ) {
    return 'external'
  }
  if (href.startsWith('#') && href !== '#') return 'anchor'
  if (attrs['data-action'] === 'SUBSCRIBE' || attrs['data-action'] === 'CONFIRM') return 'flow'
  if (href.startsWith('#')) return 'anchor'
  return 'page'
}
