export function getClickActionType(attrs = {}) {
  if (attrs['data-action'] === 'CHAIN' || attrs['data-actions']) return 'chain'
  if (attrs['data-action'] === 'SUBSCRIBE_ROUTE') return 'subscribeRoute'
  const href = attrs.href
  if (href === undefined || href === null || href === '') {
    if (attrs['data-action']) return 'flow'
    return 'none'
  }
  // Prefer real navigation targets over a leftover SUBSCRIBE (save heal used to re-add it)
  if (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:') || href.startsWith('tel:')) {
    return 'external'
  }
  if (href.startsWith('#') && href !== '#') return 'anchor'
  // Signup / Confirm system CTAs — before bare "#" which would look like "scroll"
  if (attrs['data-action'] === 'SUBSCRIBE' || attrs['data-action'] === 'CONFIRM') return 'flow'
  if (href.startsWith('#')) return 'anchor'
  return 'page'
}
