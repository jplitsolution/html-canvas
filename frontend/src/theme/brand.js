import brandConfig from 'virtual:brand-config'

export const brand = brandConfig.brand || {}
export const partner = brandConfig.partner || { enabled: false }
export const brandColors = brandConfig.colors || {}
export const brandTypography = brandConfig.typography || {}
export const brandLayout = brandConfig.layout || {}

export default brandConfig
