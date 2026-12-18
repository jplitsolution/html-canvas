/**
 * Overlay stacking barrel re-export.
 * Split into focused modules under ./overlay/ for maintainability.
 */
export {
  Z_IMAGE,
  Z_OVERLAY,
  Z_HOTSPOT,
  IMAGE_BANNER_STYLE,
  HOTSPOT_RESIZABLE,
  isImageComponent,
  isHotspotComponent,
  isImageBannerHost,
} from './overlay/overlayConstants'
export {
  remapHotspotToAnchor,
  wrapImageAsBanner,
  normalizeHotspotBox,
} from './overlay/hotspotGeometry'
export {
  pinLiveHotspotToImage,
  fitCreativeToViewport,
  pinEditorHotspotToImage,
  persistEditorHotspotBox,
  freezeHotspotToPixels,
  coverHotspotFullImage,
  healEditorHotspot,
  healLiveHotspots,
} from './overlay/hotspotPinning'
export {
  dropPointHitsImage,
  parentHasImageSibling,
  isOverImageContext,
  markAsAbsoluteOverlay,
  promoteOverlayIfNeeded,
} from './overlay/overlayPromotion'
export {
  OVERLAY_STACKING_CANVAS_CSS,
  OVERLAY_STACKING_CSS,
} from './overlay/overlayCss'
